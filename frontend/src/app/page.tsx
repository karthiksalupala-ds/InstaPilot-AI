"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Heart, MessageCircle, Play, RefreshCw, Sparkles } from "lucide-react";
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
}

interface IgAccount {
  id: string;
  ig_username: string;
  account_type: string;
  automation_mode: string;
  is_agent_enabled: boolean;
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
  conditions?: { media_id?: string; media_ids?: string[] };
}

interface ConversationPreview {
  id: string;
  ig_username: string;
  customer_username: string | null;
  customer_ig_scoped_id: string;
  channel: string;
  ai_summary: string | null;
  last_intent: string | null;
}

const QUICK_TEMPLATES = [
  {
    badge: "MOST POPULAR",
    title: "Send link on keyword",
    desc: 'Someone comments "LINK" -> they get your link button in DMs.',
    userText: "Need the LINK please!",
    botText: "Here's your link! Tap below.",
    tab: "comments",
  },
  {
    badge: "SELL & EARN",
    title: "Share pricing info",
    desc: 'Someone DMs or comments "PRICE" -> instant rates.',
    userText: "What's the PRICE?",
    botText: "Here are our packages!",
    tab: "comments",
  },
  {
    badge: "AI ASSISTANT",
    title: "24/7 AI DM Replies",
    desc: "Train AI on your PDF, link, or notes to answer any DM.",
    userText: "How does your service work?",
    botText: "Here's everything you need...",
    tab: "dm",
  },
  {
    badge: "KNOWLEDGE",
    title: "Teach AI Your Info",
    desc: "Drop a PDF, Linktree, or FAQ so replies stay accurate.",
    userText: "Do you offer custom edits?",
    botText: "Yes! Turnaround is 24-48h.",
    tab: "knowledge",
  },
];

export default function OverviewPage() {
  const [kpis, setKpis] = useState<OverviewKPIs | null>(null);
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [activeId, setActiveId] = useState("");
  const [media, setMedia] = useState<IgMediaItem[]>([]);
  const [rules, setRules] = useState<RuleRow[]>([]);
  const [recentConvs, setRecentConvs] = useState<ConversationPreview[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [signedIn, setSignedIn] = useState(true);

  async function loadAccountData(accId: string) {
    const auth = getStoredAuth();
    if (!auth || !accId) return;
    setLoadingMedia(true);
    const qs = `?account_id=${accId}`;
    try {
      const [kpiData, mediaList, ruleList] = await Promise.all([
        apiFetch<OverviewKPIs>(`/analytics/overview${qs}`, auth).catch(() => null),
        apiFetch<IgMediaItem[]>(`/instagram/accounts/${accId}/media?limit=12`, auth).catch(() => []),
        apiFetch<RuleRow[]>(`/accounts/${accId}/automation-rules`, auth).catch(() => []),
      ]);
      if (kpiData) setKpis(kpiData);
      setMedia(mediaList);
      setRules(ruleList);
    } finally {
      setLoadingMedia(false);
    }
  }

  useEffect(() => {
    const auth = getStoredAuth();
    if (!auth) {
      setSignedIn(false);
      return;
    }
    Promise.all([
      apiFetch<OverviewKPIs>("/analytics/overview", auth),
      apiFetch<IgAccount[]>("/instagram/accounts", auth),
      apiFetch<ConversationPreview[]>("/inbox/conversations", auth).catch(() => []),
    ])
      .then(([kpiData, accData, convData]) => {
        setKpis(kpiData);
        setAccounts(accData);
        setRecentConvs(convData.slice(0, 4));
        const stored = getActiveAccountId();
        const chosen =
          accData.find((a) => a.id === stored) ||
          accData.find((a) => a.is_agent_enabled) ||
          accData[0];
        if (chosen) {
          setActiveId(chosen.id);
          void loadAccountData(chosen.id);
        }
      })
      .catch(() => setSignedIn(false));

    return onActiveAccountChange((newId) => {
      if (newId) {
        setActiveId(newId);
        void loadAccountData(newId);
      }
    });
  }, []);

  if (!signedIn) {
    return (
      <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-zinc-200 bg-white p-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white">
          <Sparkles className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Welcome to InstaPilot AI</h1>
        <p className="text-sm text-zinc-500">
          Sign in to connect Instagram profiles, automate Comment-to-DM links, and launch your AI assistant.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          Sign In / Get Started <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const activeAccount = accounts.find((a) => a.id === activeId) || accounts[0] || null;
  const automatedMediaIds = new Set<string>();
  for (const r of rules) {
    if (r.conditions?.media_id) automatedMediaIds.add(r.conditions.media_id);
    if (Array.isArray(r.conditions?.media_ids)) {
      r.conditions.media_ids.forEach((id) => automatedMediaIds.add(id));
    }
  }

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Greeting */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950">
            Welcome{activeAccount ? ` @${activeAccount.ig_username}` : ""}!
          </h1>
          <p className="text-xs text-zinc-500">
            {activeAccount
              ? `Showing Reels, automations & AI status for @${activeAccount.ig_username} (switch profile in the top-left).`
              : "Connect your first Instagram profile to get started."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeAccount && (
            <Link
              href={`/accounts/${activeAccount.id}`}
              className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
            >
              Open Profile Hub
            </Link>
          )}
          <Link
            href="/inbox"
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            Unified Inbox <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 1. Today's Actions: Horizontal Dark Instagram Reels Carousel */}
      {activeAccount && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-zinc-950">Today&apos;s actions</h2>
              <p className="text-xs text-zinc-500">
                Recent Reels & Posts for <span className="font-semibold text-zinc-800">@{activeAccount.ig_username}</span>
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => void loadAccountData(activeAccount.id)}
                className="inline-flex items-center gap-1 text-zinc-600 hover:text-zinc-950"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingMedia ? "animate-spin" : ""}`} /> Refresh
              </button>
              <Link href={`/accounts/${activeAccount.id}?tab=comments`} className="text-zinc-950 hover:underline">
                View all →
              </Link>
            </div>
          </div>

          {loadingMedia ? (
            <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-xs text-zinc-400">
              Loading @{activeAccount.ig_username} Reels & Posts...
            </div>
          ) : media.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-xs text-zinc-500">
              No Reels or Posts found for @{activeAccount.ig_username}.
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {media.map((item) => {
                const thumb = item.thumbnail_url || item.media_url;
                const isAuto = automatedMediaIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="w-56 shrink-0 overflow-hidden rounded-2xl bg-black text-white border border-zinc-800 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between px-3 py-2 text-[11px] font-semibold">
                      <span className="truncate">@{activeAccount.ig_username}</span>
                      {isAuto && (
                        <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[9px] font-bold text-white">
                          Automated ✓
                        </span>
                      )}
                    </div>
                    <div className="relative h-64 bg-zinc-900">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={item.caption?.slice(0, 30) || "Instagram Reel"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                          {item.media_type}
                        </div>
                      )}
                      {item.media_type === "VIDEO" && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <span className="rounded-full bg-black/50 p-2.5 backdrop-blur-xs">
                            <Play className="h-4 w-4 fill-white text-white" />
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-3 space-y-2.5">
                      <div className="flex items-center gap-3 text-[11px] text-zinc-300">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5" /> {item.like_count ?? 0}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="h-3.5 w-3.5" /> {item.comments_count ?? 0}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-300 line-clamp-2 min-h-[32px]">
                        {item.caption || "No caption"}
                      </p>
                      <Link
                        href={`/accounts/${activeAccount.id}?tab=comments&mediaId=${item.id}`}
                        className="block w-full rounded-full bg-white py-2 text-center text-xs font-bold text-zinc-950 transition hover:bg-indigo-600 hover:text-white"
                      >
                        {isAuto ? "Edit Automation" : "Set up Automation"}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. Quick-Start Automations (4-Column Visual Flow Cards) */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-zinc-950">Quick-Start Automations</h2>
          <p className="text-xs text-zinc-500">Jump straight into a ready-to-use flow for your active profile.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_TEMPLATES.map((tpl) => (
            <Link
              key={tpl.title}
              href={activeAccount ? `/accounts/${activeAccount.id}?tab=${tpl.tab}` : "/accounts"}
              className="group rounded-2xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-950 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <span className="inline-block rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold text-zinc-700">
                  {tpl.badge}
                </span>
                <div className="text-sm font-bold text-zinc-950">{tpl.title}</div>
                <p className="text-xs text-zinc-500">{tpl.desc}</p>
              </div>
              <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-2.5 space-y-1.5">
                <div className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 text-[11px] text-zinc-700">
                  {tpl.userText}
                </div>
                <div className="ml-4 rounded-lg bg-zinc-800 px-2.5 py-1 text-[11px] text-white">
                  {tpl.botText}
                </div>
              </div>
              <span className="text-xs font-bold text-zinc-950 group-hover:underline">
                Set up →
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* 3. Performance Snapshot (4 KPI Cards) */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-zinc-950">Performance Snapshot</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Messages (30d)</div>
            <div className="mt-2 text-2xl font-extrabold text-zinc-950">{kpis?.total_messages ?? 0}</div>
            <div className="mt-1 text-xs text-zinc-500">{kpis?.ai_sent_count ?? 0} AI replies sent</div>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Active Rules</div>
            <div className="mt-2 text-2xl font-extrabold text-zinc-950">{rules.length}</div>
            <div className="mt-1 text-xs text-zinc-500">{automatedMediaIds.size} Reels automated</div>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Leads Captured</div>
            <div className="mt-2 text-2xl font-extrabold text-zinc-950">{kpis?.total_leads ?? 0}</div>
            <div className="mt-1 text-xs text-zinc-500">{kpis?.converted_leads ?? 0} converted</div>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Pending Approvals</div>
            <div className="mt-2 text-2xl font-extrabold text-zinc-950">{kpis?.pending_approvals ?? 0}</div>
            <div className="mt-1 text-xs text-zinc-500">{kpis?.escalated_count ?? 0} escalated</div>
          </div>
        </div>
      </div>

      {/* 4. Recent Live Conversations */}
      {recentConvs.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-950">Recent Conversations</h2>
            <Link href="/inbox" className="text-xs font-semibold text-zinc-700 hover:text-zinc-950">
              View all in Inbox →
            </Link>
          </div>
          <div className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white">
            {recentConvs.map((c) => (
              <Link
                key={c.id}
                href="/inbox"
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-zinc-50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-950">
                    <span>@{c.customer_username || c.customer_ig_scoped_id}</span>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
                      @{c.ig_username} • {c.channel}
                    </span>
                  </div>
                  <div className="truncate text-xs text-zinc-500">
                    {c.ai_summary || c.last_intent || "Active thread"}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold text-zinc-700">Open →</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
