import asyncio
from typing import Any

import httpx
import redis.asyncio as aioredis

from app.core.config import get_settings

INSTAGRAM_GRAPH_API = "https://graph.instagram.com/v21.0"
FACEBOOK_GRAPH_API = "https://graph.facebook.com/v21.0"


async def check_account_rate_limit(
    redis_client: aioredis.Redis,
    ig_account_id: str,
    action: str = "send_dm",
    limit_per_hour: int = 700,
) -> bool:
    """Simple sliding-hour counter per Instagram account to respect Meta rate limits."""
    key = f"ratelimit:{action}:{ig_account_id}"
    count = await redis_client.incr(key)
    if count == 1:
        await redis_client.expire(key, 3600)
    return int(count) <= limit_per_hour


class MetaAPIError(RuntimeError):
    """Sanitized Meta Graph API error without exposing URLs or access tokens."""


class MetaInstagramMessagingClient:
    """Official Meta Instagram Messaging & Comment Reply API client."""

    def __init__(self, http_client: httpx.AsyncClient | None = None) -> None:
        self._external_client = http_client

    def _base_url(self) -> str:
        settings = get_settings()
        return FACEBOOK_GRAPH_API if settings.meta_login_config_id else INSTAGRAM_GRAPH_API

    async def _post(self, url: str, access_token: str, **kwargs: Any) -> dict[str, Any]:
        headers = {"Authorization": f"Bearer {access_token}"}
        if self._external_client is not None:
            resp = await self._external_client.post(url, headers=headers, **kwargs)
        else:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(url, headers=headers, **kwargs)

        if resp.is_error:
            try:
                err_msg = resp.json().get("error", {}).get("message") or resp.reason_phrase
            except ValueError:
                err_msg = resp.reason_phrase
            raise MetaAPIError(f"Meta API ({resp.status_code}): {err_msg}")
        return dict(resp.json())

    async def _get(self, url: str, access_token: str, **kwargs: Any) -> dict[str, Any]:
        headers = {"Authorization": f"Bearer {access_token}"}
        if self._external_client is not None:
            resp = await self._external_client.get(url, headers=headers, **kwargs)
        else:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.get(url, headers=headers, **kwargs)

        if resp.is_error:
            try:
                err_msg = resp.json().get("error", {}).get("message") or resp.reason_phrase
            except ValueError:
                err_msg = resp.reason_phrase
            raise MetaAPIError(f"Meta API ({resp.status_code}): {err_msg}")
        return dict(resp.json())

    @staticmethod
    def _build_message_payload(
        text: str,
        button_title: str | None = None,
        button_url: str | None = None,
        postback_payload: str | None = None,
    ) -> dict[str, Any]:
        if postback_payload and postback_payload.strip():
            title = (button_title or "I'm Following").strip()[:20]
            return {
                "attachment": {
                    "type": "template",
                    "payload": {
                        "template_type": "button",
                        "text": text,
                        "buttons": [
                            {
                                "type": "postback",
                                "title": title,
                                "payload": postback_payload.strip(),
                            }
                        ],
                    },
                }
            }
        if button_url and button_url.strip():
            title = (button_title or "Open Link").strip()[:20]
            return {
                "attachment": {
                    "type": "template",
                    "payload": {
                        "template_type": "button",
                        "text": text,
                        "buttons": [
                            {
                                "type": "web_url",
                                "url": button_url.strip(),
                                "title": title,
                            }
                        ],
                    },
                }
            }
        return {"text": text}

    async def send_dm(
        self,
        ig_user_id: str,
        recipient_igsid: str,
        text: str,
        access_token: str,
        button_title: str | None = None,
        button_url: str | None = None,
        postback_payload: str | None = None,
    ) -> dict[str, Any]:
        """Send a standard Instagram DM within the 24-hour messaging window."""
        return await self._post(
            f"{self._base_url()}/{ig_user_id}/messages",
            access_token=access_token,
            json={
                "recipient": {"id": recipient_igsid},
                "message": self._build_message_payload(text, button_title, button_url, postback_payload),
            },
        )

    async def send_private_reply(
        self,
        ig_user_id: str,
        comment_id: str,
        text: str,
        access_token: str,
        button_title: str | None = None,
        button_url: str | None = None,
        postback_payload: str | None = None,
    ) -> dict[str, Any]:
        """Send a single Private Reply DM referencing a comment_id (7-day window)."""
        return await self._post(
            f"{self._base_url()}/{ig_user_id}/messages",
            access_token=access_token,
            json={
                "recipient": {"comment_id": comment_id},
                "message": self._build_message_payload(text, button_title, button_url, postback_payload),
            },
        )

    async def reply_to_comment(
        self,
        comment_id: str,
        text: str,
        access_token: str,
    ) -> dict[str, Any]:
        """Post a public reply to an Instagram comment."""
        return await self._post(
            f"{self._base_url()}/{comment_id}/replies",
            access_token=access_token,
            json={"message": text},
        )

    async def publish_reel(
        self,
        *,
        ig_user_id: str,
        video_url: str,
        caption: str,
        access_token: str,
        cover_url: str | None = None,
        share_to_feed: bool = True,
    ) -> str:
        """Create a Reels media container, wait for processing, and publish it."""
        base = self._base_url()
        payload: dict[str, Any] = {
            "media_type": "REELS",
            "video_url": video_url,
            "caption": caption,
            "share_to_feed": share_to_feed,
        }
        if cover_url:
            payload["cover_url"] = cover_url

        container = await self._post(f"{base}/{ig_user_id}/media", access_token=access_token, json=payload)
        container_id = str(container.get("id") or "")
        if not container_id:
            raise MetaAPIError("Meta API did not return a Reel container ID")

        for _ in range(20):
            status_resp = await self._get(
                f"{base}/{container_id}",
                access_token=access_token,
                params={"fields": "status_code"},
            )
            status_code = str(status_resp.get("status_code") or "").upper()
            if status_code == "FINISHED":
                break
            if status_code in ("ERROR", "EXPIRED"):
                raise MetaAPIError(f"Reel processing failed with status: {status_code}")
            await asyncio.sleep(3)

        published = await self._post(
            f"{base}/{ig_user_id}/media_publish",
            access_token=access_token,
            json={"creation_id": container_id},
        )
        return str(published.get("id") or container_id)
