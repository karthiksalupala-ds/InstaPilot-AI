import json
import logging
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any, cast

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy import Table, func, or_, select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_workspace_role
from app.core.config import get_settings
from app.core.crypto import decrypt_token
from app.db.session import get_db
from app.models.instagram import InstagramAccount, OAuthToken
from app.models.messaging import Conversation, Message
from app.models.operations import AgentExecutionLog, FollowerSnapshot, Lead, Notification
from app.models.tenant import WorkspaceMember
from app.schemas.analytics import (
    AgentExecutionLogResponse,
    AnalyticsOverviewResponse,
    NotificationResponse,
)
from app.services.llm_factory import get_chat_model

router = APIRouter(tags=["analytics"])


@router.get("/analytics/overview", response_model=AnalyticsOverviewResponse)
async def get_analytics_overview(
    account_id: uuid.UUID | None = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> AnalyticsOverviewResponse:
    """Aggregate workspace (or account) KPIs over the requested lookback window."""
    since = datetime.now(UTC) - timedelta(days=days)

    msg_filter = [Message.workspace_id == caller.workspace_id, Message.created_at >= since]
    log_filter = [
        AgentExecutionLog.workspace_id == caller.workspace_id,
        AgentExecutionLog.created_at >= since,
    ]
    lead_filter = [Lead.workspace_id == caller.workspace_id, Lead.created_at >= since]

    if account_id is not None:
        msg_filter.append(Message.instagram_account_id == account_id)
        log_filter.append(AgentExecutionLog.instagram_account_id == account_id)
        lead_filter.append(Lead.instagram_account_id == account_id)

    total_messages = int(await db.scalar(select(func.count()).select_from(Message).where(*msg_filter)) or 0)
    ai_sent_count = int(
        await db.scalar(
            select(func.count())
            .select_from(AgentExecutionLog)
            .where(*log_filter, AgentExecutionLog.final_action == "sent")
        )
        or 0
    )
    pending_approvals = int(
        await db.scalar(
            select(func.count())
            .select_from(Message)
            .where(*msg_filter, Message.delivery_status == "pending_approval")
        )
        or 0
    )
    escalated_count = int(
        await db.scalar(
            select(func.count())
            .select_from(AgentExecutionLog)
            .where(*log_filter, AgentExecutionLog.final_action == "escalated")
        )
        or 0
    )
    avg_latency = float(
        await db.scalar(select(func.avg(AgentExecutionLog.latency_ms)).where(*log_filter)) or 0.0
    )
    total_tokens = int(
        await db.scalar(
            select(
                func.coalesce(
                    func.sum(AgentExecutionLog.tokens_prompt + AgentExecutionLog.tokens_completion), 0
                )
            ).where(*log_filter)
        )
        or 0
    )
    total_leads = int(await db.scalar(select(func.count()).select_from(Lead).where(*lead_filter)) or 0)
    converted_leads = int(
        await db.scalar(
            select(func.count()).select_from(Lead).where(*lead_filter, Lead.status == "converted")
        )
        or 0
    )

    return AnalyticsOverviewResponse(
        total_messages=total_messages,
        ai_sent_count=ai_sent_count,
        pending_approvals=pending_approvals,
        escalated_count=escalated_count,
        avg_latency_ms=round(avg_latency, 1),
        total_leads=total_leads,
        converted_leads=converted_leads,
        total_tokens=total_tokens,
    )


@router.get("/analytics/intent-radar")
async def get_intent_radar(
    account_id: uuid.UUID | None = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Summarize follower intents, top questions, and AI-suggested next Reel topics."""
    since = datetime.now(UTC) - timedelta(days=days)
    log_filter = [
        AgentExecutionLog.workspace_id == caller.workspace_id,
        AgentExecutionLog.created_at >= since,
    ]
    msg_filter = [
        Message.workspace_id == caller.workspace_id,
        Message.sender_type == "customer",
        Message.created_at >= since,
    ]
    if account_id is not None:
        log_filter.append(AgentExecutionLog.instagram_account_id == account_id)
        msg_filter.append(Message.instagram_account_id == account_id)

    intent_rows = (
        await db.execute(
            select(AgentExecutionLog.intent, func.count())
            .where(*log_filter)
            .group_by(AgentExecutionLog.intent)
            .order_by(func.count().desc())
        )
    ).all()
    intent_counts = [
        {"intent": str(intent or "general"), "count": int(cnt)} for intent, cnt in intent_rows
    ]

    recent_msgs = (
        await db.scalars(
            select(Message.content)
            .where(*msg_filter)
            .order_by(Message.created_at.desc())
            .limit(25)
        )
    ).all()
    sample_texts = [m.strip() for m in recent_msgs if m and m.strip()][:15]

    top_questions: list[str] = []
    reel_ideas: list[dict[str, str]] = []
    if sample_texts and get_settings().gemini_api_key:
        try:
            llm = get_chat_model("gemini", "gemini-3.5-flash-lite", 0.3)
            prompt = (
                "Analyze these real Instagram follower DMs/comments and return ONLY valid JSON with keys "
                '`"top_questions"` (array of up to 4 short clustered themes/questions) and '
                '`"reel_ideas"` (array of up to 3 objects each with keys "title", "hook", "description", "automation_keyword"):\n\n'
                + "\n".join(f"- {t[:180]}" for t in sample_texts)
            )
            resp = await llm.ainvoke([
                SystemMessage(content="You are an Instagram growth strategist. Output valid JSON only."),
                HumanMessage(content=prompt),
            ])
            raw = resp.content
            if isinstance(raw, list):
                raw = "\n".join(
                    str(b.get("text", "")) for b in raw if isinstance(b, dict) and b.get("text")
                )
            text = str(raw).strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
            parsed = json.loads(text)
            if isinstance(parsed.get("top_questions"), list):
                top_questions = [str(q) for q in parsed["top_questions"][:4]]
            if isinstance(parsed.get("reel_ideas"), list):
                for item in parsed["reel_ideas"][:3]:
                    if isinstance(item, dict):
                        reel_ideas.append({
                            "title": str(item.get("title") or "Reel Idea"),
                            "hook": str(item.get("hook") or ""),
                            "description": str(item.get("description") or ""),
                            "automation_keyword": str(item.get("automation_keyword") or "LINK"),
                        })
                    elif isinstance(item, str) and item.strip():
                        reel_ideas.append({
                            "title": item.strip(),
                            "hook": "",
                            "description": "",
                            "automation_keyword": "LINK",
                        })
        except (ValueError, RuntimeError, OSError) as exc:
            logging.getLogger(__name__).warning("Intent radar LLM fallback: %s", exc)

    if not top_questions and sample_texts:
        top_questions = list(dict.fromkeys(sample_texts))[:4]
    if not reel_ideas:
        reel_ideas = [
            {
                "title": "Behind-the-Scenes Workflow",
                "hook": "Want my exact editing setup & presets?",
                "description": "Show a 20s edit breakdown and drop presets via DM.",
                "automation_keyword": "LINK",
            },
            {
                "title": "Packages & Pricing Breakdown",
                "hook": "Here's what's included in our monthly pack",
                "description": "Answer common pricing questions upfront.",
                "automation_keyword": "PRICE",
            },
        ]

    return {
        "intents": intent_counts,
        "top_questions": top_questions,
        "reel_ideas": reel_ideas,
        "sample_count": len(sample_texts),
    }


@router.get("/analytics/insights-dashboard")
async def get_insights_dashboard(
    account_id: uuid.UUID | None = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Return charts data, peak hours, profile stats, and AI insights on top Reels."""
    since = datetime.now(UTC) - timedelta(days=days)
    msg_filter = [Message.workspace_id == caller.workspace_id, Message.created_at >= since]
    conv_filter = [Conversation.workspace_id == caller.workspace_id]
    if account_id is not None:
        msg_filter.append(Message.instagram_account_id == account_id)
        conv_filter.append(Conversation.instagram_account_id == account_id)

    msgs = (
        await db.execute(
            select(Message.sender_type, Message.created_at).where(*msg_filter)
        )
    ).all()

    # 14-day daily trend
    today = datetime.now(UTC).date()
    day_buckets: dict[str, dict[str, int]] = {}
    for offset in range(13, -1, -1):
        d = (today - timedelta(days=offset)).isoformat()
        day_buckets[d] = {"customer": 0, "ai": 0}

    # 8 x 3-hour activity buckets (Meta-style: 12a, 3a, 6a, 9a, 12p, 3p, 6p, 9p)
    hour_labels = ["12a", "3a", "6a", "9a", "12p", "3p", "6p", "9p"]
    hour_counts = [0] * 8

    ai_replies = 0
    human_replies = 0
    for sender_type, created_at in msgs:
        if created_at is None:
            continue
        d_str = created_at.date().isoformat()
        if sender_type == "customer":
            if d_str in day_buckets:
                day_buckets[d_str]["customer"] += 1
            # Convert UTC to IST (+5:30) for local creator active hours
            ist_hour = (created_at + timedelta(hours=5, minutes=30)).hour
            hour_counts[ist_hour // 3] += 1
        elif sender_type == "ai_agent":
            ai_replies += 1
            if d_str in day_buckets:
                day_buckets[d_str]["ai"] += 1
        elif sender_type == "human_operator":
            human_replies += 1

    daily_series = [
        {"date": k[5:], "customer": v["customer"], "ai": v["ai"]}
        for k, v in day_buckets.items()
    ]
    hourly_activity = [
        {"label": hour_labels[i], "count": hour_counts[i]} for i in range(8)
    ]
    peak_idx = max(range(8), key=lambda i: hour_counts[i])
    peak_hour_label = hour_labels[peak_idx] if hour_counts[peak_idx] > 0 else "6p"

    # Channel split
    channel_rows = (
        await db.execute(
            select(Conversation.channel, func.count()).where(*conv_filter).group_by(Conversation.channel)
        )
    ).all()
    channel_split = [
        {"label": "DMs" if ch == "dm" else "Comments", "value": int(cnt)}
        for ch, cnt in channel_rows
    ]
    reply_split = [
        {"label": "AI Replies", "value": ai_replies},
        {"label": "Human Replies", "value": human_replies},
    ]

    # Live IG profile & top Reels + AI "why it worked"
    profile_stats: dict[str, Any] | None = None
    top_reels: list[dict[str, Any]] = []
    reel_analysis = ""
    follower_growth: list[dict[str, Any]] = []

    target_row = None
    if account_id is not None:
        target_row = (
            await db.execute(
                select(InstagramAccount, OAuthToken)
                .join(OAuthToken, OAuthToken.instagram_account_id == InstagramAccount.id)
                .where(
                    InstagramAccount.id == account_id,
                    InstagramAccount.workspace_id == caller.workspace_id,
                )
            )
        ).first()

    if target_row is not None:
        acc, tok = target_row
        token = decrypt_token(tok.encrypted_access_token)
        base = "https://graph.facebook.com/v21.0" if get_settings().meta_login_config_id else "https://graph.instagram.com/v21.0"
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                p_resp = await client.get(
                    f"{base}/{acc.ig_user_id}",
                    params={"fields": "followers_count,follows_count,media_count", "access_token": token},
                )
                if p_resp.status_code == 200:
                    pdata = p_resp.json()
                    f_count = int(pdata.get("followers_count") or 0)
                    fl_count = int(pdata.get("follows_count") or 0)
                    m_count = int(pdata.get("media_count") or 0)
                    profile_stats = {
                        "ig_username": acc.ig_username,
                        "followers_count": f_count,
                        "follows_count": fl_count,
                        "media_count": m_count,
                    }
                    try:
                        conn = await db.connection()
                        await conn.run_sync(
                            lambda sync_conn: FollowerSnapshot.metadata.create_all(
                                sync_conn,
                                tables=[cast(Table, FollowerSnapshot.__table__)],
                                checkfirst=True,
                            )
                        )
                        today_str = datetime.now(UTC).date().isoformat()
                        existing_snap = await db.scalar(
                            select(FollowerSnapshot).where(
                                FollowerSnapshot.instagram_account_id == acc.id,
                                FollowerSnapshot.snapshot_date == today_str,
                            )
                        )
                        if existing_snap is None:
                            db.add(
                                FollowerSnapshot(
                                    workspace_id=acc.workspace_id,
                                    instagram_account_id=acc.id,
                                    snapshot_date=today_str,
                                    followers_count=f_count,
                                    follows_count=fl_count,
                                    media_count=m_count,
                                )
                            )
                        else:
                            existing_snap.followers_count = f_count
                            existing_snap.follows_count = fl_count
                            existing_snap.media_count = m_count
                        await db.commit()

                        snaps = (
                            await db.scalars(
                                select(FollowerSnapshot)
                                .where(FollowerSnapshot.instagram_account_id == acc.id)
                                .order_by(FollowerSnapshot.snapshot_date.asc())
                                .limit(30)
                            )
                        ).all()
                        prev_val: int | None = None
                        for snap in snaps:
                            delta = (snap.followers_count - prev_val) if prev_val is not None else 0
                            follower_growth.append(
                                {
                                    "date": snap.snapshot_date[5:],
                                    "followers": snap.followers_count,
                                    "delta": delta,
                                }
                            )
                            prev_val = snap.followers_count
                    except (SQLAlchemyError, ValueError, RuntimeError) as snap_exc:
                        logging.getLogger(__name__).warning("Follower snapshot failed: %s", snap_exc)
                m_resp = await client.get(
                    f"{base}/{acc.ig_user_id}/media",
                    params={
                        "fields": "id,caption,media_type,thumbnail_url,media_url,like_count,comments_count,timestamp",
                        "limit": 24,
                        "access_token": token,
                    },
                )
                if m_resp.status_code == 200:
                    raw_items = [
                        it for it in m_resp.json().get("data", []) if isinstance(it, dict)
                    ]
                    raw_items.sort(
                        key=lambda x: int(x.get("like_count") or 0) + int(x.get("comments_count") or 0) * 2,
                        reverse=True,
                    )
                    top_reels = [
                        {
                            "id": str(it.get("id", "")),
                            "caption": str(it.get("caption") or "No caption")[:120],
                            "media_type": str(it.get("media_type") or "VIDEO"),
                            "thumbnail_url": it.get("thumbnail_url") or it.get("media_url"),
                            "like_count": int(it.get("like_count") or 0),
                            "comments_count": int(it.get("comments_count") or 0),
                            "timestamp": it.get("timestamp"),
                        }
                        for it in raw_items[:4]
                    ]
        except httpx.HTTPError as exc:
            logging.getLogger(__name__).warning("Meta insights fetch failed: %s", exc)

    if top_reels and get_settings().gemini_api_key:
        try:
            llm = get_chat_model("gemini", "gemini-3.5-flash-lite", 0.3)
            summary_lines = "\n".join(
                f"- {r['media_type']} ({r['like_count']} likes, {r['comments_count']} comments): {r['caption']}"
                for r in top_reels
            )
            resp = await llm.ainvoke([
                SystemMessage(content="You are an Instagram growth analyst. Give 2-3 crisp bullet insights in plain text."),
                HumanMessage(
                    content=(
                        f"Explain briefly WHY these top Reels/Posts on @{profile_stats['ig_username'] if profile_stats else 'this account'} "
                        "got the most engagement/followers and what pattern to repeat:\n" + summary_lines
                    )
                ),
            ])
            raw = resp.content
            if isinstance(raw, list):
                raw = "\n".join(str(b.get("text", "")) for b in raw if isinstance(b, dict) and b.get("text"))
            reel_analysis = str(raw).strip()
        except (ValueError, RuntimeError, OSError):
            pass

    return {
        "profile": profile_stats,
        "daily_series": daily_series,
        "hourly_activity": hourly_activity,
        "peak_hour_label": peak_hour_label,
        "channel_split": channel_split,
        "reply_split": reply_split,
        "top_reels": top_reels,
        "reel_analysis": reel_analysis,
        "follower_growth": follower_growth,
    }


@router.get("/logs/agent-executions", response_model=list[AgentExecutionLogResponse])
async def list_agent_execution_logs(
    account_id: uuid.UUID | None = Query(default=None),
    final_action: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> list[AgentExecutionLogResponse]:
    """List paginated LangGraph execution audit logs for the workspace."""
    stmt = select(AgentExecutionLog).where(AgentExecutionLog.workspace_id == caller.workspace_id)
    if account_id is not None:
        stmt = stmt.where(AgentExecutionLog.instagram_account_id == account_id)
    if final_action is not None:
        stmt = stmt.where(AgentExecutionLog.final_action == final_action)

    rows = (await db.scalars(stmt.order_by(AgentExecutionLog.created_at.desc()).limit(limit))).all()
    return [
        AgentExecutionLogResponse(
            id=r.id,
            instagram_account_id=r.instagram_account_id,
            conversation_id=r.conversation_id,
            intent=r.intent,
            tools_called=r.tools_called,
            draft_response=r.draft_response,
            final_action=r.final_action,
            llm_provider=r.llm_provider,
            llm_model=r.llm_model,
            tokens_prompt=r.tokens_prompt,
            tokens_completion=r.tokens_completion,
            latency_ms=r.latency_ms,
            error_message=r.error_message,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.get("/notifications", response_model=list[NotificationResponse])
async def list_notifications(
    unread_only: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=100),
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> list[NotificationResponse]:
    """List workspace notifications (escalations, approvals, token expiry, errors)."""
    stmt = select(Notification).where(
        Notification.workspace_id == caller.workspace_id,
        or_(Notification.user_id.is_(None), Notification.user_id == caller.user_id),
    )
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))

    rows = (await db.scalars(stmt.order_by(Notification.created_at.desc()).limit(limit))).all()
    return [
        NotificationResponse(
            id=n.id,
            instagram_account_id=n.instagram_account_id,
            type=n.type,
            title=n.title,
            body=n.body,
            link_url=n.link_url,
            is_read=n.is_read,
            created_at=n.created_at,
        )
        for n in rows
    ]


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
async def mark_notification_read(
    notification_id: uuid.UUID,
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> NotificationResponse:
    """Mark a single notification as read."""
    notif = await db.scalar(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.workspace_id == caller.workspace_id,
        )
    )
    if notif is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")

    notif.is_read = True
    await db.commit()
    return NotificationResponse(
        id=notif.id,
        instagram_account_id=notif.instagram_account_id,
        type=notif.type,
        title=notif.title,
        body=notif.body,
        link_url=notif.link_url,
        is_read=notif.is_read,
        created_at=notif.created_at,
    )


@router.post("/notifications/read-all", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_notifications_read(
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Mark all unread workspace notifications as read."""
    await db.execute(
        update(Notification)
        .where(
            Notification.workspace_id == caller.workspace_id,
            Notification.is_read.is_(False),
        )
        .values(is_read=True)
    )
    await db.commit()
