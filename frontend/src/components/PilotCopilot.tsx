"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Send, Wand2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getStoredAuth } from "@/lib/auth";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  actions?: string[];
}

export function PilotCopilot({
  accountId,
  igUsername,
}: {
  accountId: string;
  igUsername?: string;
}) {
  const [open, setOpen] = useState(false);
  const [chips, setChips] = useState<string[]>([
    "Interview me to build my AGENT.md & Knowledge Base",
    "What are followers asking most?",
    "Learn my reply style from past chats",
  ]);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: "assistant",
      content:
        "Hey! I'm Pilot Copilot. Tell me what you do or ask me anything about your Reels, DMs & insights—I'll build your AGENT.md playbook and Knowledge Base automatically.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [learning, setLearning] = useState(false);

  useEffect(() => {
    const auth = getStoredAuth();
    if (!auth || !accountId || !open) return;
    apiFetch<{ chips: string[] }>(`/accounts/${accountId}/copilot/suggestions`, auth)
      .then((res) => {
        if (res.chips?.length) setChips(res.chips);
      })
      .catch(() => undefined);
  }, [accountId, open]);

  async function sendPrompt(textToSend?: string) {
    const text = (textToSend ?? input).trim();
    const auth = getStoredAuth();
    if (!text || !auth || !accountId || loading) return;

    const nextMessages: ChatTurn[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    if (!textToSend) setInput("");
    setLoading(true);
    try {
      const res = await apiFetch<{
        reply: string;
        actions_taken: string[];
        suggested_chips: string[];
      }>(`/accounts/${accountId}/copilot/chat`, {
        ...auth,
        method: "POST",
        body: JSON.stringify({
          message: text,
          history: nextMessages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      setMessages([
        ...nextMessages,
        { role: "assistant", content: res.reply, actions: res.actions_taken },
      ]);
      if (res.suggested_chips?.length) setChips(res.suggested_chips);
      if (res.actions_taken?.length && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("instapilot:copilot-updated"));
      }
    } catch (err) {
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "Could not reach Pilot Copilot.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleLearnStyle() {
    const auth = getStoredAuth();
    if (!auth || !accountId || learning) return;
    setLearning(true);
    try {
      const res = await apiFetch<{ playbook_md: string; message_count_analyzed: number }>(
        `/accounts/${accountId}/copilot/learn-style`,
        { ...auth, method: "POST" }
      );
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Done! I analyzed ${res.message_count_analyzed} past replies and updated your AGENT.md playbook:\n\n${res.playbook_md}`,
          actions: ["Updated AGENT.md Playbook"],
        },
      ]);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("instapilot:copilot-updated"));
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "Failed to learn style.",
        },
      ]);
    } finally {
      setLearning(false);
    }
  }

  if (!accountId) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-zinc-950 pl-1.5 pr-4 py-1.5 text-xs font-bold text-white shadow-xl border border-zinc-800 transition hover:scale-105"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/copilot-icon.jpg"
            alt="Pilot Copilot"
            className="h-7 w-7 rounded-full object-cover ring-1 ring-[#c8ff00]/40"
          />
          Pilot Copilot
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 flex h-[540px] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-950 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/copilot-icon.jpg"
                alt="Pilot Copilot"
                className="h-7 w-7 rounded-full object-cover ring-1 ring-[#c8ff00]/40"
              />
              <div>
                <div className="text-xs font-bold">Pilot Copilot</div>
                <div className="text-[10px] text-zinc-400">
                  {igUsername ? `@${igUsername}` : "Active Profile"} • Playbook &amp; Insights
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={learning}
                onClick={() => void handleLearnStyle()}
                title="Analyze your past replies to auto-write AGENT.md"
                className="inline-flex items-center gap-1 rounded-full bg-[#c8ff00] px-2.5 py-1 text-[10px] font-bold text-zinc-950 hover:bg-[#b8f000] disabled:opacity-50"
              >
                <Wand2 className="h-3 w-3" />
                {learning ? "Learning..." : "Learn Style"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#f9fafb]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs whitespace-pre-wrap leading-relaxed ${
                    m.role === "user"
                      ? "bg-zinc-950 text-white"
                      : "bg-white border border-zinc-200 text-zinc-800"
                  }`}
                >
                  {m.content}
                </div>
                {m.actions && m.actions.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {m.actions.map((act) => {
                      const targetTab = act.toLowerCase().includes("knowledge") ? "knowledge" : "dm";
                      return (
                        <Link
                          key={act}
                          href={`/accounts/${accountId}?tab=${targetTab}`}
                          onClick={() => {
                            if (typeof window !== "undefined") {
                              window.dispatchEvent(new CustomEvent("instapilot:switch-tab", { detail: targetTab }));
                            }
                          }}
                          className="rounded-full bg-[#c8ff00] px-2.5 py-0.5 text-[10px] font-bold text-zinc-950 hover:brightness-95 transition"
                          title={`Open ${targetTab === "knowledge" ? "Knowledge Base" : "AGENT.md Playbook"}`}
                        >
                          ✓ {act} →
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            {(loading || learning) && (
              <div className="inline-flex items-center gap-2.5 rounded-full border border-zinc-200 bg-white px-3.5 py-2 shadow-xs">
                <svg className="h-4 w-4 ai-starburst shrink-0" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 0C12 6.627 17.373 12 24 12C17.373 12 12 17.373 12 24C12 17.373 6.627 12 0 12C6.627 12 12 6.627 12 0Z"
                    fill="#09090b"
                  />
                </svg>
                <span className="ai-shimmer-text text-xs font-semibold">
                  {learning ? "Learning your reply style..." : "Thinking..."}
                </span>
              </div>
            )}
          </div>

          {chips.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-zinc-100 bg-white px-3 py-2">
              {chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendPrompt(chip)}
                  className="shrink-0 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[10px] font-semibold text-zinc-700 hover:border-zinc-950 hover:bg-zinc-950 hover:text-white transition"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt();
            }}
            className="flex items-center gap-2 border-t border-zinc-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about insights or teach your AI..."
              className="flex-1 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-full bg-[#c8ff00] p-2 text-zinc-950 hover:bg-[#b8f000] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
