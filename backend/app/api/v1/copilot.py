import json
import logging
import uuid
from collections.abc import AsyncGenerator
from typing import Any

from arq import create_pool
from arq.connections import ArqRedis, RedisSettings
from fastapi import APIRouter, Depends, HTTPException, status
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_workspace_role
from app.core.config import get_settings
from app.db.session import get_db
from app.models.instagram import Agent, InstagramAccount
from app.models.knowledge import KnowledgeBase, KnowledgeDocument
from app.models.messaging import Message
from app.models.operations import AgentExecutionLog, Lead
from app.models.tenant import WorkspaceMember
from app.services.llm_factory import get_chat_model

router = APIRouter(prefix="/accounts/{account_id}/copilot", tags=["copilot"])


class CopilotHistoryItem(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=2000)


class CopilotChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[CopilotHistoryItem] = Field(default_factory=list)


async def get_arq_pool() -> AsyncGenerator[ArqRedis, None]:
    pool = await create_pool(RedisSettings.from_dsn(get_settings().redis_url))
    try:
        yield pool
    finally:
        await pool.aclose()


async def _load_account_context(
    account_id: uuid.UUID,
    workspace_id: uuid.UUID,
    db: AsyncSession,
) -> tuple[InstagramAccount, Agent | None, list[KnowledgeDocument], list[str], list[str], list[str]]:
    account = await db.scalar(
        select(InstagramAccount).where(
            InstagramAccount.id == account_id,
            InstagramAccount.workspace_id == workspace_id,
        )
    )
    if account is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")

    agent = await db.scalar(select(Agent).where(Agent.instagram_account_id == account.id))
    docs = (
        await db.scalars(
            select(KnowledgeDocument)
            .where(KnowledgeDocument.instagram_account_id == account.id)
            .order_by(KnowledgeDocument.created_at.desc())
            .limit(12)
        )
    ).all()
    customer_msgs = (
        await db.scalars(
            select(Message.content)
            .where(Message.instagram_account_id == account.id, Message.sender_type == "customer")
            .order_by(Message.created_at.desc())
            .limit(15)
        )
    ).all()
    operator_msgs = (
        await db.scalars(
            select(Message.content)
            .where(Message.instagram_account_id == account.id, Message.sender_type == "human_operator")
            .order_by(Message.created_at.desc())
            .limit(10)
        )
    ).all()
    intent_rows = (
        await db.execute(
            select(AgentExecutionLog.intent, func.count())
            .where(AgentExecutionLog.instagram_account_id == account.id)
            .group_by(AgentExecutionLog.intent)
            .order_by(func.count().desc())
            .limit(5)
        )
    ).all()
    intents = [f"{intent} ({cnt})" for intent, cnt in intent_rows]
    return (
        account,
        agent,
        list(docs),
        [m for m in customer_msgs if m],
        [m for m in operator_msgs if m],
        intents,
    )


def _extract_text(raw: Any) -> str:
    if isinstance(raw, list):
        return "\n".join(str(b.get("text", "")) for b in raw if isinstance(b, dict) and b.get("text")).strip()
    return str(raw).strip()


@router.get("/suggestions")
async def get_copilot_suggestions(
    account_id: uuid.UUID,
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator", "viewer")),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Return proactive context-aware Copilot starter chips for the active Instagram account."""
    account, _agent, docs, customer_msgs, _op_msgs, intents = await _load_account_context(
        account_id, caller.workspace_id, db
    )
    lead_count = int(
        await db.scalar(
            select(func.count()).select_from(Lead).where(Lead.instagram_account_id == account.id)
        )
        or 0
    )
    chips: list[str] = []
    if len(docs) == 0:
        chips.append("Interview me to build my AGENT.md & Knowledge Base")
    else:
        chips.append("Review & improve my AGENT.md playbook")
    if customer_msgs:
        chips.append("What are my followers asking most & what Reel should I post?")
    chips.append("Learn my reply style from past chats")
    if lead_count == 0 and customer_msgs:
        chips.append("Why aren't more DMs converting into leads?")

    return {
        "ig_username": account.ig_username,
        "doc_count": len(docs),
        "intent_summary": intents,
        "chips": chips[:4],
    }


@router.post("/learn-style")
async def learn_reply_style(
    account_id: uuid.UUID,
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator")),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Analyze past operator replies & KB docs to generate a tailored AGENT.md playbook."""
    account, agent, docs, customer_msgs, operator_msgs, _intents = await _load_account_context(
        account_id, caller.workspace_id, db
    )
    if agent is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")

    if get_settings().gemini_api_key:
        llm = get_chat_model("gemini", "gemini-3.5-flash-lite", 0.3)
        prompt = (
            f"Create a clean, concise AGENT.md playbook for @{account.ig_username}'s Instagram DM AI agent.\n"
            f"Past creator replies (mirror this tone/language/emoji style): {operator_msgs or ['(none yet - use warm creator tone)']}\n"
            f"Knowledge Base titles: {[d.title for d in docs]}\n"
            f"Recent follower questions: {customer_msgs[:8]}\n\n"
            "Format strictly as markdown sections:\n"
            "# Identity\n# Tone & Language\n# Offers & Links\n# Guardrails\n"
            "Keep it under 180 words."
        )
        resp = await llm.ainvoke([
            SystemMessage(content="You write crisp AGENT.md playbooks for Instagram AI assistants."),
            HumanMessage(content=prompt),
        ])
        playbook_md = _extract_text(resp.content)
    else:
        playbook_md = (
            f"# Identity\nOfficial AI assistant for @{account.ig_username}.\n\n"
            "# Tone & Language\nWarm, concise, creator-style replies matching the follower's language.\n\n"
            "# Guardrails\nNever invent prices or policies outside the Knowledge Base."
        )

    agent.system_instructions = playbook_md
    await db.commit()
    return {
        "playbook_md": playbook_md,
        "message_count_analyzed": len(operator_msgs),
    }


@router.post("/chat")
async def copilot_chat(
    account_id: uuid.UUID,
    payload: CopilotChatRequest,
    caller: WorkspaceMember = Depends(require_workspace_role("owner", "admin", "operator")),
    db: AsyncSession = Depends(get_db),
    arq_pool: ArqRedis = Depends(get_arq_pool),
) -> dict[str, Any]:
    """Interactive Pilot Copilot: interviews the user, updates AGENT.md/KB, and answers insights."""
    account, agent, docs, customer_msgs, operator_msgs, intents = await _load_account_context(
        account_id, caller.workspace_id, db
    )

    if not get_settings().gemini_api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured",
        )

    doc_summary = [f"- {d.title} ({d.source_type}, {d.status})" for d in docs]
    system_prompt = (
        f"You are Pilot Copilot, the smart onboarding & analytics helper inside InstaPilot AI for @{account.ig_username}.\n"
        "You have TWO jobs:\n"
        "1. HELP BUILD THEIR AGENT: If the user wants to teach their AI or doesn't know what to put in Knowledge Base, "
        "ask 1-2 short, friendly questions at a time about what they do, prices/links, and how they reply. "
        "Once they give useful details, output `updated_playbook_md` (a clean AGENT.md with # Identity, # Tone & Language, # Offers & Links, # Guardrails) "
        "and/or `kb_note` (`{title, content}`) so we save it automatically.\n"
        "2. ANALYTICS & INSIGHTS: Answer questions about follower intents, engagement, and what Reels to post using the live data below. "
        "(Note: Meta forbids exposing individual unfollower names; explain aggregate trends honestly.)\n\n"
        f"LIVE ACCOUNT CONTEXT:\n"
        f"- Handle: @{account.ig_username} (AI {'ON' if account.is_agent_enabled else 'OFF'}, mode={account.automation_mode})\n"
        f"- Current AGENT.md:\n{(agent.system_instructions if agent else 'None')[:800]}\n"
        f"- Knowledge Sources ({len(docs)}):\n{chr(10).join(doc_summary) or 'None yet'}\n"
        f"- Top Intents: {intents or ['None yet']}\n"
        f"- Recent Follower DMs: {customer_msgs[:10]}\n"
        f"- Creator Past Replies: {operator_msgs[:6]}\n\n"
        "Return ONLY valid JSON with keys:\n"
        '- "reply": string (friendly, concise response to the user)\n'
        '- "updated_playbook_md": string or null (only when updating/creating AGENT.md)\n'
        '- "kb_note": {"title": string, "content": string} or null (only when saving new facts/FAQ to KB)\n'
        '- "suggested_chips": array of 2 short follow-up prompts for the user'
    )

    messages: list[BaseMessage] = [SystemMessage(content=system_prompt)]
    for h in payload.history[-8:]:
        if h.role == "user":
            messages.append(HumanMessage(content=h.content))
        else:
            messages.append(AIMessage(content=h.content))
    messages.append(HumanMessage(content=payload.message))

    llm = get_chat_model("gemini", "gemini-3.5-flash-lite", 0.3)
    resp = await llm.ainvoke(messages)
    raw_text = _extract_text(resp.content)
    cleaned = raw_text.removeprefix("```json").removeprefix("```").removesuffix("```").strip()

    reply = raw_text
    updated_playbook: str | None = None
    kb_note: dict[str, str] | None = None
    suggested_chips: list[str] = []

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            reply = str(parsed.get("reply") or raw_text)
            if isinstance(parsed.get("updated_playbook_md"), str) and parsed["updated_playbook_md"].strip():
                updated_playbook = parsed["updated_playbook_md"].strip()
            if isinstance(parsed.get("kb_note"), dict):
                t = str(parsed["kb_note"].get("title") or "").strip()
                c = str(parsed["kb_note"].get("content") or "").strip()
                if t and c:
                    kb_note = {"title": t[:200], "content": c}
            if isinstance(parsed.get("suggested_chips"), list):
                suggested_chips = [str(s) for s in parsed["suggested_chips"][:3]]
    except ValueError as exc:
        logging.getLogger(__name__).warning("Copilot JSON parse fallback: %s", exc)

    actions_taken: list[str] = []
    playbook_updated = False
    kb_added: str | None = None

    if updated_playbook and agent is not None:
        agent.system_instructions = updated_playbook
        playbook_updated = True
        actions_taken.append("Updated AGENT.md Playbook")

    if kb_note is not None:
        kb = await db.scalar(select(KnowledgeBase).where(KnowledgeBase.instagram_account_id == account.id))
        if kb is None:
            kb = KnowledgeBase(
                workspace_id=caller.workspace_id,
                instagram_account_id=account.id,
                name=f"@{account.ig_username} Knowledge Base",
            )
            db.add(kb)
            await db.flush()
        doc = KnowledgeDocument(
            workspace_id=caller.workspace_id,
            instagram_account_id=account.id,
            knowledge_base_id=kb.id,
            source_type="manual_text",
            title=kb_note["title"],
            raw_content=kb_note["content"],
            status="pending",
            is_enabled=True,
        )
        db.add(doc)
        await db.commit()
        await db.refresh(doc)
        await arq_pool.enqueue_job("index_knowledge_document_job", str(doc.id))
        kb_added = kb_note["title"]
        actions_taken.append(f"Saved '{kb_added}' to Knowledge Base")
    elif playbook_updated:
        await db.commit()

    return {
        "reply": reply,
        "actions_taken": actions_taken,
        "playbook_updated": playbook_updated,
        "kb_added": kb_added,
        "suggested_chips": suggested_chips,
    }
