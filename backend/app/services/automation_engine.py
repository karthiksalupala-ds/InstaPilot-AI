import random
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.instagram import InstagramAccount
from app.models.messaging import Conversation, Customer, Message
from app.models.operations import AutomationRule, Lead
from app.services.instagram_messaging import MetaInstagramMessagingClient


def _rule_matches(rule: AutomationRule, message: Message, channel: str) -> bool:
    if rule.trigger_type == "dm_received" and channel != "dm":
        return False
    if rule.trigger_type == "comment_received" and channel != "comment_thread":
        return False
    if rule.trigger_type == "story_reply" and not (channel == "dm" and message.message_type == "story_reply"):
        return False
    if rule.trigger_type == "story_mention" and not (channel == "dm" and message.message_type == "story_mention"):
        return False

    conditions = rule.conditions or {}
    req_channel = conditions.get("channel")
    if req_channel and req_channel != channel:
        return False

    req_media_ids = conditions.get("media_ids")
    req_media_id = conditions.get("media_id")
    msg_media_id = str((message.metadata_json or {}).get("media_id") or "")
    if isinstance(req_media_ids, list) and req_media_ids:
        if msg_media_id not in {str(mid) for mid in req_media_ids}:
            return False
    elif req_media_id and str(req_media_id) != "all" and msg_media_id != str(req_media_id):
        return False

    keywords = conditions.get("keywords", [])
    if isinstance(keywords, list) and keywords:
        lowered = message.content.lower()
        if not any(str(kw).lower() in lowered for kw in keywords):
            return False

    return True


async def evaluate_automation_rules(
    *,
    db: AsyncSession,
    account: InstagramAccount,
    conversation: Conversation,
    customer: Customer,
    message: Message,
    access_token: str | None,
    messaging_client: MetaInstagramMessagingClient,
) -> list[str]:
    """Evaluate account-level AutomationRules and execute matched Meta/CRM actions."""
    rules = (
        await db.scalars(
            select(AutomationRule)
            .where(
                AutomationRule.instagram_account_id == account.id,
                AutomationRule.is_enabled.is_(True),
            )
            .order_by(AutomationRule.priority.asc())
        )
    ).all()

    executed_actions: list[str] = []
    comment_id = str((message.metadata_json or {}).get("comment_id", ""))
    postback_payload = str((message.metadata_json or {}).get("postback_payload", ""))
    sent_private_reply = False
    sent_public_reply = False

    # Handle "I'm Following" postback tap to unlock gated link DM
    if access_token and conversation.channel == "dm" and postback_payload.startswith("FOLLOW_CHECK:"):
        target_rule_id = postback_payload.split(":", 1)[1].strip()
        gated_rule = next((r for r in rules if str(r.id) == target_rule_id), None)
        if gated_rule is not None:
            gated_actions = gated_rule.actions or {}
            dm_text = gated_actions.get("private_reply_dm") or gated_actions.get("auto_reply_dm")
            if isinstance(dm_text, str) and dm_text.strip():
                link_url = gated_actions.get("link_url")
                button_title = gated_actions.get("button_title")
                btn_url = link_url.strip() if isinstance(link_url, str) and link_url.strip() else None
                btn_title = button_title.strip() if isinstance(button_title, str) and button_title.strip() else None
                base_dm = dm_text.strip()
                saved_dm = f"{base_dm}\n\n{btn_url}" if btn_url and btn_url not in base_dm else base_dm
                await messaging_client.send_dm(
                    ig_user_id=account.ig_user_id,
                    recipient_igsid=customer.ig_scoped_user_id,
                    text=base_dm,
                    access_token=access_token,
                    button_title=btn_title,
                    button_url=btn_url,
                )
                db.add(
                    Message(
                        workspace_id=account.workspace_id,
                        instagram_account_id=account.id,
                        conversation_id=conversation.id,
                        sender_type="ai_agent",
                        message_type="text",
                        content=saved_dm,
                        delivery_status="sent",
                        metadata_json={"rule_id": str(gated_rule.id), "unlocked_follow_gate": True},
                    )
                )
                executed_actions.append(f"rule:{gated_rule.id}:follow_gate_unlocked")
                await db.commit()
                return executed_actions

    # Prefer post/reel-specific rules over generic "All Posts" rules
    sorted_rules = sorted(
        rules,
        key=lambda r: (
            0 if (r.conditions or {}).get("media_id") or (r.conditions or {}).get("media_ids") else 1,
            r.priority,
        ),
    )

    for rule in sorted_rules:
        if not _rule_matches(rule, message, conversation.channel):
            continue

        actions: dict[str, Any] = rule.actions or {}

        if access_token and conversation.channel == "comment_thread" and comment_id:
            variants_raw = actions.get("public_comment_replies")
            variants = (
                [str(v).strip() for v in variants_raw if str(v).strip()]
                if isinstance(variants_raw, list)
                else []
            )
            public_text = random.choice(variants) if variants else actions.get("public_comment_reply")
            if not sent_public_reply and isinstance(public_text, str) and public_text.strip():
                await messaging_client.reply_to_comment(
                    comment_id=comment_id,
                    text=public_text,
                    access_token=access_token,
                )
                sent_public_reply = True
                executed_actions.append(f"rule:{rule.id}:public_comment_reply")

            private_dm_text = actions.get("private_reply_dm")
            if not sent_private_reply and isinstance(private_dm_text, str) and private_dm_text.strip():
                require_follow = bool((rule.conditions or {}).get("require_follow"))
                if require_follow:
                    gate_text = f"Follow @{account.ig_username} first, then tap below to unlock your link!"
                    await messaging_client.send_private_reply(
                        ig_user_id=account.ig_user_id,
                        comment_id=comment_id,
                        text=gate_text,
                        access_token=access_token,
                        button_title="I'm Following ✓",
                        postback_payload=f"FOLLOW_CHECK:{rule.id}",
                    )
                    db.add(
                        Message(
                            workspace_id=account.workspace_id,
                            instagram_account_id=account.id,
                            conversation_id=conversation.id,
                            sender_type="ai_agent",
                            message_type="text",
                            content=gate_text,
                            delivery_status="sent",
                            metadata_json={"rule_id": str(rule.id), "follow_gate": True},
                        )
                    )
                    sent_private_reply = True
                    executed_actions.append(f"rule:{rule.id}:follow_gate_dm")
                    continue

                link_url = actions.get("link_url")
                button_title = actions.get("button_title")
                btn_url = link_url.strip() if isinstance(link_url, str) and link_url.strip() else None
                btn_title = button_title.strip() if isinstance(button_title, str) and button_title.strip() else None
                base_dm = private_dm_text.strip()
                saved_dm = f"{base_dm}\n\n{btn_url}" if btn_url and btn_url not in base_dm else base_dm
                await messaging_client.send_private_reply(
                    ig_user_id=account.ig_user_id,
                    comment_id=comment_id,
                    text=base_dm,
                    access_token=access_token,
                    button_title=btn_title,
                    button_url=btn_url,
                )
                sent_private_reply = True
                db.add(
                    Message(
                        workspace_id=account.workspace_id,
                        instagram_account_id=account.id,
                        conversation_id=conversation.id,
                        sender_type="ai_agent",
                        message_type="text",
                        content=saved_dm,
                        delivery_status="sent",
                        metadata_json={"rule_id": str(rule.id)},
                    )
                )
                executed_actions.append(f"rule:{rule.id}:private_reply_dm")

        if access_token and conversation.channel == "dm":
            auto_dm_text = actions.get("auto_reply_dm")
            if isinstance(auto_dm_text, str) and auto_dm_text.strip():
                link_url = actions.get("link_url")
                button_title = actions.get("button_title")
                btn_url = link_url.strip() if isinstance(link_url, str) and link_url.strip() else None
                btn_title = button_title.strip() if isinstance(button_title, str) and button_title.strip() else None
                base_dm = auto_dm_text.strip()
                saved_dm = f"{base_dm}\n\n{btn_url}" if btn_url and btn_url not in base_dm else base_dm
                await messaging_client.send_dm(
                    ig_user_id=account.ig_user_id,
                    recipient_igsid=customer.ig_scoped_user_id,
                    text=base_dm,
                    access_token=access_token,
                    button_title=btn_title,
                    button_url=btn_url,
                )
                db.add(
                    Message(
                        workspace_id=account.workspace_id,
                        instagram_account_id=account.id,
                        conversation_id=conversation.id,
                        sender_type="ai_agent",
                        message_type="text",
                        content=saved_dm,
                        delivery_status="sent",
                        metadata_json={"rule_id": str(rule.id)},
                    )
                )
                executed_actions.append(f"rule:{rule.id}:auto_reply_dm")

        lead_interest = actions.get("create_lead_interest")
        if isinstance(lead_interest, str) and lead_interest.strip():
            existing = await db.scalar(
                select(Lead).where(
                    Lead.instagram_account_id == account.id,
                    Lead.customer_id == customer.id,
                    Lead.status.in_(["new", "qualified", "contacted"]),
                )
            )
            if existing is None:
                db.add(
                    Lead(
                        workspace_id=account.workspace_id,
                        instagram_account_id=account.id,
                        customer_id=customer.id,
                        conversation_id=conversation.id,
                        status="new",
                        interest_category=lead_interest[:100],
                        notes=f"Auto-created by rule '{rule.name}'",
                    )
                )
                executed_actions.append(f"rule:{rule.id}:create_lead")

        if actions.get("pause_ai") is True:
            conversation.is_ai_paused = True
            executed_actions.append(f"rule:{rule.id}:pause_ai")

    if executed_actions:
        await db.commit()

    return executed_actions
