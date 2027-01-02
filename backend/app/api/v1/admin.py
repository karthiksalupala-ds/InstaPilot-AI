import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from redis.exceptions import RedisError
from sqlalchemy import func, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.redis import create_redis_client
from app.db.session import get_db
from app.models.instagram import InstagramAccount
from app.models.messaging import Message
from app.models.operations import ScheduledReel
from app.models.tenant import User, Workspace, WorkspaceMember

router = APIRouter(prefix="/admin", tags=["admin"])

MAINTENANCE_MODE_KEY = "pilotgram:platform:maintenance_mode"
MAINTENANCE_MSG_KEY = "pilotgram:platform:maintenance_message"
ANNOUNCEMENT_KEY = "pilotgram:platform:announcement"


async def require_platform_admin(current_user: User = Depends(get_current_user)) -> User:
    """Ensure the caller's verified email is listed in PLATFORM_ADMIN_EMAILS."""
    settings = get_settings()
    if current_user.email.lower() not in settings.platform_admin_email_set:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Platform administrator access required",
        )
    return current_user


async def _read_platform_flags() -> tuple[bool, str, str]:
    try:
        redis_client = create_redis_client()
        try:
            mode_raw, msg_raw, ann_raw = await redis_client.mget(
                MAINTENANCE_MODE_KEY,
                MAINTENANCE_MSG_KEY,
                ANNOUNCEMENT_KEY,
            )
            mode = (mode_raw or b"").decode() if isinstance(mode_raw, bytes) else str(mode_raw or "")
            msg = (msg_raw or b"").decode() if isinstance(msg_raw, bytes) else str(msg_raw or "")
            ann = (ann_raw or b"").decode() if isinstance(ann_raw, bytes) else str(ann_raw or "")
            return mode == "1", msg, ann
        finally:
            await redis_client.aclose()
    except (RedisError, OSError):
        return False, "", ""


class PlatformStatusResponse(BaseModel):
    maintenance_mode: bool
    maintenance_message: str
    announcement: str


class MaintenanceUpdateRequest(BaseModel):
    maintenance_mode: bool
    maintenance_message: str = Field(default="", max_length=500)
    announcement: str = Field(default="", max_length=500)


class ServiceHealthItem(BaseModel):
    name: str
    ok: bool
    detail: str


class PlatformOverviewResponse(BaseModel):
    maintenance_mode: bool
    maintenance_message: str
    announcement: str
    total_users: int
    active_users: int
    total_workspaces: int
    total_ig_accounts: int
    total_reels: int
    total_messages: int
    services: list[ServiceHealthItem]


class PlatformUserItem(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    is_active: bool
    workspace_count: int
    created_at: datetime


class UserStatusUpdateRequest(BaseModel):
    is_active: bool


@router.get("/status", response_model=PlatformStatusResponse)
async def get_platform_status() -> PlatformStatusResponse:
    """Publicly readable maintenance & announcement banner flags."""
    mode, msg, ann = await _read_platform_flags()
    return PlatformStatusResponse(
        maintenance_mode=mode,
        maintenance_message=msg or "Scheduled maintenance is in progress. Please check back shortly.",
        announcement=ann,
    )


@router.get("/overview", response_model=PlatformOverviewResponse)
async def get_platform_overview(
    _admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
) -> PlatformOverviewResponse:
    """Return platform-wide metrics, maintenance flags, and live service health."""
    settings = get_settings()
    mode, msg, ann = await _read_platform_flags()

    db_ok = True
    try:
        await db.execute(text("SELECT 1"))
    except (SQLAlchemyError, OSError):
        db_ok = False

    redis_ok = False
    try:
        redis_client = create_redis_client()
        try:
            redis_ok = bool(await redis_client.ping())
        finally:
            await redis_client.aclose()
    except (RedisError, OSError):
        redis_ok = False

    total_users = int(await db.scalar(select(func.count()).select_from(User)) or 0)
    active_users = int(
        await db.scalar(select(func.count()).select_from(User).where(User.is_active.is_(True))) or 0
    )
    total_workspaces = int(await db.scalar(select(func.count()).select_from(Workspace)) or 0)
    total_ig_accounts = int(await db.scalar(select(func.count()).select_from(InstagramAccount)) or 0)
    total_reels = int(await db.scalar(select(func.count()).select_from(ScheduledReel)) or 0)
    total_messages = int(await db.scalar(select(func.count()).select_from(Message)) or 0)

    services = [
        ServiceHealthItem(name="PostgreSQL (Supabase)", ok=db_ok, detail="Connected" if db_ok else "Unreachable"),
        ServiceHealthItem(name="Redis (Queues & Flags)", ok=redis_ok, detail="Connected" if redis_ok else "Unreachable"),
        ServiceHealthItem(
            name="Google OAuth",
            ok=bool(settings.google_client_id and settings.google_client_secret),
            detail="Configured" if (settings.google_client_id and settings.google_client_secret) else "Missing keys",
        ),
        ServiceHealthItem(
            name="Meta Graph API",
            ok=bool(settings.meta_app_id and settings.meta_app_secret),
            detail="Configured" if (settings.meta_app_id and settings.meta_app_secret) else "Missing keys",
        ),
        ServiceHealthItem(
            name="Supabase Storage (Reels)",
            ok=bool(settings.supabase_url and settings.supabase_service_role_key),
            detail=settings.supabase_reels_bucket if settings.supabase_url else "Not configured",
        ),
        ServiceHealthItem(
            name="AI LLM Key (Gemini / Groq)",
            ok=bool(settings.gemini_api_key or settings.groq_api_key),
            detail=settings.default_llm_model if (settings.gemini_api_key or settings.groq_api_key) else "Missing key",
        ),
    ]

    return PlatformOverviewResponse(
        maintenance_mode=mode,
        maintenance_message=msg,
        announcement=ann,
        total_users=total_users,
        active_users=active_users,
        total_workspaces=total_workspaces,
        total_ig_accounts=total_ig_accounts,
        total_reels=total_reels,
        total_messages=total_messages,
        services=services,
    )


@router.post("/maintenance", response_model=PlatformStatusResponse)
async def update_maintenance_flags(
    payload: MaintenanceUpdateRequest,
    _admin: User = Depends(require_platform_admin),
) -> PlatformStatusResponse:
    """Toggle maintenance mode or update the site-wide announcement banner."""
    try:
        redis_client = create_redis_client()
        try:
            await redis_client.mset(
                {
                    MAINTENANCE_MODE_KEY: "1" if payload.maintenance_mode else "0",
                    MAINTENANCE_MSG_KEY: payload.maintenance_message.strip(),
                    ANNOUNCEMENT_KEY: payload.announcement.strip(),
                }
            )
        finally:
            await redis_client.aclose()
    except (RedisError, OSError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Redis is unavailable; could not save maintenance settings.",
        ) from exc

    return PlatformStatusResponse(
        maintenance_mode=payload.maintenance_mode,
        maintenance_message=payload.maintenance_message.strip(),
        announcement=payload.announcement.strip(),
    )


@router.get("/users", response_model=list[PlatformUserItem])
async def list_platform_users(
    _admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
) -> list[PlatformUserItem]:
    """List all registered users across the platform."""
    ws_counts = (
        select(WorkspaceMember.user_id, func.count(WorkspaceMember.id).label("ws_count"))
        .group_by(WorkspaceMember.user_id)
        .subquery()
    )
    rows = (
        await db.execute(
            select(User, func.coalesce(ws_counts.c.ws_count, 0))
            .outerjoin(ws_counts, ws_counts.c.user_id == User.id)
            .order_by(User.created_at.desc())
            .limit(200)
        )
    ).all()
    return [
        PlatformUserItem(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            is_active=user.is_active,
            workspace_count=int(ws_count or 0),
            created_at=user.created_at,
        )
        for user, ws_count in rows
    ]


@router.patch("/users/{user_id}/status", response_model=PlatformUserItem)
async def update_platform_user_status(
    user_id: uuid.UUID,
    payload: UserStatusUpdateRequest,
    admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
) -> PlatformUserItem:
    """Suspend or reactivate a user account."""
    if user_id == admin.id and not payload.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot suspend your own platform admin account.",
        )
    user = await db.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.is_active = payload.is_active
    await db.commit()
    await db.refresh(user)
    ws_count = int(
        await db.scalar(
            select(func.count()).select_from(WorkspaceMember).where(WorkspaceMember.user_id == user.id)
        )
        or 0
    )
    return PlatformUserItem(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_active=user.is_active,
        workspace_count=ws_count,
        created_at=user.created_at,
    )
