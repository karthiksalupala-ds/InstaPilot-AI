import base64
import json
import logging
import re
import uuid
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any, cast

import httpx
from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import FileResponse
from langchain_core.messages import HumanMessage, SystemMessage
from pydantic import BaseModel, Field
from sqlalchemy import Table, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_workspace_role
from app.core.config import get_settings
from app.core.crypto import decrypt_token
from app.db.session import get_db
from app.models.instagram import Agent, InstagramAccount, OAuthToken
from app.models.messaging import Message
from app.models.operations import AutomationRule, ScheduledReel
from app.models.tenant import WorkspaceMember
from app.services.instagram_messaging import MetaAPIError, MetaInstagramMessagingClient
from app.services.llm_factory import get_chat_model
from app.services.rag_service import validate_public_url

router = APIRouter(prefix="/reels", tags=["reels"])
REELS_MEDIA_DIR = Path("reels_media")
MAX_VIDEO_BYTES = 60 * 1024 * 1024
logger = logging.getLogger(__name__)


async def _upload_media_asset(
    *,
    data: bytes,
    safe_name: str,
    content_type: str,
    request: Request,
) -> str:
    """Upload video/cover to Supabase Storage if configured, otherwise local disk."""
    settings = get_settings()
    sb_url = settings.supabase_url.rstrip("/")
    sb_key = settings.supabase_service_role_key.strip()
    bucket = settings.supabase_reels_bucket.strip() or "reels-media"

    if sb_url and sb_key:
        headers = {
            "Authorization": f"Bearer {sb_key}",
            "apikey": sb_key,
            "Content-Type": content_type,
            "x-upsert": "true",
        }
        upload_url = f"{sb_url}/storage/v1/object/{bucket}/{safe_name}"
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(upload_url, headers=headers, content=data)
            if resp.status_code in (400, 404):
                await client.post(
                    f"{sb_url}/storage/v1/bucket",
                    headers={
                        "Authorization": f"Bearer {sb_key}",
                        "apikey": sb_key,
                        "Content-Type": "application/json",
                    },
                    json={"id": bucket, "name": bucket, "public": True},
                )
                resp = await client.post(upload_url, headers=headers, content=data)
            if not resp.is_error:
                return f"{sb_url}/storage/v1/object/public/{bucket}/{safe_name}"
            logger.warning("Supabase Storage upload failed (%s), falling back to local disk", resp.status_code)

    REELS_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    (REELS_MEDIA_DIR / safe_name).write_bytes(data)
    base_url = str(request.base_url).rstrip("/")
    if request.headers.get("x-forwarded-proto") == "https" and base_url.startswith("http://"):
        base_url = "https://" + base_url[len("http://") :]
    return f"{base_url}/api/v1/reels/media/{safe_name}"


async def _delete_media_asset(media_url: str | None) -> None:
    """Delete temporary Reel video/cover from Supabase Storage or local disk after publish."""
    if not media_url:
        return
    settings = get_settings()
    sb_url = settings.supabase_url.rstrip("/")
    sb_key = settings.supabase_service_role_key.strip()
    bucket = settings.supabase_reels_bucket.strip() or "reels-media"

    public_prefix = f"{sb_url}/storage/v1/object/public/{bucket}/" if sb_url else ""
    if public_prefix and sb_key and media_url.startswith(public_prefix):
        obj_name = media_url[len(public_prefix) :].split("?", 1)[0]
        if obj_name:
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    await client.delete(
                        f"{sb_url}/storage/v1/object/{bucket}/{obj_name}",
                        headers={"Authorization": f"Bearer {sb_key}", "apikey": sb_key},
                    )
            except httpx.HTTPError as exc:
                logger.warning("Failed to delete Supabase asset %s: %s", obj_name, exc)
        return

    match = re.search(r"/api/v1/reels/media/([a-f0-9]{32}\.(?:mp4|mov|jpg|png))$", media_url)
    if match:
        local_file = REELS_MEDIA_DIR / match.group(1)
        if local_file.exists():
            local_file.unlink(missing_ok=True)


async def ensure_reels_table(db: AsyncSession) -> None:
    conn = await db.connection()
    await conn.run_sync(
        lambda sync_conn: ScheduledReel.metadata.create_all(
            sync_conn,
            tables=[cast(Table, ScheduledReel.__table__)],
            checkfirst=True,
        )
    )


class AutoDmConfig(BaseModel):
    enabled: bool = False
    keywords: list[str] = Field(default_factory=lambda: ["LINK"])
    comment_reply: str = "Sent to your DM! Check your messages 👇"
    anti_spam_enabled: bool = True
    anti_spam_variants: list[str] = Field(
        default_factory=lambda: [
            "Sent to your DM! 👇",
            "Just DMed you the details! ✨",
            "Check your inbox! 🙌",
            "Dropped it in your DMs! 🚀",
            "Sent! Let me know if you need help 😊",
        ]
    )
    dm_text: str = "Here is the link you asked for!"
    button_title: str | None = None
    link_url: str | None = None


class ReelCreateRequest(BaseModel):
    instagram_account_id: uuid.UUID
    video_url: str = Field(min_length=5, max_length=1500)
    cover_url: str | None = Field(default=None, max_length=1500)
    caption: str = Field(default="", max_length=2200)
    share_to_feed: bool = True
    series_name: str | None = Field(default=None, max_length=60)
    publish_now: bool = False
    scheduled_at: datetime | None = None
    auto_dm: AutoDmConfig = Field(default_factory=AutoDmConfig)


class ReelAiComposeRequest(BaseModel):
    instagram_account_id: uuid.UUID
    topic: str = Field(default="", max_length=500)
    filename: str | None = Field(default=None, max_length=120)
    video_url: str | None = Field(default=None, max_length=1500)
    auto_dm_keyword: str | None = Field(default=None, max_length=40)


class ReelResponse(BaseModel):
    id: uuid.UUID
    instagram_account_id: uuid.UUID
    ig_username: str
    video_url: str
    cover_url: str | None
    caption: str
    status: str
    scheduled_at: datetime | None
    published_at: datetime | None
    ig_media_id: str | None
    error_message: str | None
    auto_dm_config: dict[str, Any]
    automation_rule_id: uuid.UUID | None
    created_at: datetime
    dms_triggered: int = 0


def _to_response(reel: ScheduledReel, ig_username: str, dms_triggered: int = 0) -> ReelResponse:
    return ReelResponse(
        id=reel.id,
        instagram_account_id=reel.instagram_account_id,
        ig_username=ig_username,
        video_url=reel.video_url,
        cover_url=reel.cover_url,
        caption=reel.caption,
        status=reel.status,
        scheduled_at=reel.scheduled_at,
        published_at=reel.published_at,
        ig_media_id=reel.ig_media_id,
        error_message=reel.error_message,
        auto_dm_config=dict(reel.auto_dm_config or {}),
        automation_rule_id=reel.automation_rule_id,
        created_at=reel.created_at,
        dms_triggered=dms_triggered,
    )


async def execute_reel_publish(db: AsyncSession, reel: ScheduledReel) -> ScheduledReel:
    """Publish a ScheduledReel to Instagram and auto-bind Comment-to-DM automation."""
    row = (
        await db.execute(
            select(InstagramAccount, OAuthToken)
            .join(OAuthToken, OAuthToken.instagram_account_id == InstagramAccount.id)
            .where(InstagramAccount.id == reel.instagram_account_id)
        )
    ).first()
    if row is None:
        reel.status = "failed"
        reel.error_message = "Instagram account or OAuth token not found."
        await db.commit()
        return reel

    account, token_row = row
    reel.status = "publishing"
    reel.error_message = None
    await db.commit()

    auto_cfg = dict(reel.auto_dm_config or {})
    share_to_feed = bool(auto_cfg.get("share_to_feed", True))
    client = MetaInstagramMessagingClient()
    access_token = decrypt_token(token_row.encrypted_access_token)
    try:
        ig_media_id = await client.publish_reel(
            ig_user_id=account.ig_user_id,
            video_url=reel.video_url,
            caption=reel.caption,
            access_token=access_token,
            cover_url=reel.cover_url,
            share_to_feed=share_to_feed,
        )
    except MetaAPIError as exc:
        reel.status = "failed"
        reel.error_message = str(exc)
        await db.commit()
        return reel

    reel.status = "published"
    reel.ig_media_id = ig_media_id
    reel.published_at = datetime.now(UTC)

    auto_cfg = dict(reel.auto_dm_config or {})
    if auto_cfg.get("enabled"):
        raw_kws = auto_cfg.get("keywords")
        keywords = (
            [str(k).strip() for k in raw_kws if str(k).strip()]
            if isinstance(raw_kws, list)
            else []
        )
        raw_variants = auto_cfg.get("anti_spam_variants")
        variants = (
            [str(v).strip() for v in raw_variants if str(v).strip()]
            if auto_cfg.get("anti_spam_enabled", True) and isinstance(raw_variants, list)
            else []
        )
        rule = AutomationRule(
            workspace_id=reel.workspace_id,
            instagram_account_id=reel.instagram_account_id,
            name=f"Reel Auto-DM ({', '.join(keywords) or 'Any'})",
            trigger_type="comment_received",
            conditions={
                "channel": "comment_thread",
                "media_id": ig_media_id,
                "keywords": keywords,
            },
            actions={
                "public_comment_reply": auto_cfg.get("comment_reply") or "Sent to your DM!",
                "public_comment_replies": variants,
                "private_reply_dm": auto_cfg.get("dm_text") or "Here are the details!",
                "button_title": auto_cfg.get("button_title"),
                "link_url": auto_cfg.get("link_url"),
            },
            is_enabled=True,
        )
        db.add(rule)
        await db.flush()
        reel.automation_rule_id = rule.id

    await db.commit()
    await db.refresh(reel)

    # Auto-delete temporary Reel video & cover from Supabase/local storage after IG publish
    await _delete_media_asset(reel.video_url)
    await _delete_media_asset(reel.cover_url)
    return reel


@router.post("/upload")
async def upload_reel_video(
    request: Request,
    file: UploadFile = File(...),
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator")),
) -> dict[str, str]:
    """Upload a Reel MP4/MOV and return a public HTTPS URL for Meta Graph API."""
    ext = Path(file.filename or "reel.mp4").suffix.lower()
    if ext not in (".mp4", ".mov"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .mp4 or .mov video files are supported for Reels.",
        )

    data = await file.read()
    if len(data) > MAX_VIDEO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Video must be 60 MB or smaller.",
        )

    safe_name = f"{uuid.uuid4().hex}{ext}"
    content_type = "video/mp4" if ext == ".mp4" else "video/quicktime"
    video_url = await _upload_media_asset(
        data=data,
        safe_name=safe_name,
        content_type=content_type,
        request=request,
    )
    return {"video_url": video_url, "filename": safe_name}


@router.post("/upload-cover")
async def upload_reel_cover(
    request: Request,
    file: UploadFile = File(...),
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator")),
) -> dict[str, str]:
    """Upload a captured cover frame (.jpg/.png) and return a public HTTPS URL."""
    ext = Path(file.filename or "cover.jpg").suffix.lower()
    if ext not in (".jpg", ".jpeg", ".png"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .jpg or .png cover images are supported.",
        )
    data = await file.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cover image max 8 MB.")

    norm_ext = ".jpg" if ext == ".jpeg" else ext
    safe_name = f"{uuid.uuid4().hex}{norm_ext}"
    content_type = "image/jpeg" if norm_ext == ".jpg" else "image/png"
    cover_url = await _upload_media_asset(
        data=data,
        safe_name=safe_name,
        content_type=content_type,
        request=request,
    )
    return {"cover_url": cover_url, "filename": safe_name}


@router.get("/media/{filename}")
async def serve_reel_media(filename: str) -> FileResponse:
    """Publicly serve uploaded Reel media & cover images so Meta servers can ingest them."""
    if not re.fullmatch(r"[a-f0-9]{32}\.(mp4|mov|jpg|png)", filename):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid media name")
    file_path = REELS_MEDIA_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media file not found")
    media_type = (
        "video/mp4"
        if filename.endswith(".mp4")
        else "video/quicktime"
        if filename.endswith(".mov")
        else "image/jpeg"
        if filename.endswith(".jpg")
        else "image/png"
    )
    return FileResponse(path=file_path, media_type=media_type)


@router.post("/ai-compose")
async def ai_compose_reel(
    payload: ReelAiComposeRequest,
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator")),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Generate 3 viral hooks, caption with Comment-CTA, hashtags, and best IST post time."""
    row = (
        await db.execute(
            select(InstagramAccount, Agent)
            .join(Agent, Agent.instagram_account_id == InstagramAccount.id)
            .where(
                InstagramAccount.id == payload.instagram_account_id,
                InstagramAccount.workspace_id == caller.workspace_id,
            )
        )
    ).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")

    account, agent = row
    recent_msgs = (
        await db.scalars(
            select(Message.created_at)
            .where(
                Message.instagram_account_id == account.id,
                Message.sender_type == "customer",
            )
            .order_by(Message.created_at.desc())
            .limit(200)
        )
    ).all()

    hour_buckets = [0] * 8
    bucket_hours = [0, 3, 6, 9, 12, 15, 18, 21]
    bucket_labels = ["12:00 AM", "3:00 AM", "6:00 AM", "9:00 AM", "12:00 PM", "3:00 PM", "6:00 PM", "9:00 PM"]
    for dt in recent_msgs:
        ist_hr = (dt + timedelta(hours=5, minutes=30)).hour
        hour_buckets[ist_hr // 3] += 1
    peak_idx = max(range(8), key=lambda i: hour_buckets[i]) if recent_msgs else 6
    peak_hour_ist = bucket_hours[peak_idx]
    best_time_label = f"{bucket_labels[peak_idx]} IST"

    now_ist = datetime.now(UTC) + timedelta(hours=5, minutes=30)
    target_ist = now_ist.replace(hour=peak_hour_ist, minute=0, second=0, microsecond=0)
    if target_ist <= now_ist + timedelta(minutes=15):
        target_ist = target_ist + timedelta(days=1)
    best_utc_iso = (target_ist - timedelta(hours=5, minutes=30)).replace(tzinfo=UTC).isoformat()

    kw = (payload.auto_dm_keyword or "").strip()
    cta_instruction = (
        f'ending with a short natural CTA telling viewers to comment "{kw}" to get the link in DM'
        if kw
        else "with no forced comment-keyword CTA"
    )
    llm = get_chat_model(agent.llm_provider, agent.llm_model, temperature=0.6)
    prompt_text = (
        f"Account: @{account.ig_username}\n"
        f"Playbook:\n{agent.system_instructions[:1000]}\n\n"
        f"User note/topic (if any): {payload.topic or 'Analyze the attached video directly.'}\n\n"
        "Return strict JSON with keys:\n"
        '- "hooks": array of 3 punchy 1-line opening hooks based on what is actually in the video\n'
        f'- "caption": engaging, human-sounding Instagram Reel caption {cta_instruction}\n'
        '- "hashtags": string of 6-8 relevant hashtags\n'
        '- "viral_score": number from 1 to 10 rating the hook/retention potential\n'
        '- "viral_tip": 1 crisp actionable tip to boost watch time or DM conversions\n'
        "Return ONLY valid JSON."
    )

    content_parts: list[str | dict[str, Any]] = [{"type": "text", "text": prompt_text}]
    video_bytes: bytes | None = None
    video_mime = "video/mp4"
    if payload.filename and re.fullmatch(r"[a-f0-9]{32}\.(mp4|mov)", payload.filename):
        fpath = REELS_MEDIA_DIR / payload.filename
        video_mime = "video/mp4" if payload.filename.endswith(".mp4") else "video/quicktime"
        if fpath.exists() and fpath.stat().st_size <= 15 * 1024 * 1024:
            video_bytes = fpath.read_bytes()
    if video_bytes is None and payload.video_url and payload.video_url.startswith("https://"):
        try:
            safe_video_url = validate_public_url(payload.video_url)
            async with httpx.AsyncClient(timeout=20.0, follow_redirects=False) as client:
                v_resp = await client.get(safe_video_url)
                if not v_resp.is_error and len(v_resp.content) <= 15 * 1024 * 1024:
                    video_bytes = v_resp.content
                    if safe_video_url.lower().endswith(".mov"):
                        video_mime = "video/quicktime"
        except (httpx.HTTPError, ValueError):
            pass
    if video_bytes is not None:
        b64_data = base64.b64encode(video_bytes).decode("ascii")
        content_parts.append({"type": "media", "mime_type": video_mime, "data": b64_data})
        llm = get_chat_model("gemini", "gemini-3.5-flash-lite", temperature=0.6)

    try:
        resp = await llm.ainvoke(
            [
                SystemMessage(content="You are an expert Instagram Reels growth strategist."),
                HumanMessage(content=content_parts),
            ]
        )
    except (ValueError, RuntimeError, OSError, TypeError):
        fallback_llm = get_chat_model(agent.llm_provider, agent.llm_model, temperature=0.6)
        resp = await fallback_llm.ainvoke(
            [
                SystemMessage(content="You are an expert Instagram Reels growth strategist."),
                HumanMessage(content=prompt_text),
            ]
        )
    raw = str(resp.content).strip()
    if raw.startswith("```"):
        raw = raw.strip("`")
        if raw.startswith("json"):
            raw = raw[4:].strip()
    try:
        parsed = json.loads(raw)
    except ValueError:
        parsed = {
            "hooks": [
                f"Stop scrolling if you want {payload.topic}!",
                f"Nobody tells you this about {payload.topic}...",
                f"Here's how we do {payload.topic} in 30 seconds:",
            ],
            "caption": f"{payload.topic or 'New Reel'}\n\nComment \"{kw}\" below and I'll DM you everything directly! 👇" if kw else "Check this out! 👇",
            "hashtags": "#reels #instagram #creator #growth",
            "viral_score": 8,
            "viral_tip": "Add a bold 2-second text hook in the first frame to stop the scroll.",
        }

    return {
        "hooks": parsed.get("hooks", []),
        "caption": parsed.get("caption", ""),
        "hashtags": parsed.get("hashtags", ""),
        "viral_score": parsed.get("viral_score", 8),
        "viral_tip": parsed.get("viral_tip", "Lead with a clear visual hook in the first 2 seconds."),
        "best_time_label": best_time_label,
        "best_scheduled_at": best_utc_iso,
    }


@router.get("", response_model=list[ReelResponse])
async def list_reels(
    account_id: uuid.UUID | None = Query(default=None),
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> list[ReelResponse]:
    """List scheduled and published Reels in the workspace."""
    await ensure_reels_table(db)
    stmt = (
        select(ScheduledReel, InstagramAccount.ig_username)
        .join(InstagramAccount, InstagramAccount.id == ScheduledReel.instagram_account_id)
        .where(ScheduledReel.workspace_id == caller.workspace_id)
    )
    if account_id is not None:
        stmt = stmt.where(ScheduledReel.instagram_account_id == account_id)

    rows = (await db.execute(stmt.order_by(ScheduledReel.created_at.desc()).limit(50))).all()
    media_ids = [r.ig_media_id for r, _ in rows if r.ig_media_id]
    dm_counts: dict[str, int] = {}
    if media_ids:
        from sqlalchemy import func

        sent_msgs = (
            await db.scalars(
                select(Message.metadata_json)
                .where(
                    Message.workspace_id == caller.workspace_id,
                    Message.sender_type == "ai_agent",
                )
                .order_by(Message.created_at.desc())
                .limit(300)
            )
        ).all()
        for meta in sent_msgs:
            if isinstance(meta, dict):
                mid = str(meta.get("media_id") or "")
                if mid in media_ids:
                    dm_counts[mid] = dm_counts.get(mid, 0) + 1
        _ = func  # keep import clean if needed
    return [
        _to_response(reel, ig_username, dms_triggered=dm_counts.get(reel.ig_media_id or "", 0))
        for reel, ig_username in rows
    ]


@router.post("", response_model=ReelResponse, status_code=status.HTTP_201_CREATED)
async def create_reel(
    payload: ReelCreateRequest,
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator")),
    db: AsyncSession = Depends(get_db),
) -> ReelResponse:
    """Create a scheduled Reel or publish it immediately with optional Auto-DM binding."""
    await ensure_reels_table(db)
    account = await db.scalar(
        select(InstagramAccount).where(
            InstagramAccount.id == payload.instagram_account_id,
            InstagramAccount.workspace_id == caller.workspace_id,
        )
    )
    if account is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")

    try:
        safe_video_url = validate_public_url(payload.video_url)
        safe_cover_url = validate_public_url(payload.cover_url) if payload.cover_url else None
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    reel_meta = payload.auto_dm.model_dump()
    reel_meta["share_to_feed"] = payload.share_to_feed
    if payload.series_name and payload.series_name.strip():
        reel_meta["series_name"] = payload.series_name.strip()

    reel = ScheduledReel(
        workspace_id=caller.workspace_id,
        instagram_account_id=account.id,
        video_url=safe_video_url,
        cover_url=safe_cover_url,
        caption=payload.caption,
        status="scheduled",
        scheduled_at=payload.scheduled_at or datetime.now(UTC),
        auto_dm_config=reel_meta,
    )
    db.add(reel)
    await db.commit()
    await db.refresh(reel)

    if payload.publish_now:
        reel = await execute_reel_publish(db, reel)

    return _to_response(reel, account.ig_username)


@router.post("/{reel_id}/publish", response_model=ReelResponse)
async def publish_reel_now(
    reel_id: uuid.UUID,
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator")),
    db: AsyncSession = Depends(get_db),
) -> ReelResponse:
    """Immediately publish a scheduled or failed Reel."""
    await ensure_reels_table(db)
    row = (
        await db.execute(
            select(ScheduledReel, InstagramAccount.ig_username)
            .join(InstagramAccount, InstagramAccount.id == ScheduledReel.instagram_account_id)
            .where(ScheduledReel.id == reel_id, ScheduledReel.workspace_id == caller.workspace_id)
        )
    ).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reel not found")

    reel, ig_username = row
    reel = await execute_reel_publish(db, reel)
    return _to_response(reel, ig_username)


@router.delete("/{reel_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reel(
    reel_id: uuid.UUID,
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator")),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Delete a scheduled or failed Reel."""
    await ensure_reels_table(db)
    reel = await db.scalar(
        select(ScheduledReel).where(
            ScheduledReel.id == reel_id,
            ScheduledReel.workspace_id == caller.workspace_id,
        )
    )
    if reel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reel not found")
    v_url, c_url = reel.video_url, reel.cover_url
    await db.delete(reel)
    await db.commit()
    await _delete_media_asset(v_url)
    await _delete_media_asset(c_url)
