"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getActiveAccountId, onActiveAccountChange } from "@/lib/active-account";
import { getStoredAuth } from "@/lib/auth";

interface OverviewKPIs {
  total_messages: number;
  ai_sent_count: number;
  pending_approvals: number;
  escalated_count: number;
  avg_latency_ms: number;
  total_leads: number;
  converted_leads: number;
  total_tokens: number;
}

interface IntentRadarData {
  intents: Array<{ intent: string; count: number }>;
  top_questions: string[];
  reel_ideas: string[];
  sample_count: number;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<OverviewKPIs | null>(null);
  const [radar, setRadar] = useState<IntentRadarData | null>(null);
  const [scope, setScope] = useState<"active" | "all">("active");
  const [activeId, setActiveId] = useState("");
  const [loadingRadar, setLoadingRadar] = useState(false);

  async function loadAnalytics(accId: string, curScope: "active" | "all") {
    const auth = getStoredAuth();
    if (!auth) return;
    const qs = curScope === "active" && accId ? `?account_id=${accId}` : "";
    apiFetch<OverviewKPIs>(`/analytics/overview${qs}`, auth).then(setData).catch(() => undefined);
    setLoadingRadar(true);
    apiFetch<IntentRadarData>(`/analytics/intent-radar${qs}`, auth)
      .then(setRadar)
      .catch(() => undefined)
      .finally(() => setLoadingRadar(false));
  }

  useEffect(() => {
    const id = getActiveAccountId();
    setActiveId(id);
    void loadAnalytics(id, scope);
    return onActiveAccountChange((newId) => {
      setActiveId(newId);
      void loadAnalytics(newId, scope);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadAnalytics(activeId, scope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const metrics = [
    { label: "Total Messages (30d)", value: String(data?.total_messages ?? 0) },
    { label: "AI Replies Sent", value: String(data?.ai_sent_count ?? 0) },
    { label: "Avg Response Latency", value: `${data?.avg_latency_ms ?? 0}ms` },
    { label: "Total Tokens Used", value: String(data?.total_tokens ?? 0) },
  ];

  const maxIntent = Math.max(1, ...(radar?.intents.map((i) => i.count) || [1]));

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Analytics &amp; AI Radar</h1>
          <p className="text-sm text-zinc-500">
            Real follower intent insights, top DM questions, and AI-suggested Reel topics.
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-2xl border border-zinc-200 bg-white p-5">
            <div className="text-xs font-medium uppercase text-zinc-500">{m.label}</div>
            <div className="mt-2 text-3xl font-bold text-zinc-950">{m.value}</div>
          </div>
        ))}
      </div>

      {/* AI Audience & Intent Radar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-950">Follower Intent Breakdown</h2>
            <span className="text-[11px] text-zinc-400">
              {radar?.sample_count ?? 0} recent DMs analyzed
            </span>
          </div>
          {!radar || radar.intents.length === 0 ? (
            <div className="text-xs text-zinc-400 py-6">No AI intent logs yet for this selection.</div>
          ) : (
            <div className="space-y-3">
              {radar.intents.map((item) => (
                <div key={item.intent} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-zinc-800">{item.intent}</span>
                    <span className="font-bold text-zinc-950">{item.count}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#c8ff00]"
                      style={{ width: `${Math.round((item.count / maxIntent) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white p-5 space-y-5">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#c8ff00] p-1.5 text-zinc-950">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-zinc-950">AI Audience &amp; Content Radar</h2>
              <p className="text-xs text-zinc-500">
                What followers are actually asking—and what Reel to post next.
              </p>
            </div>
          </div>

          {loadingRadar ? (
            <div className="text-xs text-zinc-400 py-6">Analyzing recent DMs &amp; comments...</div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-zinc-50 p-4 space-y-2 border border-zinc-100">
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Top Follower Questions
                </div>
                {radar?.top_questions.length ? (
                  <ul className="space-y-1.5 text-xs text-zinc-800 list-disc pl-4">
                    {radar.top_questions.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-xs text-zinc-400">No questions yet.</div>
                )}
              </div>

              <div className="rounded-xl bg-zinc-950 p-4 space-y-2 text-white">
                <div className="text-xs font-bold uppercase tracking-wider text-[#c8ff00]">
                  Suggested Next Reels
                </div>
                {radar?.reel_ideas.length ? (
                  <ul className="space-y-2 text-xs text-zinc-200 list-disc pl-4">
                    {radar.reel_ideas.map((idea, idx) => (
                      <li key={idx}>{idea}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-xs text-zinc-400">Send/receive DMs to unlock Reel ideas.</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
