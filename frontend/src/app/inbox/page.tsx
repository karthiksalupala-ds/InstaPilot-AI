"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { getActiveAccountId, onActiveAccountChange } from "@/lib/active-account";
import { getStoredAuth } from "@/lib/auth";

interface IgAccount {
  id: string;
  ig_username: string;
}

interface ConvItem {
  id: string;
  ig_username: string;
  customer_username: string | null;
  customer_ig_id: string;
  channel: string;
  status: string;
  is_ai_paused: boolean;
  last_intent: string | null;
  unread_count: number;
}

interface MsgItem {
  id: string;
  sender_type: string;
  content: string;
  delivery_status: string;
}

interface ConvDetail {
  id: string;
  ig_username: string;
  is_ai_paused: boolean;
  ai_summary: string | null;
  last_intent: string | null;
  customer: { ig_username: string | null; ig_scoped_user_id: string };
  messages: MsgItem[];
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
  const [replyText, setReplyText] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function loadThread(convId: string) {
    const auth = getStoredAuth();
    if (!auth) return;
    const detail = await apiFetch<ConvDetail>(`/inbox/conversations/${convId}`, auth);
    setActive(detail);
  }

  async function loadList(accId = activeId, curScope = scope, selectFirst = false) {
    const auth = getStoredAuth();
    if (!auth) return;
    const qs = curScope === "active" && accId ? `?account_id=${accId}` : "";
    const data = await apiFetch<ConvItem[]>(`/inbox/conversations${qs}`, auth);
    setConversations(data);
    if (data.length > 0 && (selectFirst || !active)) {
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
          }
        }
      })
      .catch(() => undefined);

    return () => {
      controller.abort();
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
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

  async function sendManual() {
    const auth = getStoredAuth();
    if (!auth || !active || !replyText.trim()) return;
    setError(null);
    try {
      await apiFetch(`/inbox/conversations/${active.id}/messages`, {
        ...auth,
        method: "POST",
        body: JSON.stringify({ text: replyText }),
      });
      setReplyText("");
      await loadThread(active.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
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

  return (
    <div className="space-y-4 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Unified Inbox</h1>
          <p className="text-sm text-zinc-500">
            Centralized DMs &amp; comment threads with AI summaries, approvals, and human handoff.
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
          className="rounded-full bg-[#c8ff00] px-5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-[#b8f000] disabled:opacity-50"
        >
          {simLoading ? "Agent running..." : "Simulate Customer DM"}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4 rounded-2xl border border-zinc-200 bg-white p-3 shadow-xs space-y-2">
          {conversations.length === 0 ? (
            <div className="p-3 text-xs text-zinc-500">
              No conversations yet. Try &ldquo;Simulate Customer DM&rdquo; above!
            </div>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => loadThread(c.id)}
                className={`w-full text-left rounded-xl border p-3 transition ${
                  active?.id === c.id
                    ? "border-zinc-950 bg-zinc-50"
                    : "border-zinc-200/80 bg-white hover:bg-zinc-50"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-950">
                    {c.customer_username ? `@${c.customer_username}` : c.customer_ig_id}
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
                    {c.status}
                  </span>
                </div>
                <div className="text-[11px] font-medium text-zinc-500 mt-0.5">
                  @{c.ig_username} • {c.channel}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs flex flex-col justify-between space-y-4">
          {!active ? (
            <div className="text-sm text-zinc-500">Select a conversation to view messages.</div>
          ) : (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                  <div>
                    <div className="text-sm font-bold text-zinc-950">
                      {active.customer.ig_username ? `@${active.customer.ig_username}` : active.customer.ig_scoped_user_id}
                    </div>
                    <div className="text-xs text-zinc-500">@{active.ig_username}</div>
                  </div>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                  >
                    {active.is_ai_paused ? "Resume AI" : "Pause AI"}
                  </button>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {active.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-2xl p-3 text-sm ${
                        m.delivery_status === "pending_approval"
                          ? "border border-lime-400 bg-[#c8ff00]/15"
                          : m.sender_type === "customer"
                            ? "bg-zinc-100 text-zinc-900"
                            : "bg-zinc-950 text-white"
                      }`}
                    >
                      <div className="text-[10px] opacity-60 mb-1 uppercase font-semibold">
                        {m.sender_type} • {m.delivery_status}
                      </div>
                      <div>{m.content}</div>
                      {m.delivery_status === "pending_approval" && (
                        <button
                          type="button"
                          onClick={() => approveDraft(m.id)}
                          className="mt-2 rounded-full bg-[#c8ff00] px-3.5 py-1 text-xs font-bold text-zinc-950 hover:bg-[#b8f000]"
                        >
                          Approve & Send
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 border-t border-zinc-100 pt-3">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a manual reply..."
                  className="flex-1 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={sendManual}
                  className="rounded-full bg-zinc-950 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  Send
                </button>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-zinc-950">Customer & AI Summary</h2>
          <div className="text-xs text-zinc-500">
            Intent: <span className="font-semibold text-zinc-900">{active?.last_intent ?? "—"}</span>
          </div>
          <p className="text-xs text-zinc-600 whitespace-pre-wrap leading-relaxed">
            {active?.ai_summary ?? "No AI summary yet."}
          </p>
        </div>
      </div>
    </div>
  );
}
