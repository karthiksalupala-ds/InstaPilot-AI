"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Bot,
  MessageSquare,
  Play,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getStoredAuth } from "@/lib/auth";

interface IgAccount {
  id: string;
  ig_user_id: string;
  ig_username: string;
  account_type: string;
  connection_status: string;
  automation_mode: "auto" | "approval" | "manual";
  is_agent_enabled: boolean;
  webhook_subscribed: boolean;
  last_webhook_at?: string | null;
  token_expires_at?: string | null;
}

interface IgMediaItem {
  id: string;
  caption?: string;
  media_type: string;
  media_url?: string;
  thumbnail_url?: string;
  like_count?: number;
  comments_count?: number;
}

interface RuleRow {
  id: string;
  name: string;
  trigger_type: string;
  is_enabled: boolean;
  conditions?: { keywords?: string[]; media_id?: string; media_ids?: string[]; require_follow?: boolean };
  actions?: {
    private_reply_dm?: string;
    auto_reply_dm?: string;
    link_url?: string;
    button_title?: string;
    public_comment_reply?: string;
  };
}

interface AgentConfig {
  id: string;
  name: string;
  system_instructions: string;
  personality: string;
  llm_provider: "gemini" | "groq";
  llm_model: string;
  temperature: number;
}

interface KbDoc {
  id: string;
  title: string;
  source_type: string;
  source_url?: string | null;
  raw_content?: string | null;
  status: string;
}

const SUGGESTED_KEYWORDS = ["link", "shop", "order", "buy", "price", "discount", "info", "details"];

const ROLE_PRESETS = [
  { id: "creator", label: "Creator / Editor", desc: "Helps followers with edits, presets & collabs" },
  { id: "store", label: "Online Store", desc: "Answers product, price, stock & shipping questions" },
  { id: "agency", label: "Agency / Coach", desc: "Qualifies leads & shares booking links" },
  { id: "support", label: "Support Desk", desc: "Friendly FAQ & order support" },
];

const TONE_PRESETS = [
  { id: "friendly", label: "Friendly & Casual" },
  { id: "professional", label: "Professional" },
  { id: "direct", label: "Short & Direct" },
];

const DM_PRESETS = [
  {
    label: "Send Pricing",
    keywords: "price, pricing, cost, rate",
    reply: "Here are our current packages & pricing!",
    btnTitle: "View Pricing",
  },
  {
    label: "Send Portfolio",
    keywords: "portfolio, work, samples",
    reply: "Check out our latest work & edits here:",
    btnTitle: "View Portfolio",
  },
  {
    label: "Book a Call",
    keywords: "book, call, order, hire",
    reply: "Let's work together! Pick a time or place your order here:",
    btnTitle: "Book Now",
  },
];

export default function AccountHubPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const accountId = params?.id || "";

  const [tab, setTab] = useState<"comments" | "dm" | "knowledge" | "settings">("comments");
  const [account, setAccount] = useState<IgAccount | null>(null);
  const [media, setMedia] = useState<IgMediaItem[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [rules, setRules] = useState<RuleRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Comment Automation Builder state
  const [mediaFilter, setMediaFilter] = useState<"all" | "reels" | "posts">("all");
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [allMediaMode, setAllMediaMode] = useState(true);
  const [previewStep, setPreviewStep] = useState<"post" | "comments" | "dm">("dm");
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleName, setRuleName] = useState("Send link on keyword");
  const [keywords, setKeywords] = useState<string[]>(["link"]);
  const [customKw, setCustomKw] = useState("");
  const [replyText, setReplyText] = useState("Here's your link! Let me know if you have any questions.");
  const [buttonTitle, setButtonTitle] = useState("Open Link");
  const [linkUrl, setLinkUrl] = useState("");
  const [publicCommentReply, setPublicCommentReply] = useState("Sent you a DM! 🙌");
  const [requireFollow, setRequireFollow] = useState(false);
  const [savingRule, setSavingRule] = useState(false);

  // DM Automation: AI Agent + DM Keyword Rules
  const [agent, setAgent] = useState<AgentConfig | null>(null);
  const [rolePreset, setRolePreset] = useState("creator");
  const [tonePreset, setTonePreset] = useState("friendly");
  const [showAdvancedAi, setShowAdvancedAi] = useState(false);
  const [savingAgent, setSavingAgent] = useState(false);
  const [sandboxMsg, setSandboxMsg] = useState("Hi, what are your prices?");
  const [sandboxReply, setSandboxReply] = useState<string | null>(null);
  const [dmKeywords, setDmKeywords] = useState("price, info");
  const [dmReplyText, setDmReplyText] = useState("Thanks for messaging! Here are our details:");
  const [dmButtonTitle, setDmButtonTitle] = useState("View Details");
  const [dmLinkUrl, setDmLinkUrl] = useState("");

  // Knowledge Base (Drop Anything: PDF, URL, or Text)
  const [docs, setDocs] = useState<KbDoc[]>([]);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);
  const [kbTitle, setKbTitle] = useState("");
  const [kbInput, setKbInput] = useState("");
  const [kbPdfFile, setKbPdfFile] = useState<File | null>(null);
  const [savingKb, setSavingKb] = useState(false);

  async function refreshAll() {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    const [accList, ruleList, kbList] = await Promise.all([
      apiFetch<IgAccount[]>("/instagram/accounts", auth),
      apiFetch<RuleRow[]>(`/accounts/${accountId}/automation-rules`, auth),
      apiFetch<KbDoc[]>(`/accounts/${accountId}/knowledge/documents`, auth),
    ]);
    const found = accList.find((a) => a.id === accountId) || null;
    setAccount(found);
    setRules(ruleList);
    setDocs(kbList);
    apiFetch<AgentConfig>(`/accounts/${accountId}/agent`, auth).then(setAgent).catch(() => undefined);
  }

  useEffect(() => {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search);
      const qTab = q.get("tab");
      const qMedia = q.get("mediaId");
      if (qTab === "comments" || qTab === "dm" || qTab === "knowledge" || qTab === "settings") {
        setTab(qTab);
      }
      if (qMedia && qMedia !== "all") {
        setAllMediaMode(false);
        setSelectedMediaIds([qMedia]);
      }
    }
    void refreshAll();
    setLoadingMedia(true);
    apiFetch<IgMediaItem[]>(`/instagram/accounts/${accountId}/media?limit=60`, auth)
      .then(setMedia)
      .catch(() => setMedia([]))
      .finally(() => setLoadingMedia(false));

    const onCopilotUpdated = () => {
      void refreshAll();
    };
    const onSwitchTab = (ev: Event) => {
      const nextTab = (ev as CustomEvent<string>).detail;
      if (nextTab === "comments" || nextTab === "dm" || nextTab === "knowledge" || nextTab === "settings") {
        setTab(nextTab);
      }
    };
    window.addEventListener("instapilot:copilot-updated", onCopilotUpdated);
    window.addEventListener("instapilot:switch-tab", onSwitchTab);
    return () => {
      window.removeEventListener("instapilot:copilot-updated", onCopilotUpdated);
      window.removeEventListener("instapilot:switch-tab", onSwitchTab);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  const commentRules = rules.filter((r) => r.trigger_type === "comment_received");
  const dmRules = rules.filter((r) => r.trigger_type === "dm_received");
  const storyRules = rules.filter(
    (r) => r.trigger_type === "story_reply" || r.trigger_type === "story_mention"
  );

  function findRuleForMedia(mediaId: string): RuleRow | undefined {
    return commentRules.find(
      (r) =>
        r.conditions?.media_id === mediaId ||
        (Array.isArray(r.conditions?.media_ids) && r.conditions.media_ids.includes(mediaId))
    );
  }

  function loadRuleIntoEditor(rule: RuleRow) {
    setEditingRuleId(rule.id);
    setRuleName(rule.name);
    setKeywords(rule.conditions?.keywords?.length ? rule.conditions.keywords : ["link"]);
    setReplyText(rule.actions?.private_reply_dm || "");
    setButtonTitle(rule.actions?.button_title || "Open Link");
    setLinkUrl(rule.actions?.link_url || "");
    setPublicCommentReply(rule.actions?.public_comment_reply || "");
    setRequireFollow(Boolean(rule.conditions?.require_follow));
  }

  function toggleMediaSelection(mediaId: string) {
    setAllMediaMode(false);
    setSelectedMediaIds((prev) => {
      const next = prev.includes(mediaId) ? prev.filter((id) => id !== mediaId) : [...prev, mediaId];
      if (next.length === 1) {
        const existing = findRuleForMedia(next[0]);
        if (existing) loadRuleIntoEditor(existing);
        else {
          setEditingRuleId(null);
          setRuleName("Send link on keyword");
          setLinkUrl("");
        }
      } else {
        setEditingRuleId(null);
      }
      return next;
    });
  }

  async function saveCommentAutomation() {
    const auth = getStoredAuth();
    if (!auth || !accountId || !replyText.trim()) return;
    if (!allMediaMode && selectedMediaIds.length === 0) {
      setStatusMsg("Select at least one Reel/Post or choose 'All Posts & Reels'.");
      return;
    }
    setSavingRule(true);
    setStatusMsg(null);
    const conditionsPayload = {
      keywords,
      ...(requireFollow ? { require_follow: true } : {}),
      ...(allMediaMode
        ? {}
        : selectedMediaIds.length === 1
          ? { media_id: selectedMediaIds[0] }
          : { media_ids: selectedMediaIds }),
    };
    const actionsPayload = {
      private_reply_dm: replyText,
      ...(linkUrl.trim() ? { link_url: linkUrl.trim(), button_title: buttonTitle.trim() || "Open Link" } : {}),
      ...(publicCommentReply.trim() ? { public_comment_reply: publicCommentReply.trim() } : {}),
    };
    try {
      if (editingRuleId) {
        await apiFetch(`/accounts/${accountId}/automation-rules/${editingRuleId}`, {
          ...auth,
          method: "PATCH",
          body: JSON.stringify({ name: ruleName || "Keyword Automation", conditions: conditionsPayload, actions: actionsPayload }),
        });
        setStatusMsg("Comment automation updated!");
      } else {
        await apiFetch(`/accounts/${accountId}/automation-rules`, {
          ...auth,
          method: "POST",
          body: JSON.stringify({
            name: ruleName || "Keyword Automation",
            trigger_type: "comment_received",
            conditions: conditionsPayload,
            actions: actionsPayload,
          }),
        });
        setStatusMsg("Comment automation saved & live!");
      }
      await refreshAll();
    } finally {
      setSavingRule(false);
    }
  }

  async function removeMediaAutomation(mediaId: string, rule: RuleRow) {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    const ids = rule.conditions?.media_ids;
    if (Array.isArray(ids) && ids.length > 1) {
      const remaining = ids.filter((id) => id !== mediaId);
      await apiFetch(`/accounts/${accountId}/automation-rules/${rule.id}`, {
        ...auth,
        method: "PATCH",
        body: JSON.stringify({
          conditions: {
            ...rule.conditions,
            ...(remaining.length === 1 ? { media_id: remaining[0], media_ids: undefined } : { media_ids: remaining }),
          },
        }),
      });
    } else {
      await apiFetch(`/accounts/${accountId}/automation-rules/${rule.id}`, { ...auth, method: "DELETE" });
      if (editingRuleId === rule.id) setEditingRuleId(null);
    }
    setStatusMsg("Automation removed.");
    await refreshAll();
  }

  async function deleteRule(ruleId: string) {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    await apiFetch(`/accounts/${accountId}/automation-rules/${ruleId}`, { ...auth, method: "DELETE" });
    if (editingRuleId === ruleId) setEditingRuleId(null);
    await refreshAll();
  }

  async function toggleRuleEnabled(rule: RuleRow) {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    await apiFetch(`/accounts/${accountId}/automation-rules/${rule.id}`, {
      ...auth,
      method: "PATCH",
      body: JSON.stringify({ is_enabled: !rule.is_enabled }),
    });
    await refreshAll();
  }

  async function updateAccountField(patch: Partial<Pick<IgAccount, "is_agent_enabled" | "automation_mode">>) {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    await apiFetch(`/instagram/accounts/${accountId}`, {
      ...auth,
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setStatusMsg("DM AI settings updated.");
    await refreshAll();
  }

  async function saveAgentConfig(e: React.FormEvent) {
    e.preventDefault();
    const auth = getStoredAuth();
    if (!auth || !agent) return;
    setSavingAgent(true);
    try {
      await apiFetch(`/accounts/${accountId}/agent`, {
        ...auth,
        method: "PUT",
        body: JSON.stringify({
          name: agent.name,
          system_instructions: agent.system_instructions,
          personality: agent.personality,
          llm_provider: agent.llm_provider,
          llm_model: agent.llm_model,
          temperature: agent.temperature,
        }),
      });
      setStatusMsg("AI Agent instructions saved!");
    } finally {
      setSavingAgent(false);
    }
  }

  async function runSandboxTest() {
    const auth = getStoredAuth();
    if (!auth || !accountId || !sandboxMsg.trim()) return;
    const res = await apiFetch<{ draft_response: string }>(`/accounts/${accountId}/agent/sandbox`, {
      ...auth,
      method: "POST",
      body: JSON.stringify({ message: sandboxMsg }),
    });
    setSandboxReply(res.draft_response);
  }

  async function addDmKeywordRule(e: React.FormEvent) {
    e.preventDefault();
    const auth = getStoredAuth();
    if (!auth || !accountId || !dmReplyText.trim()) return;
    const kws = dmKeywords.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
    await apiFetch(`/accounts/${accountId}/automation-rules`, {
      ...auth,
      method: "POST",
      body: JSON.stringify({
        name: `DM: ${kws.join(", ") || "All"}`,
        trigger_type: "dm_received",
        conditions: { keywords: kws },
        actions: {
          auto_reply_dm: dmReplyText,
          ...(dmLinkUrl.trim() ? { link_url: dmLinkUrl.trim(), button_title: dmButtonTitle.trim() || "Open Link" } : {}),
        },
      }),
    });
    setStatusMsg("DM keyword rule saved!");
    await refreshAll();
  }

  function buildSystemPrompt(roleId: string, toneId: string, handle: string) {
    const roleMap: Record<string, string> = {
      creator: `You are the AI assistant for creator @${handle}. Help followers with edits, presets, collaborations, and pricing.`,
      store: `You are the AI shopping assistant for @${handle}. Help customers with products, prices, stock, and order links.`,
      agency: `You are the client concierge for @${handle}. Answer service questions, qualify leads, and share booking links.`,
      support: `You are the customer support assistant for @${handle}. Answer FAQs clearly and escalate complex issues to a human.`,
    };
    const toneMap: Record<string, string> = {
      friendly: "Keep replies warm, friendly, and conversational with occasional emojis.",
      professional: "Keep replies polite, clear, and professional.",
      direct: "Keep replies short, crisp, and direct (1-3 sentences).",
    };
    return `${roleMap[roleId] || roleMap.creator} ${toneMap[toneId] || toneMap.friendly} Never invent prices, stock availability, or business policies.`;
  }

  function applyPersonaTone(nextRole: string, nextTone: string) {
    setRolePreset(nextRole);
    setTonePreset(nextTone);
    if (agent && account) {
      setAgent({
        ...agent,
        personality: nextTone,
        system_instructions: buildSystemPrompt(nextRole, nextTone, account.ig_username),
      });
    }
  }

  async function addKbDocument(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const auth = getStoredAuth();
    if (!auth || !accountId) {
      setStatusMsg("Please sign in first.");
      return;
    }
    const trimmed = kbInput.trim();
    if (!kbPdfFile && !trimmed) {
      setStatusMsg("Paste a link, drop a PDF, or write a note first.");
      return;
    }
    setSavingKb(true);
    setStatusMsg(null);
    try {
      if (kbPdfFile) {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
        const form = new FormData();
        form.append("title", kbTitle.trim() || kbPdfFile.name.replace(/\.pdf$/i, ""));
        form.append("file", kbPdfFile);
        const resp = await fetch(`${apiBase}/accounts/${accountId}/knowledge/upload-pdf`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "X-Workspace-Id": auth.workspaceId,
          },
          body: form,
        });
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          throw new Error(err.detail || `PDF upload failed (${resp.status})`);
        }
        setKbPdfFile(null);
        setStatusMsg("PDF uploaded & synced to AI!");
      } else if (/^https?:\/\/\S+$/i.test(trimmed)) {
        await apiFetch(`/accounts/${accountId}/knowledge/documents`, {
          ...auth,
          method: "POST",
          body: JSON.stringify({
            source_type: "website_url",
            title: kbTitle.trim() || trimmed.replace(/^https?:\/\//i, "").slice(0, 60),
            source_url: trimmed,
          }),
        });
        setKbInput("");
        setStatusMsg("Link queued for AI scanning!");
      } else {
        await apiFetch(`/accounts/${accountId}/knowledge/documents`, {
          ...auth,
          method: "POST",
          body: JSON.stringify({
            source_type: "manual_text",
            title: kbTitle.trim() || trimmed.slice(0, 48),
            raw_content: trimmed,
          }),
        });
        setKbInput("");
        setStatusMsg("Added to AI Knowledge!");
      }
      setKbTitle("");
      await refreshAll();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to save knowledge");
    } finally {
      setSavingKb(false);
    }
  }

  async function deleteKbDoc(docId: string) {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    await apiFetch(`/accounts/${accountId}/knowledge/documents/${docId}`, { ...auth, method: "DELETE" });
    await refreshAll();
  }

  async function refreshToken() {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    await apiFetch(`/instagram/accounts/${accountId}/refresh-token`, { ...auth, method: "POST" });
    setStatusMsg("Meta OAuth token refreshed.");
    await refreshAll();
  }

  async function disconnectAccount() {
    const auth = getStoredAuth();
    if (!auth || !accountId) return;
    await apiFetch(`/instagram/accounts/${accountId}`, { ...auth, method: "DELETE" });
    router.push("/accounts");
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/accounts"
            className="rounded-full border border-zinc-200 bg-white p-2 text-zinc-600 hover:text-zinc-950"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-950">
              {account ? `@${account.ig_username}` : "Instagram Profile Hub"}
            </h1>
            <p className="text-xs text-zinc-500">
              {account ? `${account.account_type} • ${account.connection_status}` : "Loading profile..."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {account && (
            <button
              type="button"
              onClick={() => updateAccountField({ is_agent_enabled: !account.is_agent_enabled })}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                account.is_agent_enabled ? "bg-[#c8ff00] text-zinc-950" : "bg-zinc-200 text-zinc-700"
              }`}
            >
              DM AI: {account.is_agent_enabled ? "ON" : "OFF"}
            </button>
          )}
          {tab === "comments" && (
            <>
              {editingRuleId && (
                <button
                  type="button"
                  onClick={() => deleteRule(editingRuleId)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Automation
                </button>
              )}
              <button
                type="button"
                disabled={savingRule}
                onClick={saveCommentAutomation}
                className="inline-flex items-center gap-2 rounded-full bg-[#c8ff00] px-5 py-2 text-xs font-bold text-zinc-950 shadow-xs hover:bg-[#b8f000] disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 fill-zinc-950" />
                {savingRule ? "Saving..." : editingRuleId ? "Update Automation" : "Start Automation"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4 Unified Account Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xs w-fit">
        {(
          [
            { id: "comments", label: "Comment Automation", icon: Sparkles },
            { id: "dm", label: "DM Automation & AI", icon: MessageSquare },
            { id: "knowledge", label: "Knowledge Base", icon: BookOpen },
            { id: "settings", label: "Settings", icon: Settings },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === t.id ? "bg-zinc-950 text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          {statusMsg}
        </div>
      )}

      {tab === "comments" && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Sticky Dotted Canvas + Interactive iPhone Preview (Post | Comments | DM) */}
          <div className="lg:col-span-6 lg:sticky lg:top-6 rounded-3xl border border-zinc-200 bg-dot-grid p-6 flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-zinc-900">Preview Automation</span>
              <span className="rounded-full bg-white border border-zinc-200 px-3 py-0.5 text-[11px] font-semibold text-zinc-600">
                {allMediaMode
                  ? "Any Post or Reel"
                  : selectedMediaIds.length === 1
                    ? "1 Reel Selected"
                    : `${selectedMediaIds.length} Selected`}
              </span>
            </div>

            {(() => {
              const previewMedia =
                (!allMediaMode && selectedMediaIds.length > 0
                  ? media.find((m) => m.id === selectedMediaIds[0])
                  : media[0]) || null;
              const previewThumb = previewMedia?.thumbnail_url || previewMedia?.media_url;

              return (
                <div className="w-full max-w-[275px] rounded-[36px] border-[6px] border-zinc-900 bg-zinc-950 p-3 text-white shadow-2xl">
                  <div className="mx-auto mb-2.5 h-1.5 w-14 rounded-full bg-zinc-800" />
                  <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2 px-1">
                    <span className="text-xs font-semibold">
                      {account ? `@${account.ig_username}` : "@account"}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-400">
                      {previewStep}
                    </span>
                  </div>

                  {previewStep === "post" && (
                    <div className="my-3 space-y-2">
                      <div className="h-56 overflow-hidden rounded-2xl bg-zinc-900">
                        {previewThumb ? (
                          <img
                            src={previewThumb}
                            alt="Selected Reel preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                            Select a Reel on the right
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-300 line-clamp-2 px-1">
                        {previewMedia?.caption || "Your selected Reel or Post"}
                      </p>
                    </div>
                  )}

                  {previewStep === "comments" && (
                    <div className="my-3 space-y-3 min-h-[248px] px-1">
                      <div className="rounded-xl bg-zinc-900 p-2.5 text-[11px] text-zinc-300">
                        <span className="font-bold text-white">@follower</span>{" "}
                        <span className="uppercase text-[#c8ff00] font-semibold">
                          {keywords[0] || "LINK"}
                        </span>{" "}
                        please!
                      </div>
                      {publicCommentReply.trim() && (
                        <div className="ml-5 rounded-xl bg-zinc-800 p-2.5 text-[11px] text-zinc-100">
                          <span className="font-bold text-white">
                            @{account?.ig_username || "you"}
                          </span>{" "}
                          {publicCommentReply}
                        </div>
                      )}
                    </div>
                  )}

                  {previewStep === "dm" && (
                    <div className="my-3 space-y-2.5 min-h-[248px] px-1">
                      <div className="flex justify-end">
                        <span className="rounded-2xl bg-indigo-600 px-3 py-1.5 text-xs font-medium uppercase">
                          {keywords[0] || "LINK"}
                        </span>
                      </div>
                      {requireFollow && (
                        <div className="rounded-2xl bg-zinc-800 px-3 py-2 text-[11px] text-zinc-100 space-y-1.5">
                          <div>Follow @{account?.ig_username || "you"} first, then tap below!</div>
                          <div className="rounded-lg bg-zinc-900 py-1 text-center font-bold text-white border border-zinc-700">
                            I&apos;m Following ✓
                          </div>
                        </div>
                      )}
                      <div className="rounded-2xl bg-zinc-800 px-3 py-2 text-xs text-zinc-100 space-y-2">
                        <div>{replyText || "Set up a message..."}</div>
                        {linkUrl.trim() && (
                          <div className="rounded-xl bg-zinc-900 py-1.5 text-center text-xs font-bold text-[#c8ff00] border border-zinc-700">
                            {buttonTitle || "Open Link"} →
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-[11px] text-zinc-500">
                    Message...
                  </div>
                </div>
              );
            })()}

            <div className="mt-4 inline-flex rounded-full border border-zinc-200 bg-white p-1 shadow-xs">
              {(["post", "comments", "dm"] as const).map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setPreviewStep(step)}
                  className={`rounded-full px-3.5 py-1 text-[11px] font-semibold capitalize transition ${
                    previewStep === step
                      ? "bg-zinc-950 text-white"
                      : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  {step}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Numbered Step Cards */}
          <div className="lg:col-span-6 space-y-4">
            {/* Step 1: Pick Reel or Post */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  1. When a user comments on ({media.length})
                </div>
                <div className="flex items-center gap-2">
                  {selectedMediaIds.length > 0 && !allMediaMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMediaIds([]);
                        setEditingRuleId(null);
                      }}
                      className="rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-semibold text-zinc-600 hover:bg-zinc-200"
                    >
                      Clear ({selectedMediaIds.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAllMediaMode(true);
                      setSelectedMediaIds([]);
                      setEditingRuleId(null);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      allMediaMode
                        ? "bg-[#c8ff00] text-zinc-950"
                        : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                    }`}
                  >
                    Any Post or Reel
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1 border-b border-zinc-200">
                {(["all", "reels", "posts"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setMediaFilter(f)}
                    className={`px-3 py-1.5 text-xs font-semibold capitalize border-b-2 transition ${
                      mediaFilter === f
                        ? "border-zinc-950 text-zinc-950"
                        : "border-transparent text-zinc-500"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {loadingMedia ? (
                <div className="py-10 text-center text-xs text-zinc-400">
                  Loading Instagram Reels & Posts...
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {media
                    .filter((m) =>
                      mediaFilter === "reels"
                        ? m.media_type === "VIDEO"
                        : mediaFilter === "posts"
                          ? m.media_type !== "VIDEO"
                          : true
                    )
                    .map((item) => {
                      const thumb = item.thumbnail_url || item.media_url;
                      const active = !allMediaMode && selectedMediaIds.includes(item.id);
                      const existingRule = findRuleForMedia(item.id);
                      return (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => toggleMediaSelection(item.id)}
                          onKeyDown={(e) => e.key === "Enter" && toggleMediaSelection(item.id)}
                          className={`group relative aspect-[9/14] cursor-pointer overflow-hidden rounded-xl bg-zinc-950 text-left transition-all ${
                            active
                              ? "ring-3 ring-[#c8ff00]"
                              : "border border-zinc-200 hover:border-zinc-400"
                          }`}
                        >
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={item.caption?.slice(0, 30) || "Post"}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-zinc-400">
                              {item.media_type}
                            </div>
                          )}
                          {existingRule && (
                            <>
                              <span
                                className={`absolute left-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                  existingRule.is_enabled
                                    ? "bg-[#c8ff00] text-zinc-950"
                                    : "bg-zinc-800/85 text-zinc-300"
                                }`}
                              >
                                {existingRule.is_enabled ? "Auto" : "Paused"}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void removeMediaAutomation(item.id, existingRule);
                                }}
                                className="absolute right-1.5 top-1.5 rounded-full bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white hover:bg-rose-600"
                              >
                                ×
                              </button>
                            </>
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2 pt-6 text-white">
                            <div className="text-[10px] font-medium line-clamp-1">
                              {item.caption || item.media_type}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Step 2: Trigger Keywords */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                2. And their comment has
              </div>
              <input
                type="text"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="Automation name"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium"
              />
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_KEYWORDS.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() =>
                      setKeywords((prev) => (prev.includes(kw) ? prev.filter((k) => k !== kw) : [...prev, kw]))
                    }
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      keywords.includes(kw) ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {kw}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customKw}
                  onChange={(e) => setCustomKw(e.target.value)}
                  placeholder="Add custom keyword..."
                  className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const t = customKw.trim().toLowerCase();
                    if (t && !keywords.includes(t)) setKeywords([...keywords, t]);
                    setCustomKw("");
                  }}
                  className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-semibold"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                3. They will get a DM with
              </div>
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={buttonTitle}
                  onChange={(e) => setButtonTitle(e.target.value)}
                  placeholder="Button Label (e.g. Open Link)"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                />
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://your-link.com"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                value={publicCommentReply}
                onChange={(e) => setPublicCommentReply(e.target.value)}
                placeholder="Public comment reply (e.g. Sent you a DM!)"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
              />
              <label className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-zinc-900">Require Follow Before Link</div>
                  <div className="text-[10px] text-zinc-500">Ask commenter to follow you &amp; tap &ldquo;I&apos;m Following ✓&rdquo; first</div>
                </div>
                <input
                  type="checkbox"
                  checked={requireFollow}
                  onChange={(e) => setRequireFollow(e.target.checked)}
                  className="h-4 w-4 accent-zinc-950"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs space-y-2">
              <div className="text-xs font-bold text-zinc-700">Comment Rules ({commentRules.length})</div>
              {commentRules.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs">
                  <button
                    type="button"
                    onClick={() => loadRuleIntoEditor(r)}
                    className="text-left flex-1 min-w-0 truncate font-medium"
                  >
                    {r.name} ({r.conditions?.keywords?.join(", ") || "any"})
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleRuleEnabled(r)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      r.is_enabled ? "bg-[#c8ff00] text-zinc-950" : "bg-zinc-200 text-zinc-600"
                    }`}
                  >
                    {r.is_enabled ? "ON" : "OFF"}
                  </button>
                  <button type="button" onClick={() => deleteRule(r.id)} className="text-zinc-400 hover:text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "dm" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* AI DM Auto-Reply Config */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-zinc-950" />
                  <div>
                    <h2 className="text-sm font-bold text-zinc-950">AI DM Auto-Reply</h2>
                    <p className="text-xs text-zinc-500">Automatically answer incoming Instagram DMs using your Knowledge Base.</p>
                  </div>
                </div>
                {account && (
                  <div className="flex items-center gap-2">
                    <select
                      value={account.automation_mode}
                      onChange={(e) =>
                        updateAccountField({ automation_mode: e.target.value as "auto" | "approval" | "manual" })
                      }
                      className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold uppercase"
                    >
                      <option value="auto">Auto Reply</option>
                      <option value="approval">Approval Drafts</option>
                      <option value="manual">Manual Only</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => updateAccountField({ is_agent_enabled: !account.is_agent_enabled })}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                        account.is_agent_enabled ? "bg-[#c8ff00] text-zinc-950" : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {account.is_agent_enabled ? "Agent ON" : "Agent OFF"}
                    </button>
                  </div>
                )}
              </div>

              {agent && (
                <form onSubmit={saveAgentConfig} className="space-y-4 border-t border-zinc-100 pt-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-700">Who is this AI for?</label>
                    <div className="grid grid-cols-2 gap-2">
                      {ROLE_PRESETS.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => applyPersonaTone(r.id, tonePreset)}
                          className={`rounded-xl border p-2.5 text-left transition ${
                            rolePreset === r.id
                              ? "border-zinc-950 bg-zinc-950 text-white"
                              : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-zinc-400"
                          }`}
                        >
                          <div className="text-xs font-bold">{r.label}</div>
                          <div className={`text-[10px] mt-0.5 ${rolePreset === r.id ? "text-zinc-300" : "text-zinc-500"}`}>
                            {r.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-700">Reply Tone</label>
                    <div className="flex flex-wrap gap-2">
                      {TONE_PRESETS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => applyPersonaTone(rolePreset, t.id)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            tonePreset === t.id
                              ? "bg-[#c8ff00] text-zinc-950"
                              : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowAdvancedAi((v) => !v)}
                      className="text-xs font-semibold text-zinc-500 hover:text-zinc-900"
                    >
                      {showAdvancedAi ? "Hide Advanced Settings ▴" : "Advanced Settings (Model & Custom Prompt) ▾"}
                    </button>
                    {showAdvancedAi && (
                      <div className="mt-3 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="text-xs font-medium text-zinc-600">Agent Name</label>
                            <input
                              type="text"
                              value={agent.name}
                              onChange={(e) => setAgent({ ...agent, name: e.target.value })}
                              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-zinc-600">AI Model</label>
                            <select
                              value={agent.llm_provider}
                              onChange={(e) =>
                                setAgent({
                                  ...agent,
                                  llm_provider: e.target.value as "gemini" | "groq",
                                  llm_model: e.target.value === "gemini" ? "gemini-3.5-flash-lite" : "llama-3.3-70b-versatile",
                                })
                              }
                              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                            >
                              <option value="gemini">Gemini (Fast & Smart)</option>
                              <option value="groq">Groq (Llama 3.3)</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={savingAgent}
                    className="rounded-full bg-zinc-950 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    {savingAgent ? "Saving..." : "Save AI Style"}
                  </button>
                </form>
              )}
            </div>

            {agent && (
              <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-zinc-950" />
                      <h3 className="text-sm font-bold text-zinc-950">AGENT.md Playbook</h3>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Your AI&apos;s identity, tone &amp; rules — auto-updated by Pilot Copilot or edited here.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTab("knowledge")}
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
                    >
                      View Knowledge Sources ({docs.length}) →
                    </button>
                  </div>
                </div>
                <textarea
                  rows={7}
                  value={agent.system_instructions}
                  onChange={(e) => setAgent({ ...agent, system_instructions: e.target.value })}
                  placeholder="Pilot Copilot will write your AGENT.md playbook here after interviewing you, or you can write custom rules directly..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs text-zinc-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={savingAgent}
                    onClick={async () => {
                      const auth = getStoredAuth();
                      if (!auth) return;
                      setSavingAgent(true);
                      setStatusMsg(null);
                      try {
                        const updated = await apiFetch<AgentConfig>(`/accounts/${accountId}/agent`, {
                          method: "PATCH",
                          ...auth,
                          body: JSON.stringify({ system_instructions: agent.system_instructions }),
                        });
                        setAgent(updated);
                        setStatusMsg("AGENT.md playbook saved.");
                      } catch (err) {
                        setStatusMsg(err instanceof Error ? err.message : "Failed to save AGENT.md.");
                      } finally {
                        setSavingAgent(false);
                      }
                    }}
                    className="rounded-full bg-zinc-950 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {savingAgent ? "Saving..." : "Save AGENT.md"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const auth = getStoredAuth();
                      if (!auth) return;
                      setSavingAgent(true);
                      setStatusMsg(null);
                      try {
                        const res = await apiFetch<{ playbook_md: string; message_count_analyzed: number }>(
                          `/accounts/${accountId}/copilot/learn-style`,
                          { method: "POST", ...auth }
                        );
                        setAgent({ ...agent, system_instructions: res.playbook_md });
                        setStatusMsg(`Learned style from ${res.message_count_analyzed} past replies and updated AGENT.md.`);
                      } catch (err) {
                        setStatusMsg(err instanceof Error ? err.message : "Could not learn style.");
                      } finally {
                        setSavingAgent(false);
                      }
                    }}
                    className="rounded-full bg-[#c8ff00] px-4 py-1.5 text-xs font-bold text-zinc-950 hover:brightness-95"
                  >
                    Learn Style from Replies
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
              <div className="text-xs font-bold text-zinc-800">Quick AI Sandbox Test</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sandboxMsg}
                  onChange={(e) => setSandboxMsg(e.target.value)}
                  className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={runSandboxTest}
                  className="rounded-full bg-[#c8ff00] px-4 py-2 text-xs font-bold text-zinc-950"
                >
                  Test Reply
                </button>
              </div>
              {sandboxReply && (
                <div className="rounded-xl bg-zinc-950 p-3 text-xs text-white">{sandboxReply}</div>
              )}
            </div>

            {/* Story Reply & Story Mention Automation */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-950">Story Reply &amp; Mention Automation</h3>
                <p className="text-xs text-zinc-500">
                  Auto-DM anyone who replies to your Story or @mentions you in theirs.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const auth = getStoredAuth();
                    if (!auth) return;
                    await apiFetch(`/accounts/${accountId}/automation-rules`, {
                      ...auth,
                      method: "POST",
                      body: JSON.stringify({
                        name: "Story Reply Auto-DM",
                        trigger_type: "story_reply",
                        conditions: { channel: "dm", keywords: dmKeywords.split(",").map((k) => k.trim()).filter(Boolean) },
                        actions: {
                          auto_reply_dm: dmReplyText || "Thanks for replying to my story! Here are the details:",
                          button_title: dmButtonTitle || undefined,
                          link_url: dmLinkUrl || undefined,
                        },
                        is_enabled: true,
                      }),
                    });
                    setStatusMsg("Story Reply automation rule added!");
                    await refreshAll();
                  }}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-950 hover:text-white transition"
                >
                  + Story Reply Rule
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const auth = getStoredAuth();
                    if (!auth) return;
                    await apiFetch(`/accounts/${accountId}/automation-rules`, {
                      ...auth,
                      method: "POST",
                      body: JSON.stringify({
                        name: "Story Mention Thank-You",
                        trigger_type: "story_mention",
                        conditions: { channel: "dm", keywords: [] },
                        actions: {
                          auto_reply_dm: "Thank you so much for the story mention! Really appreciate the support 🙌",
                        },
                        is_enabled: true,
                      }),
                    });
                    setStatusMsg("Story Mention thank-you rule added!");
                    await refreshAll();
                  }}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-950 hover:text-white transition"
                >
                  + Story Mention Rule
                </button>
              </div>
              {storyRules.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {storyRules.map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs">
                      <span className="font-medium truncate">{r.name}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleRuleEnabled(r)}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            r.is_enabled ? "bg-[#c8ff00] text-zinc-950" : "bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {r.is_enabled ? "ON" : "OFF"}
                        </button>
                        <button type="button" onClick={() => deleteRule(r.id)} className="text-zinc-400 hover:text-rose-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* DM Keyword Rules with 1-Click Presets & Clickable Buttons */}
          <div className="lg:col-span-5 space-y-4">
            <form onSubmit={addDmKeywordRule} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-950">DM Keyword Automation</h3>
                <p className="text-xs text-zinc-500">
                  Pick a preset or type words — when someone DMs them, we send a clickable button.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DM_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setDmKeywords(p.keywords);
                      setDmReplyText(p.reply);
                      setDmButtonTitle(p.btnTitle);
                    }}
                    className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-semibold text-zinc-700 hover:border-zinc-950 hover:bg-zinc-950 hover:text-white transition"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={dmKeywords}
                onChange={(e) => setDmKeywords(e.target.value)}
                placeholder="Keywords (comma separated, e.g. price, link)"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
              />
              <textarea
                rows={3}
                value={dmReplyText}
                onChange={(e) => setDmReplyText(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={dmButtonTitle}
                  onChange={(e) => setDmButtonTitle(e.target.value)}
                  placeholder="Button Label"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                />
                <input
                  type="url"
                  value={dmLinkUrl}
                  onChange={(e) => setDmLinkUrl(e.target.value)}
                  placeholder="https://your-link.com"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#c8ff00] py-2 text-xs font-bold text-zinc-950 hover:bg-[#b8f000]"
              >
                + Add DM Keyword Rule
              </button>
            </form>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs space-y-2">
              <div className="text-xs font-bold text-zinc-700">Active DM Rules ({dmRules.length})</div>
              {dmRules.length === 0 ? (
                <div className="text-xs text-zinc-400">No DM keyword rules yet.</div>
              ) : (
                dmRules.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{r.name}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{r.actions?.link_url || r.actions?.auto_reply_dm}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleRuleEnabled(r)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        r.is_enabled ? "bg-[#c8ff00] text-zinc-950" : "bg-zinc-200 text-zinc-600"
                      }`}
                    >
                      {r.is_enabled ? "ON" : "OFF"}
                    </button>
                    <button type="button" onClick={() => deleteRule(r.id)} className="text-zinc-400 hover:text-rose-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Story Reply & Story Mention Automation */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-950">Story Reply &amp; Mention Automation</h3>
                <p className="text-xs text-zinc-500">
                  Auto-DM anyone who replies to your Story or @mentions you in theirs.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const auth = getStoredAuth();
                    if (!auth) return;
                    await apiFetch(`/accounts/${accountId}/automation-rules`, {
                      ...auth,
                      method: "POST",
                      body: JSON.stringify({
                        name: "Story Reply Auto-DM",
                        trigger_type: "story_reply",
                        conditions: { channel: "dm", keywords: dmKeywords.split(",").map((k) => k.trim()).filter(Boolean) },
                        actions: {
                          auto_reply_dm: dmReplyText || "Thanks for replying to my story! Here are the details:",
                          button_title: dmButtonTitle || undefined,
                          link_url: dmLinkUrl || undefined,
                        },
                        is_enabled: true,
                      }),
                    });
                    setStatusMsg("Story Reply automation rule added!");
                    await refreshAll();
                  }}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-950 hover:text-white transition"
                >
                  + Story Reply Rule
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const auth = getStoredAuth();
                    if (!auth) return;
                    await apiFetch(`/accounts/${accountId}/automation-rules`, {
                      ...auth,
                      method: "POST",
                      body: JSON.stringify({
                        name: "Story Mention Thank-You",
                        trigger_type: "story_mention",
                        conditions: { channel: "dm", keywords: [] },
                        actions: {
                          auto_reply_dm: "Thank you so much for the story mention! Really appreciate the support 🙌",
                        },
                        is_enabled: true,
                      }),
                    });
                    setStatusMsg("Story Mention thank-you rule added!");
                    await refreshAll();
                  }}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-950 hover:text-white transition"
                >
                  + Story Mention Rule
                </button>
              </div>
              {storyRules.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {storyRules.map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs">
                      <span className="font-medium truncate">{r.name}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleRuleEnabled(r)}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            r.is_enabled ? "bg-[#c8ff00] text-zinc-950" : "bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {r.is_enabled ? "ON" : "OFF"}
                        </button>
                        <button type="button" onClick={() => deleteRule(r.id)} className="text-zinc-400 hover:text-rose-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "knowledge" && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-950">Teach AI about @{account?.ig_username}</h3>
              <p className="text-xs text-zinc-500">
                Paste a link, drop a PDF, or write any notes/FAQs — we auto-detect the source type.
              </p>
            </div>

            <input
              type="text"
              value={kbTitle}
              onChange={(e) => setKbTitle(e.target.value)}
              placeholder="Title (optional, e.g. Pricing / Collab Info)"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs"
            />

            <textarea
              rows={5}
              value={kbInput}
              onChange={(e) => setKbInput(e.target.value)}
              placeholder="Paste a website/Linktree URL (https://...) OR type your info, FAQs, rates, or instructions..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs leading-relaxed"
            />

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f && f.name.toLowerCase().endsWith(".pdf")) setKbPdfFile(f);
              }}
              className="flex items-center justify-between rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 px-4 py-3"
            >
              <label className="flex-1 cursor-pointer text-xs text-zinc-600">
                <span className="font-semibold text-zinc-900">
                  {kbPdfFile ? `📄 ${kbPdfFile.name}` : "Drop a PDF here or click to browse"}
                </span>
                <span className="ml-2 text-[11px] text-zinc-400">(max 10 MB)</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setKbPdfFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              {kbPdfFile && (
                <button
                  type="button"
                  onClick={() => setKbPdfFile(null)}
                  className="text-xs font-semibold text-zinc-500 hover:text-rose-600"
                >
                  Clear ×
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={savingKb}
              onClick={() => void addKbDocument()}
              className="w-full rounded-full bg-[#c8ff00] py-2.5 text-xs font-bold text-zinc-950 hover:bg-[#b8f000] disabled:opacity-50"
            >
              {savingKb ? "Adding..." : "+ Add to AI"}
            </button>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-zinc-950">Your AI Sources ({docs.length})</h3>
            {docs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 py-10 text-center text-xs text-zinc-400">
                No sources added yet. Drop a PDF, paste a URL, or write a note on the left.
              </div>
            ) : (
              docs.map((d) => {
                const badge =
                  d.source_type === "pdf" ? "PDF" : d.source_type === "website_url" ? "Link" : "Note";
                const ready = d.status === "indexed";
                const expanded = expandedDocId === d.id;
                return (
                  <div key={d.id} className="rounded-xl bg-zinc-50 border border-zinc-200/70 text-xs overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => setExpandedDocId(expanded ? null : d.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <span className="rounded-md bg-zinc-200/80 px-2 py-0.5 text-[10px] font-bold text-zinc-700 shrink-0">
                          {badge}
                        </span>
                        <span className="font-semibold text-zinc-900 truncate">{d.title}</span>
                      </button>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedDocId(expanded ? null : d.id)}
                          className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900"
                        >
                          {expanded ? "Hide ▴" : "View ▾"}
                        </button>
                        <span
                          className={`text-[11px] font-semibold ${
                            ready ? "text-emerald-600" : "text-amber-600"
                          }`}
                        >
                          {ready ? "Ready ✓" : "Syncing..."}
                        </span>
                        <button type="button" onClick={() => deleteKbDoc(d.id)} className="text-zinc-400 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {expanded && (
                      <div className="border-t border-zinc-200/80 bg-white px-3.5 py-3 space-y-2">
                        {d.source_url && (
                          <div className="text-[11px] text-zinc-500 truncate">
                            Source: <span className="font-mono text-zinc-700">{d.source_url}</span>
                          </div>
                        )}
                        <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-zinc-50 p-2.5 text-[11px] text-zinc-700 leading-relaxed">
                          {d.raw_content?.trim()
                            ? d.raw_content
                            : "No text extracted yet (still syncing, or this URL blocked automated scraping — try pasting text or uploading a PDF)."}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === "settings" && account && (
        <div className="max-w-xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4 text-xs">
          <h3 className="text-sm font-bold text-zinc-950">Profile Connection & Health</h3>
          <div className="space-y-2 border-y border-zinc-100 py-3">
            <div className="flex justify-between"><span className="text-zinc-500">Instagram User ID</span><span className="font-mono">{account.ig_user_id}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Webhook Subscribed</span><span className="font-semibold">{account.webhook_subscribed ? "Yes" : "No"}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Last Webhook</span><span>{account.last_webhook_at ? new Date(account.last_webhook_at).toLocaleString() : "None yet"}</span></div>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={refreshToken}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-4 py-2 font-semibold hover:bg-zinc-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Meta Token
            </button>
            <button
              type="button"
              onClick={disconnectAccount}
              className="rounded-full border border-rose-200 bg-rose-50 px-4 py-2 font-semibold text-rose-700 hover:bg-rose-100"
            >
              Disconnect Account
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
