"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  Bot,
  ChevronDown,
  Film,
  Inbox,
  Instagram,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Settings,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getActiveAccountId, setActiveAccountId } from "@/lib/active-account";
import { clearAuthSession, getStoredAuth, UserMe } from "@/lib/auth";
import { PilotCopilot } from "@/components/PilotCopilot";

interface SidebarAccount {
  id: string;
  ig_username: string;
  is_agent_enabled: boolean;
  automation_mode: string;
}

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/accounts", label: "Instagram Profiles", icon: Instagram },
  { href: "/reels", label: "Reels Studio", icon: Film },
  { href: "/inbox", label: "Unified Inbox", icon: Inbox },
  { href: "/leads", label: "Contacts & CRM", icon: UserCheck },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Workspace Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<UserMe | null>(null);
  const [accounts, setAccounts] = useState<SidebarAccount[]>([]);
  const [activeId, setActiveId] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [hasAuth, setHasAuth] = useState(false);
  const [platformStatus, setPlatformStatus] = useState<{
    maintenance_mode: boolean;
    maintenance_message: string;
    announcement: string;
  } | null>(null);

  useEffect(() => {
    apiFetch<{
      maintenance_mode: boolean;
      maintenance_message: string;
      announcement: string;
    }>("/admin/status")
      .then(setPlatformStatus)
      .catch(() => undefined);
  }, [pathname]);

  useEffect(() => {
    const auth = getStoredAuth();
    setHasAuth(Boolean(auth));
    setCheckedAuth(true);
    if (!auth) return;
    apiFetch<UserMe>("/auth/me", auth).then(setMe).catch(() => undefined);
    const refreshUnread = () => {
      apiFetch<Array<{ unread_count: number }>>("/inbox/conversations?unread_only=true", auth)
        .then((rows) => setUnreadCount(rows.reduce((sum, r) => sum + (r.unread_count || 0), 0)))
        .catch(() => undefined);
    };
    refreshUnread();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refreshUnread();
    }, 15000);
    apiFetch<SidebarAccount[]>("/instagram/accounts", auth)
      .then((list) => {
        setAccounts(list);
        const stored = getActiveAccountId();
        if (stored && list.some((a) => a.id === stored)) {
          setActiveId(stored);
        } else if (list.length > 0) {
          const preferred = list.find((a) => a.is_agent_enabled) || list[0];
          setActiveId(preferred.id);
          setActiveAccountId(preferred.id);
        }
      })
      .catch(() => undefined);
    return () => clearInterval(timer);
  }, [pathname]);

  const activeAccount = accounts.find((a) => a.id === activeId) || accounts[0] || null;

  function selectProfile(id: string) {
    setActiveId(id);
    setActiveAccountId(id);
    setMenuOpen(false);
  }

  function handleSignOut() {
    clearAuthSession();
    setMe(null);
    setMenuOpen(false);
    router.push("/login");
  }

  function launchBuilder(tab: "comments" | "dm") {
    setNewModalOpen(false);
    if (activeAccount) {
      router.push(`/accounts/${activeAccount.id}?tab=${tab}`);
    } else {
      router.push("/accounts");
    }
  }

  if (
    pathname === "/welcome" ||
    pathname === "/login" ||
    pathname === "/onboarding" ||
    pathname === "/privacy" ||
    pathname === "/terms" ||
    pathname === "/cookies" ||
    pathname === "/contact" ||
    pathname === "/security" ||
    pathname === "/data-deletion" ||
    (pathname === "/" && checkedAuth && !hasAuth)
  ) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-[#ffffff] text-zinc-950">
      <aside className="hidden w-60 shrink-0 border-r border-zinc-200 bg-white lg:flex lg:flex-col">
        <div className="flex h-14 items-center gap-2.5 px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt="PilotGram"
            className="h-7 w-7 rounded-lg object-cover"
          />
          <span className="text-sm font-extrabold tracking-tight text-zinc-950">
            PILOTGRAM
          </span>
        </div>

        {/* Profile / Workspace Switcher */}
        <div className="relative px-3 pb-3">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-left transition hover:bg-zinc-100"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-6 w-6 shrink-0 rounded-full bg-gradient-to-tr from-amber-400 via-fuchsia-500 to-indigo-500" />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-zinc-950">
                  {activeAccount ? `@${activeAccount.ig_username}` : me?.workspaces[0]?.name ?? "My Workspace"}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                  {activeAccount ? (
                    <>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          activeAccount.is_agent_enabled ? "bg-emerald-500" : "bg-zinc-400"
                        }`}
                      />
                      <span>{activeAccount.is_agent_enabled ? "AI ON" : "AI OFF"}</span>
                    </>
                  ) : (
                    <span>{me ? me.email : "Not signed in"}</span>
                  )}
                </div>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
          </button>

          {menuOpen && (
            <div className="absolute left-3 right-3 top-14 z-30 rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl space-y-1">
              {accounts.length > 0 && (
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Switch Instagram Profile
                </div>
              )}
              {accounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => selectProfile(acc.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                    acc.id === activeAccount?.id ? "bg-zinc-100 font-bold text-zinc-950" : "text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  <span className="truncate">@{acc.ig_username}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                      acc.is_agent_enabled ? "bg-zinc-950 text-white" : "bg-zinc-200 text-zinc-600"
                    }`}
                  >
                    {acc.is_agent_enabled ? "AI ON" : "OFF"}
                  </span>
                </button>
              ))}
              <div className="border-t border-zinc-100 pt-1">
                <Link
                  href="/accounts"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Connect / Manage Profiles
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Workspace Settings
                </Link>
                {me ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-3 pb-4">
          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-zinc-950 px-4 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 active:scale-[0.99]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            New Automation
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                  active
                    ? "bg-zinc-100 text-zinc-950 font-semibold"
                    : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-zinc-950" : "text-zinc-400"}`} />
                <span className="flex-1">{item.label}</span>
                {item.href === "/inbox" && unreadCount > 0 && (
                  <span className="rounded-full bg-[#0095F6] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          {me?.is_platform_admin && (
            <Link
              href="/admin"
              className={`mt-3 flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                pathname === "/admin"
                  ? "bg-zinc-950 text-white"
                  : "text-amber-700 bg-amber-50 hover:bg-amber-100"
              }`}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Platform Admin</span>
            </Link>
          )}
        </nav>

        <div className="m-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">IG accounts</span>
            <span className="font-bold text-zinc-900">{accounts.length}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-zinc-950 transition-all"
              style={{ width: accounts.length > 0 ? "100%" : "12%" }}
            />
          </div>
          <div className="flex items-center justify-between pt-0.5">
            <span className="text-zinc-500">Cloud Worker</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Online
            </span>
          </div>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0 bg-[#f9fafb]">
        <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-6">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span>Instagram AI Automation Studio</span>
            {activeAccount && (
              <>
                <span>•</span>
                <Link
                  href={`/accounts/${activeAccount.id}`}
                  className="font-semibold text-zinc-900 hover:underline"
                >
                  @{activeAccount.ig_username}
                </Link>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            {!me && (
              <Link
                href="/login"
                className="rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-50"
              >
                Sign In
              </Link>
            )}
            <Link
              href="/logs"
              aria-label="Activity & Alerts"
              className="relative rounded-full border border-zinc-200 bg-white p-2 text-zinc-600 transition hover:bg-zinc-50"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </Link>
          </div>
        </header>

        {platformStatus?.announcement && (
          <div className="border-b border-blue-200 bg-blue-50 px-6 py-2 text-center text-xs font-medium text-blue-900">
            {platformStatus.announcement}
          </div>
        )}

        {platformStatus?.maintenance_mode && !me?.is_platform_admin ? (
          <main className="flex flex-1 items-center justify-center p-6">
            <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h1 className="text-xl font-bold text-zinc-950">Scheduled Maintenance</h1>
              <p className="text-sm text-zinc-600">{platformStatus.maintenance_message}</p>
            </div>
          </main>
        ) : (
          <main className="flex-1 p-6">{children}</main>
        )}
      </div>

      {me && activeAccount && (
        <PilotCopilot accountId={activeAccount.id} igUsername={activeAccount.ig_username} />
      )}

      {/* CreatorFlow-style + New Automation Trigger Modal */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-zinc-950">Start a new automation</h2>
                <p className="text-xs text-zinc-500">
                  {activeAccount
                    ? `Configuring for @${activeAccount.ig_username}`
                    : "Connect an Instagram profile first"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => launchBuilder("comments")}
                className="rounded-2xl border border-zinc-200 p-4 text-left transition hover:border-zinc-950 hover:bg-zinc-50 space-y-2"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <Sparkles className="h-3 w-3" /> COMMENTS
                </span>
                <div className="text-sm font-bold text-zinc-950">DM on Reel or Post</div>
                <p className="text-xs text-zinc-500">
                  Send a DM + clickable button when someone comments a keyword.
                </p>
              </button>

              <button
                type="button"
                onClick={() => launchBuilder("dm")}
                className="rounded-2xl border border-zinc-200 p-4 text-left transition hover:border-zinc-950 hover:bg-zinc-50 space-y-2"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <Bot className="h-3 w-3" /> DM + AI
                </span>
                <div className="text-sm font-bold text-zinc-950">DM Auto-Reply & Keywords</div>
                <p className="text-xs text-zinc-500">
                  Set up 24/7 AI replies from your Knowledge Base or keyword DMs.
                </p>
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
              <span className="text-zinc-500">Want to reply manually or check live chats?</span>
              <Link
                href="/inbox"
                onClick={() => setNewModalOpen(false)}
                className="inline-flex items-center gap-1 font-semibold text-zinc-950 hover:underline"
              >
                <MessageSquare className="h-3.5 w-3.5" /> Open Inbox →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
