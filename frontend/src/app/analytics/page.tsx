"use client";

import { useEffect, useState } from "react";
import { Heart, MessageCircle, Sparkles, TrendingUp, Users } from "lucide-react";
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

interface ReelIdea {
  title: string;
  hook: string;
  description: string;
  automation_keyword: string;
}

interface IntentRadarData {
  intents: Array<{ intent: string; count: number }>;
  top_questions: string[];
  reel_ideas: Array<ReelIdea | string>;
  sample_count: number;
}

interface InsightsDashboardData {
  profile: {
    ig_username: string;
    followers_count: number;
    follows_count: number;
    media_count: number;
  } | null;
  daily_series: Array<{ date: string; customer: number; ai: number }>;
  hourly_activity: Array<{ label: string; count: number }>;
  peak_hour_label: string;
  channel_split: Array<{ label: string; value: number }>;
  reply_split: Array<{ label: string; value: number }>;
  top_reels: Array<{
    id: string;
    caption: string;
    media_type: string;
    thumbnail_url?: string | null;
    like_count: number;
    comments_count: number;
  }>;
  reel_analysis: string;
  follower_growth?: Array<{ date: string; followers: number; delta: number }>;
}

const PIE_COLORS = ["#e11d48", "#18181b", "#f97316", "#10b981", "#f59e0b"];

function DonutChart({
  title,
  items,
}: {
  title: string;
  items: Array<{ label: string; value: number }>;
}) {
  const total = items.reduce((sum, i) => sum + i.value, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
      <div className="text-sm font-bold text-zinc-950">{title}</div>
      {total === 0 ? (
        <div className="py-8 text-center text-xs text-zinc-400">No data yet</div>
      ) : (
        <div className="flex items-center gap-5">
          <svg width="104" height="104" viewBox="0 0 104 104" className="shrink-0 -rotate-90">
            <circle cx="52" cy="52" r={radius} fill="none" stroke="#f4f4f5" strokeWidth="14" />
            {items.map((item, idx) => {
              const frac = item.value / total;
              const dash = frac * circumference;
              const curOffset = offset;
              offset += dash;
              return (
                <circle
                  key={item.label}
                  cx="52"
                  cy="52"
                  r={radius}
                  fill="none"
                  stroke={PIE_COLORS[idx % PIE_COLORS.length]}
                  strokeWidth="14"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-curOffset}
                />
              );
            })}
          </svg>
          <div className="flex-1 space-y-1.5 text-xs">
            {items.map((item, idx) => {
              const pct = Math.round((item.value / total) * 100);
              return (
                <div key={item.label} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0 border border-zinc-300"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span className="truncate text-zinc-700">{item.label}</span>
                  </div>
                  <span className="font-bold text-zinc-950 shrink-0">
                    {pct}% ({item.value})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<OverviewKPIs | null>(null);
  const [radar, setRadar] = useState<IntentRadarData | null>(null);
  const [insights, setInsights] = useState<InsightsDashboardData | null>(null);
  const [scope, setScope] = useState<"active" | "all">("active");
  const [activeId, setActiveId] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadAnalytics(accId: string, curScope: "active" | "all") {
    const auth = getStoredAuth();
    if (!auth) return;
    const qs = curScope === "active" && accId ? `?account_id=${accId}` : "";
    setLoading(true);
    Promise.all([
      apiFetch<OverviewKPIs>(`/analytics/overview${qs}`, auth).then(setData).catch(() => undefined),
      apiFetch<IntentRadarData>(`/analytics/intent-radar${qs}`, auth).then(setRadar).catch(() => undefined),
      apiFetch<InsightsDashboardData>(`/analytics/insights-dashboard${qs}`, auth)
        .then(setInsights)
        .catch(() => undefined),
    ]).finally(() => setLoading(false));
  }

  useEffect(() => {
    let cancelled = false;
    const id = activeId || getActiveAccountId();
    if (id && id !== activeId) setActiveId(id);

    const auth = getStoredAuth();
    if (auth) {
      const qs = scope === "active" && id ? `?account_id=${id}` : "";
      setLoading(true);
      Promise.all([
        apiFetch<OverviewKPIs>(`/analytics/overview${qs}`, auth).then((d) => !cancelled && setData(d)).catch(() => undefined),
        apiFetch<IntentRadarData>(`/analytics/intent-radar${qs}`, auth).then((d) => !cancelled && setRadar(d)).catch(() => undefined),
        apiFetch<InsightsDashboardData>(`/analytics/insights-dashboard${qs}`, auth).then((d) => !cancelled && setInsights(d)).catch(() => undefined),
      ]).finally(() => {
        if (!cancelled) setLoading(false);
      });
    }

    const unsub = onActiveAccountChange((newId) => {
      setActiveId(newId);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [activeId, scope]);

  const dailyMax = Math.max(
    1,
    ...(insights?.daily_series.map((d) => d.customer + d.ai) || [1])
  );
  const hourMax = Math.max(1, ...(insights?.hourly_activity.map((h) => h.count) || [1]));

  const intentPie = (radar?.intents || []).map((i) => ({
    label: i.intent
      .replace(/_/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase()),
    value: i.count,
  }));

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Analytics &amp; AI Insights</h1>
          <p className="text-sm text-zinc-500">
            Visual charts, peak reach hours, top-performing Reels analysis, and AI content recommendations.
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

      {/* Row 1: Profile + Engagement KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-zinc-400">
            <span>Followers</span>
            <Users className="h-3.5 w-3.5" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-zinc-950">
            {insights?.profile ? insights.profile.followers_count : "—"}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">
            {insights?.profile ? `${insights.profile.media_count} posts & reels` : "Select a profile"}
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-400">Messages (30d)</div>
          <div className="mt-2 text-2xl font-extrabold text-zinc-950">{data?.total_messages ?? 0}</div>
          <div className="mt-1 text-[11px] text-zinc-500">{data?.ai_sent_count ?? 0} AI replies sent</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-400">Peak Activity Time</div>
          <div className="mt-2 text-2xl font-extrabold text-zinc-950">
            {insights?.peak_hour_label || "6p"} IST
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">Best time followers message</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-400">Leads Captured</div>
          <div className="mt-2 text-2xl font-extrabold text-zinc-950">{data?.total_leads ?? 0}</div>
          <div className="mt-1 text-[11px] text-zinc-500">{data?.converted_leads ?? 0} converted</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-400">Avg AI Speed</div>
          <div className="mt-2 text-2xl font-extrabold text-zinc-950">
            {data?.avg_latency_ms ? `${(data.avg_latency_ms / 1000).toFixed(1)}s` : "—"}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">{data?.total_tokens ?? 0} tokens used</div>
        </div>
      </div>

      {/* Row 2: Daily Trend Bar Graph + Most Active Hours + 2 Donut Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* 14-Day Bar Chart */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-zinc-950">14-Day Message &amp; AI Reply Trend</h2>
                <p className="text-xs text-zinc-500">Incoming follower DMs vs. automated AI replies</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-zinc-950" /> Follower
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> AI Reply
                </span>
              </div>
            </div>
            <div className="flex items-end gap-1.5 h-40 pt-4">
              {(insights?.daily_series || []).map((d) => {
                const custH = Math.round((d.customer / dailyMax) * 100);
                const aiH = Math.round((d.ai / dailyMax) * 100);
                return (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1 group">
                    <div className="w-full flex items-end justify-center gap-0.5 h-28">
                      <div
                        title={`${d.date}: ${d.customer} incoming`}
                        className="w-2 rounded-t bg-zinc-950 transition-all"
                        style={{ height: `${Math.max(custH, d.customer > 0 ? 8 : 2)}%` }}
                      />
                      <div
                        title={`${d.date}: ${d.ai} AI replies`}
                        className="w-2 rounded-t bg-rose-500 transition-all"
                        style={{ height: `${Math.max(aiH, d.ai > 0 ? 8 : 2)}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-zinc-400">{d.date.slice(3)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Most Active Hours (Meta-style horizontal bars) */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-zinc-950">Most Active Times (IST)</h2>
                <p className="text-xs text-zinc-500">
                  Hours when your followers message &amp; engage most (best times to post Reels)
                </p>
              </div>
              <span className="rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-bold text-white">
                Peak: {insights?.peak_hour_label || "6p"}
              </span>
            </div>
            <div className="space-y-2">
              {(insights?.hourly_activity || []).map((h) => (
                <div key={h.label} className="flex items-center gap-3 text-xs">
                  <span className="w-8 text-zinc-500 font-medium">{h.label}</span>
                  <div className="flex-1 h-2.5 rounded-full bg-zinc-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-zinc-950"
                      style={{ width: `${Math.max(h.count > 0 ? 6 : 0, Math.round((h.count / hourMax) * 100))}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-bold text-zinc-800">{h.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Follower Growth & Net Change */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-zinc-950">Follower Growth &amp; Daily Net Change</h2>
                <p className="text-xs text-zinc-500">
                  Daily follower snapshots tracked automatically whenever you open Analytics
                </p>
              </div>
              {insights?.follower_growth && insights.follower_growth.length > 0 && (
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-900">
                  {insights.follower_growth[insights.follower_growth.length - 1].followers.toLocaleString()} total
                </span>
              )}
            </div>
            {!insights?.follower_growth || insights.follower_growth.length === 0 ? (
              <div className="py-4 text-xs text-zinc-400">
                Select an active Instagram profile to start recording daily follower snapshots.
              </div>
            ) : (
              <div className="flex items-end gap-2 h-28 pt-2">
                {(() => {
                  const pts = insights.follower_growth;
                  const maxF = Math.max(1, ...pts.map((p) => p.followers));
                  const minF = Math.min(...pts.map((p) => p.followers));
                  const span = Math.max(1, maxF - minF);
                  return pts.map((p) => {
                    const hPct = pts.length === 1 ? 65 : 25 + Math.round(((p.followers - minF) / span) * 70);
                    return (
                      <div key={p.date} className="flex-1 flex flex-col items-center gap-1">
                        <span
                          className={`text-[10px] font-bold ${
                            p.delta > 0 ? "text-emerald-600" : p.delta < 0 ? "text-rose-600" : "text-zinc-400"
                          }`}
                        >
                          {p.delta > 0 ? `+${p.delta}` : p.delta < 0 ? `${p.delta}` : "—"}
                        </span>
                        <div className="w-full flex items-end justify-center h-16">
                          <div
                            title={`${p.date}: ${p.followers.toLocaleString()} followers`}
                            className="w-full max-w-[24px] rounded-t bg-zinc-950"
                            style={{ height: `${hPct}%` }}
                          />
                        </div>
                        <span className="text-[9px] text-zinc-400">{p.date}</span>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Right: 2 SVG Donut / Pie Charts */}
        <div className="lg:col-span-5 space-y-6">
          <DonutChart title="Follower Intent Mix" items={intentPie} />
          <DonutChart
            title="Channel Split (DMs vs. Comments)"
            items={insights?.channel_split || []}
          />
          <DonutChart
            title="Reply Automation Split (AI vs. Human)"
            items={insights?.reply_split || []}
          />
        </div>
      </div>

      {/* Row 3: Top Performing Reels + AI "Why It Worked" */}
      {insights?.top_reels && insights.top_reels.length > 0 && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-zinc-950" />
            <div>
              <h2 className="text-sm font-bold text-zinc-950">Top Performing Reels &amp; AI Analysis</h2>
              <p className="text-xs text-zinc-500">
                Which Reels drove the most engagement—and why AI thinks they performed best.
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {insights.top_reels.map((reel) => (
                <div key={reel.id} className="overflow-hidden rounded-xl bg-zinc-950 text-white border border-zinc-800">
                  <div className="h-36 bg-zinc-900">
                    {reel.thumbnail_url ? (
                      <img src={reel.thumbnail_url} alt={reel.caption} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[10px] text-zinc-400">
                        {reel.media_type}
                      </div>
                    )}
                  </div>
                  <div className="p-2.5 space-y-1">
                    <div className="flex items-center gap-2 text-[10px] text-zinc-300">
                      <span className="inline-flex items-center gap-0.5"><Heart className="h-3 w-3" /> {reel.like_count}</span>
                      <span className="inline-flex items-center gap-0.5"><MessageCircle className="h-3 w-3" /> {reel.comments_count}</span>
                    </div>
                    <p className="text-[10px] text-zinc-300 line-clamp-2">{reel.caption}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 rounded-xl bg-zinc-50 border border-zinc-200 p-4 space-y-2">
              <div className="text-xs font-bold text-zinc-950 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Why These Reels Worked
              </div>
              <div className="text-xs text-zinc-700 whitespace-pre-wrap leading-relaxed">
                {insights.reel_analysis || (loading ? "Analyzing Reels..." : "Post more Reels with Comment-to-DM CTAs to grow engagement.")}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Row 4: Clean Visual Suggested Next Reels Cards + Top Questions */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-zinc-950 p-1.5 text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-zinc-950">AI Audience &amp; Content Radar</h2>
            <p className="text-xs text-zinc-500">
              Top questions from {radar?.sample_count ?? 0} recent DMs &amp; clean Reel ideas to post next.
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4 rounded-xl bg-zinc-50 p-4 space-y-2 border border-zinc-100">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Top Follower Questions
            </div>
            {radar?.top_questions.length ? (
              <ul className="space-y-2 text-xs text-zinc-800 list-disc pl-4">
                {radar.top_questions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            ) : (
              <div className="text-xs text-zinc-400">No questions yet.</div>
            )}
          </div>

          <div className="lg:col-span-8 grid gap-3 sm:grid-cols-3">
            {(radar?.reel_ideas || []).map((rawIdea, idx) => {
              const idea: ReelIdea =
                typeof rawIdea === "string"
                  ? { title: rawIdea, hook: "", description: "", automation_keyword: "LINK" }
                  : rawIdea;
              return (
                <div key={idx} className="rounded-xl bg-zinc-950 p-4 text-white flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-rose-300">{idea.title}</div>
                    {idea.hook && (
                      <div className="text-[11px] font-medium text-zinc-100">&ldquo;{idea.hook}&rdquo;</div>
                    )}
                    {idea.description && (
                      <p className="text-[11px] text-zinc-400 leading-snug">{idea.description}</p>
                    )}
                  </div>
                  <span className="inline-block w-fit rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                    Keyword: {idea.automation_keyword || "LINK"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-zinc-400 pt-1">
          Note: Meta&apos;s API restricts individual unfollower usernames for user privacy; aggregate follow/unfollow and reach metrics unlock once <code>instagram_manage_insights</code> is enabled on Meta Login.
        </p>
      </div>
    </div>
  );
}
