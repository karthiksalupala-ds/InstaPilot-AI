"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bot, Check, CheckCheck, MessageCircle, Search, Send, Sparkles, UserPlus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getActiveAccountId, onActiveAccountChange } from "@/lib/active-account";
import { getStoredAuth } from "@/lib/auth";

interface IgAccount {
  id: string;
  ig_username: string;
}

interface ConvItem {
  id: string;
  instagram_account_id: string;
  ig_username: string;
  customer_username: string | null;
  customer_ig_id: string;
  channel: string;
  status: string;
  is_ai_paused: boolean;
  last_intent: string | null;
  unread_count: number;
  last_message_at: string;
  last_message_preview?: string | null;
  last_message_sender?: string | null;
}

interface MsgItem {
  id: string;
  sender_type: string;
  message_type: string;
  content: string;
  media_url?: string | null;
  delivery_status: string;
  created_at: string;
}

interface ConvDetail {
  id: string;
  instagram_account_id: string;
  ig_username: string;
  channel: string;
  status: string;
  is_ai_paused: boolean;
  ai_summary: string | null;
  last_intent: string | null;
  window_expires_at: string | null;
  customer: { id: string; ig_username: string | null; ig_scoped_user_id: string; tags: string[] };
  messages: MsgItem[];
}

function formatShortTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function displayCustomerName(username: string | null, igId: string): string {
  if (username) return `@${username}`;
  return `IG User · ${igId.slice(-4)}`;
}

function avatarInitial(username: string | null, igId: string): string {
  if (username && username.length > 0) return username[0].toUpperCase();
  return igId.slice(-1).toUpperCase() || "U";
}

export default function InboxPage() {
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [activeId, setActiveId] = useState("");
  const [scope, setScope] = useState<"active" | "all">("active");
  const [simAccountId, setSimAccountId] = useState("");
  const [simMsg, setSimMsg] = useState("");
  const [simLoading, setSimLoading] = useState(false);

  const [conversations, setConversations] = useState<ConvItem[]>([]);
  const [active, setActive] = useState<ConvDetail | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "unread" | "dm" | "comment_thread">("all");
  const [replyText, setReplyText] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [leadSavedMsg, setLeadSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const scopeMountedRef = useRef(false);

  useEffect(() => {
    activeIdRef.current = active?.id ?? null;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [active?.id, active?.messages.length]);

  async function loadThread(convId: string) {
    const auth = getStoredAuth();
    if (!auth) return;
    const detail = await apiFetch<ConvDetail>(`/inbox/conversations/${convId}`, auth);
    setActive(detail);
    setLeadSavedMsg(null);
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, unread_count: 0 } : c))
    );
  }

  async function loadList(accId = activeId, curScope = scope, selectFirst = false) {
    const auth = getStoredAuth();
    if (!auth) return;
    const qs = curScope === "active" && accId ? `?account_id=${accId}` : "";
    const data = await apiFetch<ConvItem[]>(`/inbox/conversations${qs}`, auth);
    setConversations(data);

    const requestedConvId =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("convId") : null;
    if (requestedConvId && !activeIdRef.current && data.some((c) => c.id === requestedConvId)) {
      await loadThread(requestedConvId);
    } else if (data.length > 0 && (selectFirst || !activeIdRef.current)) {
      await loadThread(data[0].id);
    } else if (data.length === 0) {
      setActive(null);
    }
  }

  useEffect(() => {
    const auth = getStoredAuth();
    const initialActive = getActiveAccountId();
    setActiveId(initialActive);
    if (auth) {
      apiFetch<IgAccount[]>("/instagram/accounts", auth)
        .then((accs) => {
          setAccounts(accs);
          const preferred = accs.find((a) => a.id === initialActive) || accs[0];
          if (preferred) setSimAccountId(preferred.id);
        })
        .catch(() => undefined);
    }
    void loadList(initialActive, scope, true).catch(() => undefined);
    const unsub = onActiveAccountChange((newId) => {
      setActiveId(newId);
      if (newId) setSimAccountId(newId);
      void loadList(newId, scope, true).catch(() => undefined);
    });
    if (!auth) return unsub;

    const controller = new AbortController();
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

    fetch(`${apiBase}/events/stream`, {
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        "X-Workspace-Id": auth.workspaceId,
      },
      signal: controller.signal,
    })
      .then(async (res) => {
        const reader = res.body?.getReader();
        if (!reader) return;
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          if (chunk.includes("message.received")) {
            void loadList(getActiveAccountId(), scope).catch(() => undefined);
            if (activeIdRef.current) void loadThread(activeIdRef.current).catch(() => undefined);
          }
        }
      })
      .catch(() => undefined);

    const pollTimer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadList(getActiveAccountId(), scope).catch(() => undefined);
        if (activeIdRef.current) void loadThread(activeIdRef.current).catch(() => undefined);
      }
    }, 6000);

    return () => {
      clearInterval(pollTimer);
      controller.abort();
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!scopeMountedRef.current) {
      scopeMountedRef.current = true;
      return;
    }
    void loadList(activeId, scope, true).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  async function simulateIncomingDM(e: React.FormEvent) {
    e.preventDefault();
    const auth = getStoredAuth();
    if (!auth || !simAccountId || !simMsg.trim()) return;
    setError(null);
    setSimLoading(true);
    try {
      const res = await apiFetch<{ conversation_id: string }>("/inbox/simulate", {
        ...auth,
        method: "POST",
        body: JSON.stringify({
          instagram_account_id: simAccountId,
          customer_username: "demo_customer",
          message: simMsg,
        }),
      });
      setSimMsg("");
      await loadList();
      await loadThread(res.conversation_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed");
    } finally {
      setSimLoading(false);
    }
  }

  async function sendManual(e?: React.FormEvent) {
    e?.preventDefault();
    const auth = getStoredAuth();
    if (!auth || !active || !replyText.trim() || sending) return;
    setError(null);
    setSending(true);
    try {
      await apiFetch(`/inbox/conversations/${active.id}/messages`, {
        ...auth,
        method: "POST",
        body: JSON.stringify({ text: replyText }),
      });
      setReplyText("");
      await Promise.all([loadThread(active.id), loadList()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  }

  async function handleAiDraft() {
    const auth = getStoredAuth();
    if (!auth || !active || draftLoading) return;
    setDraftLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ draft: string }>(`/inbox/conversations/${active.id}/ai-draft`, {
        ...auth,
        method: "POST",
      });
      setReplyText(res.draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate AI draft");
    } finally {
      setDraftLoading(false);
    }
  }

  async function handleSaveLead() {
    const auth = getStoredAuth();
    if (!auth || !active) return;
    setError(null);
    try {
      await apiFetch("/leads", {
        ...auth,
        method: "POST",
        body: JSON.stringify({
          instagram_account_id: active.instagram_account_id,
          customer_id: active.customer.id,
          conversation_id: active.id,
          status: "new",
          interest_category: active.last_intent || "dm_inquiry",
          notes: active.ai_summary || `Saved from ${active.channel}`,
        }),
      });
      setLeadSavedMsg("Saved to CRM!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save lead");
    }
  }

  async function approveDraft(messageId: string) {
    const auth = getStoredAuth();
    if (!auth || !active) return;
    await apiFetch(`/inbox/conversations/${active.id}/approve-draft`, {
      ...auth,
      method: "POST",
      body: JSON.stringify({ message_id: messageId }),
    });
    await loadThread(active.id);
  }

  async function togglePause() {
    const auth = getStoredAuth();
    if (!auth || !active) return;
    await apiFetch(`/inbox/conversations/${active.id}`, {
      ...auth,
      method: "PATCH",
      body: JSON.stringify({ is_ai_paused: !active.is_ai_paused }),
    });
    await loadThread(active.id);
  }

  const filteredConversations = conversations.filter((c) => {
    if (filterTab === "unread" && c.unread_count === 0) return false;
    if (filterTab === "dm" && c.channel !== "dm") return false;
    if (filterTab === "comment_thread" && c.channel !== "comment_thread") return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const name = (c.customer_username || c.customer_ig_id).toLowerCase();
      const preview = (c.last_message_preview || "").toLowerCase();
      if (!name.includes(q) && !preview.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 max-w-6xl pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Instagram Direct Inbox</h1>
          <p className="text-sm text-zinc-500">
            Live DMs, story replies &amp; comment threads with AI auto-reply, 1-click AI drafts, and CRM sync.
          </p>
        </div>
        <div className="inline-flex rounded-full border border-zinc-200 bg-white p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setScope("active")}
            className={`rounded-full px-3.5 py-1 transition ${
              scope === "active" ? "bg-zinc-950 text-white" : "text-zinc-600"
            }`}
          >
            Active Profile
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`rounded-full px-3.5 py-1 transition ${
              scope === "all" ? "bg-zinc-950 text-white" : "text-zinc-600"
            }`}
          >
            All Profiles
          </button>
        </div>
      </div>

      <form
        onSubmit={simulateIncomingDM}
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-200 bg-white p-3 shadow-xs"
      >
        <select
          value={simAccountId}
          onChange={(e) => setSimAccountId(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800"
        >
          {accounts.length === 0 ? (
            <option value="">No IG account</option>
          ) : (
            accounts.map((a) => (
              <option key={a.id} value={a.id}>
                @{a.ig_username}
              </option>
            ))
          )}
        </select>
        <input
          type="text"
          value={simMsg}
          onChange={(e) => setSimMsg(e.target.value)}
          placeholder="Test live agent: type a customer DM (e.g. 'Hi, price please?')..."
          className="flex-1 min-w-52 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-950"
        />
        <button
          type="submit"
          disabled={simLoading || !simAccountId}
          className="rounded-full bg-zinc-950 px-5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 disabled:opacity-50"
        >
          {simLoading ? "Agent running..." : "Simulate Customer DM"}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12 items-stretch">
        {/* Left: Instagram Chat List */}
        <div className="lg:col-span-4 rounded-2xl border border-zinc-200 bg-white shadow-xs flex flex-col overflow-hidden h-[560px]">
          <div className="p-3 border-b border-zinc-100 space-y-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search @username or message..."
                className="w-full rounded-xl bg-zinc-100 pl-8 pr-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950"
              />
            </div>
            <div className="flex gap-1.5 text-[11px] font-semibold">
              {(
                [
                  ["all", "All"],
                  ["unread", "Unread"],
                  ["dm", "DMs"],
                  ["comment_thread", "Comments"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterTab(key)}
                  className={`rounded-full px-2.5 py-1 transition ${
                    filterTab === key
                      ? "bg-zinc-950 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400">
                No conversations match. Try &ldquo;Simulate Customer DM&rdquo; above!
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isSelected = active?.id === c.id;
                const isUnread = c.unread_count > 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => loadThread(c.id)}
                    className={`w-full text-left px-3.5 py-3 flex items-center gap-3 transition ${
                      isSelected ? "bg-zinc-100/90" : "bg-white hover:bg-zinc-50"
                    }`}
                  >
                    <div className="h-11 w-11 shrink-0 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 p-[2px]">
                      <div className="h-full w-full rounded-full bg-white flex items-center justify-center text-xs font-bold text-zinc-900">
                        {avatarInitial(c.customer_username, c.customer_ig_id)}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`truncate text-xs ${isUnread ? "font-bold text-zinc-950" : "font-semibold text-zinc-900"}`}>
                          {displayCustomerName(c.customer_username, c.customer_ig_id)}
                        </span>
                        <span className="text-[10px] text-zinc-400 shrink-0">
                          {formatShortTime(c.last_message_at)}
                        </span>
                      </div>
                      <div className={`truncate text-[11px] mt-0.5 ${isUnread ? "font-semibold text-zinc-900" : "text-zinc-500"}`}>
                        {c.last_message_sender && c.last_message_sender !== "customer" ? "You: " : ""}
                        {(c.last_message_preview || "")
                          .replace(/\*\*/g, "")
                          .replace(/^\[\]$/, "AI reply") ||
                          `${c.channel === "dm" ? "Direct Message" : "Comment Thread"}`}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 text-[10px] text-zinc-400">
                        <span>@{c.ig_username}</span>
                        <span>•</span>
                        <span className="uppercase">{c.channel === "dm" ? "DM" : "Comment"}</span>
                      </div>
                    </div>
                    {isUnread && (
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0095F6]" title={`${c.unread_count} unread`} />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center: Instagram Direct Chat Thread */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white shadow-xs flex flex-col overflow-hidden h-[560px]">
          {!active ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-400 gap-2">
              <MessageCircle className="h-8 w-8 text-zinc-300" />
              <div className="text-sm font-semibold text-zinc-700">Your Instagram Messages</div>
              <div className="text-xs">Select a chat on the left to read and reply.</div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 p-[2px]">
                    <div className="h-full w-full rounded-full bg-white flex items-center justify-center text-xs font-bold text-zinc-900">
                      {avatarInitial(active.customer.ig_username, active.customer.ig_scoped_user_id)}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-950 truncate">
                      {displayCustomerName(active.customer.ig_username, active.customer.ig_scoped_user_id)}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      @{active.ig_username} • {active.channel === "dm" ? "Instagram DM" : "Comment Thread"}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={togglePause}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    active.is_ai_paused
                      ? "bg-zinc-950 text-white"
                      : "border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  {active.is_ai_paused ? "Resume AI" : "Pause AI"}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-zinc-50/40">
                {active.messages
                  .filter((m) => m.content.trim() !== "[]" && m.content.trim() !== "")
                  .map((m) => {
                  const isCustomer = m.sender_type === "customer";
                  const isAi = m.sender_type === "ai_agent";
                  const isPending = m.delivery_status === "pending_approval";
                  return (
                    <div key={m.id} className={`flex flex-col ${isCustomer ? "items-start" : "items-end"}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-2xs ${
                          isPending
                            ? "border border-zinc-300 bg-zinc-100 text-zinc-950"
                            : isCustomer
                              ? "bg-[#efefef] text-zinc-900 rounded-bl-sm"
                              : isAi
                                ? "bg-gradient-to-tr from-rose-500 via-pink-500 to-orange-500 text-white rounded-br-sm"
                                : "bg-zinc-950 text-white rounded-br-sm"
                        }`}
                      >
                        {m.media_url && (
                          <a
                            href={m.media_url}
                            target="_blank"
                            rel="noreferrer"
                            className="block mb-1.5 text-[11px] underline opacity-80"
                          >
                            View Instagram attachment ↗
                          </a>
                        )}
                        <div className="whitespace-pre-wrap">{m.content}</div>
                        {isPending && (
                          <button
                            type="button"
                            onClick={() => approveDraft(m.id)}
                            className="mt-2 rounded-full bg-zinc-950 px-3.5 py-1 text-xs font-bold text-white hover:bg-zinc-800"
                          >
                            Approve &amp; Send
                          </button>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[10px] text-zinc-400 px-1">
                        {isAi && <Bot className="h-2.5 w-2.5 text-purple-500" />}
                        <span>
                          {isCustomer ? "Customer" : isAi ? "AI Agent" : "You"} · {formatShortTime(m.created_at)}
                        </span>
                        {!isCustomer && (
                          m.delivery_status === "sent" ? (
                            <CheckCheck className="h-3 w-3 text-[#0095F6]" />
                          ) : (
                            <Check className="h-3 w-3 text-zinc-400" />
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={sendManual} className="flex items-center gap-2 border-t border-zinc-100 p-3 bg-white">
                <button
                  type="button"
                  onClick={handleAiDraft}
                  disabled={draftLoading}
                  title="Generate AI reply draft"
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-50 shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5 text-purple-600" />
                  {draftLoading ? "Drafting..." : "AI Draft"}
                </button>
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Message..."
                  className="flex-1 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            </>
          )}
        </div>

        {/* Right: Customer & AI Summary + CRM */}
        <div className="lg:col-span-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs flex flex-col justify-between space-y-4 h-[560px]">
          <div className="space-y-3 overflow-y-auto">
            <h2 className="text-sm font-bold text-zinc-950">Customer &amp; AI Summary</h2>
            {active ? (
              <>
                <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-3 space-y-1 text-xs">
                  <div className="font-bold text-zinc-950">
                    {displayCustomerName(active.customer.ig_username, active.customer.ig_scoped_user_id)}
                  </div>
                  <div className="text-[11px] text-zinc-500">ID: {active.customer.ig_scoped_user_id}</div>
                  {active.window_expires_at && (
                    <div className="text-[11px] text-emerald-700 font-medium">
                      24h window active until {new Date(active.window_expires_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  )}
                </div>
                <div className="text-xs text-zinc-500">
                  Detected Intent:{" "}
                  <span className="inline-block rounded-full bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-900">
                    {(active.last_intent ?? "general")
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (ch) => ch.toUpperCase())}
                  </span>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase text-zinc-400 mb-1">AI Summary</div>
                  <p className="text-xs text-zinc-600 whitespace-pre-wrap leading-relaxed">
                    {active.ai_summary
                      ? active.ai_summary.replace(/\*\*/g, "").replace(/\[[^\]]+\]\s*/g, "").trim()
                      : "AI will summarize this thread automatically after replying."}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-xs text-zinc-400">Select a conversation to inspect customer context.</p>
            )}
          </div>

          {active && (
            <div className="border-t border-zinc-100 pt-3 space-y-2">
              {leadSavedMsg && (
                <div className="text-[11px] font-semibold text-emerald-700">{leadSavedMsg}</div>
              )}
              <button
                type="button"
                onClick={handleSaveLead}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 text-xs font-bold text-white hover:brightness-95"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Save Contact to CRM
              </button>
              <Link
                href="/leads"
                className="block w-full text-center rounded-full border border-zinc-200 px-4 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Open Contacts &amp; CRM →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
