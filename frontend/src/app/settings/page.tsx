"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  Building2,
  ExternalLink,
  Instagram,
  LogOut,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { clearAuthSession, getStoredAuth, UserMe } from "@/lib/auth";

interface MemberRow {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
}

interface IgAccountRow {
  id: string;
  ig_username: string;
  connection_status: string;
  automation_mode: string;
  is_agent_enabled: boolean;
  webhook_subscribed: boolean;
}

export default function SettingsPage() {
  const router = useRouter();
  const [me, setMe] = useState<UserMe | null>(null);
  const [activeWsId, setActiveWsId] = useState("");
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [accounts, setAccounts] = useState<IgAccountRow[]>([]);

  const [newWsName, setNewWsName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState("operator");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    const auth = getStoredAuth();
    if (!auth) return;
    setActiveWsId(auth.workspaceId);
    const [meData, accs] = await Promise.all([
      apiFetch<UserMe>("/auth/me", auth),
      apiFetch<IgAccountRow[]>("/instagram/accounts", auth).catch(() => []),
    ]);
    setMe(meData);
    setAccounts(accs);
    if (auth.workspaceId) {
      apiFetch<MemberRow[]>(`/workspaces/${auth.workspaceId}/members`, auth)
        .then(setMembers)
        .catch(() => setMembers([]));
    }
  }

  useEffect(() => {
    void loadAll().catch(() => undefined);
  }, []);

  function switchWorkspace(wsId: string) {
    if (typeof window !== "undefined") {
      localStorage.setItem("instapilot_workspace_id", wsId);
    }
    setActiveWsId(wsId);
    setStatusMsg("Switched active workspace.");
    void loadAll().catch(() => undefined);
  }

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    const auth = getStoredAuth();
    if (!auth || !newWsName.trim()) return;
    setError(null);
    try {
      const ws = await apiFetch<{ id: string; name: string }>("/workspaces", {
        ...auth,
        method: "POST",
        body: JSON.stringify({ name: newWsName.trim() }),
      });
      setNewWsName("");
      switchWorkspace(ws.id);
      setStatusMsg(`Created workspace "${ws.name}"!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create workspace");
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    const auth = getStoredAuth();
    if (!auth || !activeWsId || !inviteEmail.trim()) return;
    setError(null);
    try {
      await apiFetch(`/workspaces/${activeWsId}/members`, {
        ...auth,
        method: "POST",
        body: JSON.stringify({
          email: inviteEmail.trim(),
          full_name: inviteName.trim() || inviteEmail.split("@")[0],
          role: inviteRole,
        }),
      });
      setInviteEmail("");
      setInviteName("");
      setStatusMsg("Team member added!");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not invite member");
    }
  }

  function signOut() {
    clearAuthSession();
    router.push("/login");
  }

  const activeWs = me?.workspaces.find((w) => w.id === activeWsId) || me?.workspaces[0];

  return (
    <div className="space-y-6 max-w-5xl pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Workspace Settings</h1>
          <p className="text-sm text-zinc-500">
            Manage workspaces, team access, connected Instagram health, and legal/audit links.
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {statusMsg}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="lg:col-span-6 space-y-5">
          {/* Profile & Workspace Switcher */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-zinc-950" />
              <h2 className="text-sm font-bold text-zinc-950">Workspace &amp; Account</h2>
            </div>

            {me && (
              <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-xs space-y-1">
                <div className="font-bold text-zinc-950">{me.full_name}</div>
                <div className="text-zinc-500">{me.email}</div>
                {activeWs && (
                  <div className="pt-1 text-[11px] text-zinc-600">
                    Active: <strong className="text-zinc-950">{activeWs.name}</strong> ({activeWs.role})
                  </div>
                )}
              </div>
            )}

            {me && me.workspaces.length > 1 && (
              <div>
                <label className="text-xs font-semibold text-zinc-700">Switch Workspace</label>
                <select
                  value={activeWsId}
                  onChange={(e) => switchWorkspace(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium"
                >
                  {me.workspaces.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.role})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form onSubmit={handleCreateWorkspace} className="flex gap-2 pt-1">
              <input
                type="text"
                value={newWsName}
                onChange={(e) => setNewWsName(e.target.value)}
                placeholder="New workspace name (e.g. Client Brand)..."
                className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={!newWsName.trim()}
                className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Create
              </button>
            </form>
          </div>

          {/* Connected Profiles Health */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-zinc-950" />
                <h2 className="text-sm font-bold text-zinc-950">Connected Profiles ({accounts.length})</h2>
              </div>
              <Link href="/accounts" className="text-xs font-semibold text-zinc-600 hover:text-zinc-950">
                Manage →
              </Link>
            </div>
            {accounts.length === 0 ? (
              <div className="text-xs text-zinc-400">No Instagram accounts connected yet.</div>
            ) : (
              <div className="space-y-2">
                {accounts.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-bold text-zinc-950">@{a.ig_username}</div>
                      <div className="text-[11px] text-zinc-500">
                        {a.automation_mode.toUpperCase()} • Webhooks {a.webhook_subscribed ? "Active ✓" : "Pending"}
                      </div>
                    </div>
                    <Link
                      href={`/accounts/${a.id}`}
                      className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-100"
                    >
                      Configure
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-6 space-y-5">
          {/* Team Members */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-zinc-950" />
              <h2 className="text-sm font-bold text-zinc-950">Team Members ({members.length})</h2>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {members.map((m) => (
                <div
                  key={m.user_id}
                  className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-950 truncate">{m.full_name}</div>
                    <div className="text-[11px] text-zinc-500 truncate">{m.email}</div>
                  </div>
                  <span className="rounded-full bg-zinc-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-800">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={handleInvite} className="space-y-2 border-t border-zinc-100 pt-3">
              <div className="text-xs font-semibold text-zinc-700">Add Team Member</div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@email.com"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Full name"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                >
                  <option value="operator">Operator (Reply &amp; Rules)</option>
                  <option value="admin">Admin</option>
                  <option value="viewer">Viewer (Read-only)</option>
                </select>
                <button
                  type="submit"
                  disabled={!inviteEmail.trim()}
                  className="flex-1 rounded-full bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
                >
                  Add Member
                </button>
              </div>
            </form>
          </div>

          {/* Audit Logs, Brand Intro & Meta Compliance Links */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-zinc-950">System, Audit &amp; Meta Compliance</h2>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 text-xs">
              <Link
                href="/logs"
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 font-semibold text-zinc-800 hover:bg-zinc-100"
              >
                <span className="inline-flex items-center gap-2">
                  <Activity className="h-3.5 w-3.5" /> AI Execution Logs
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
              </Link>
              <Link
                href="/welcome"
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 font-semibold text-zinc-800 hover:bg-zinc-100"
              >
                <span>Brand Intro Page</span>
                <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
              </Link>
              <Link
                href="/privacy"
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 font-semibold text-zinc-800 hover:bg-zinc-100"
              >
                <span>Privacy Policy</span>
                <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
              </Link>
              <Link
                href="/data-deletion"
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 font-semibold text-zinc-800 hover:bg-zinc-100"
              >
                <span>User Data Deletion</span>
                <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
