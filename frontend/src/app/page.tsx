"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bot, Inbox, Instagram, MessageSquare, Sparkles, UserCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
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

interface IgAccount {
  id: string;
  ig_username: string;
  account_type: string;
  automation_mode: string;
  is_agent_enabled: boolean;
  connection_status: string;
}

interface ConversationPreview {
  id: string;
  ig_username: string;
  customer_username: string | null;
  customer_ig_scoped_id: string;
  channel: string;
  status: string;
  last_intent: string | null;
  ai_summary: string | null;
}

export default function OverviewPage() {
  const [kpis, setKpis] = useState<OverviewKPIs | null>(null);
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [recentConvs, setRecentConvs] = useState<ConversationPreview[]>([]);
  const [signedIn, setSignedIn] = useState(true);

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
        setRecentConvs(convData.slice(0, 5));
      })
      .catch(() => setSignedIn(false));
  }, []);

  if (!signedIn) {
    return (
      <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-zinc-200 bg-white p-10 text-center shadow-sm space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c8ff00] text-zinc-950">
          <Sparkles className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          Welcome to InstaPilot AI
        </h1>
        <p className="text-sm text-zinc-500">
          Sign in or initialize your owner workspace to connect Instagram accounts and launch your AI agents.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
        >
          Sign In / Get Started
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const cards = [
    { label: "Connected Profiles", value: String(accounts.length), sub: `${accounts.filter((a) => a.is_agent_enabled).length} AI agents active`, icon: Instagram },
    { label: "Messages (30d)", value: String(kpis?.total_messages ?? 0), sub: `${kpis?.ai_sent_count ?? 0} AI replies sent`, icon: Inbox },
    { label: "Pending Approvals", value: String(kpis?.pending_approvals ?? 0), sub: `${kpis?.escalated_count ?? 0} escalated`, icon: Bot },
    { label: "Leads Captured", value: String(kpis?.total_leads ?? 0), sub: `${kpis?.converted_leads ?? 0} converted`, icon: UserCheck },
  ];

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Command Center</h1>
          <p className="text-sm text-zinc-500">
            Select a connected Instagram profile to configure Comment & DM automations, or open Unified Inbox.
          </p>
        </div>
        <Link
          href="/inbox"
          className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
        >
          Open Unified Inbox
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500">{s.label}</span>
                <span className="rounded-xl bg-zinc-100 p-2 text-zinc-700">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-3xl font-bold tracking-tight text-zinc-950">{s.value}</div>
              <div className="mt-1 text-xs text-zinc-500">{s.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-zinc-950">Connected Instagram Profiles</h2>
          <Link href="/accounts" className="text-xs font-semibold text-zinc-600 hover:text-zinc-950">
            Manage all →
          </Link>
        </div>

        {accounts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
            No Instagram accounts connected yet.{" "}
            <Link href="/accounts" className="font-semibold text-zinc-950 underline">
              Connect your first account
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition hover:shadow-md space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base font-bold text-zinc-950">@{acc.ig_username}</div>
                    <div className="text-xs text-zinc-500">
                      {acc.account_type} • {acc.automation_mode.toUpperCase()} mode
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      acc.is_agent_enabled
                        ? "bg-[#c8ff00] text-zinc-950"
                        : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {acc.is_agent_enabled ? "AI ON" : "AI OFF"}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Link
                    href={`/accounts/${acc.id}?tab=comments`}
                    className="flex-1 rounded-full bg-zinc-950 py-2 text-center text-xs font-semibold text-white transition hover:bg-zinc-800"
                  >
                    Reels & Comments
                  </Link>
                  <Link
                    href={`/accounts/${acc.id}?tab=dm`}
                    className="rounded-full border border-zinc-200 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                  >
                    DM & AI
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-zinc-950">Recent Conversations</h2>
          <Link href="/inbox" className="text-xs font-semibold text-zinc-600 hover:text-zinc-950">
            View all in Inbox →
          </Link>
        </div>

        {recentConvs.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center text-xs text-zinc-500">
            No conversations yet. Send a test DM or set up a Comment-to-DM automation on one of your profiles above.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white shadow-xs">
            {recentConvs.map((c) => (
              <Link
                key={c.id}
                href="/inbox"
                className="flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-zinc-50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="rounded-xl bg-zinc-100 p-2 text-zinc-700 shrink-0">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-bold text-zinc-950">
                      <span>@{c.customer_username || c.customer_ig_scoped_id}</span>
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
                        @{c.ig_username} • {c.channel}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-zinc-500">
                      {c.ai_summary || c.last_intent || "Active thread"}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold text-zinc-700">
                  Open →
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
