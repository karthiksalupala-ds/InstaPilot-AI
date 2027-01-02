"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Megaphone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getStoredAuth } from "@/lib/auth";

interface ServiceHealthItem {
  name: string;
  ok: boolean;
  detail: string;
}

interface PlatformOverview {
  maintenance_mode: boolean;
  maintenance_message: string;
  announcement: string;
  total_users: number;
  active_users: number;
  total_workspaces: number;
  total_ig_accounts: number;
  total_reels: number;
  total_messages: number;
  services: ServiceHealthItem[];
}

interface PlatformUser {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  workspace_count: number;
  created_at: string;
}

export default function PlatformAdminPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [savingFlags, setSavingFlags] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const auth = getStoredAuth();
    if (!auth) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [ov, usr] = await Promise.all([
        apiFetch<PlatformOverview>("/admin/overview", { accessToken: auth.accessToken }),
        apiFetch<PlatformUser[]>("/admin/users", { accessToken: auth.accessToken }),
      ]);
      setOverview(ov);
      setUsers(usr);
      setMaintenanceMode(ov.maintenance_mode);
      setMaintenanceMessage(ov.maintenance_message);
      setAnnouncement(ov.announcement);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Platform admin access denied.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function saveMaintenanceFlags(e: React.FormEvent) {
    e.preventDefault();
    const auth = getStoredAuth();
    if (!auth) return;
    setSavingFlags(true);
    setSavedNotice(null);
    setError(null);
    try {
      await apiFetch("/admin/maintenance", {
        method: "POST",
        accessToken: auth.accessToken,
        body: JSON.stringify({
          maintenance_mode: maintenanceMode,
          maintenance_message: maintenanceMessage,
          announcement,
        }),
      });
      setSavedNotice("Maintenance & announcement settings saved.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSavingFlags(false);
    }
  }

  async function toggleUserActive(user: PlatformUser) {
    const auth = getStoredAuth();
    if (!auth) return;
    setUpdatingUserId(user.id);
    setError(null);
    try {
      const updated = await apiFetch<PlatformUser>(`/admin/users/${user.id}/status`, {
        method: "PATCH",
        accessToken: auth.accessToken,
        body: JSON.stringify({ is_active: !user.is_active }),
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update user status.");
    } finally {
      setUpdatingUserId(null);
    }
  }

  const filteredUsers = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.full_name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading && !overview) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0066FF]" />
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center space-y-3">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="text-xl font-bold text-zinc-900">Platform Admin Access Required</h1>
        <p className="text-sm text-zinc-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200 mb-2">
            <ShieldCheck className="h-3.5 w-3.5" />
            Founder &amp; Maintenance Console
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950">
            PilotGram Platform Operations
          </h1>
          <p className="text-sm text-zinc-500">
            Monitor live services, toggle maintenance mode, broadcast notices, and manage platform users.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {savedNotice}
        </div>
      )}

      {/* KPI Summary */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Total Users", value: overview.total_users },
            { label: "Active Users", value: overview.active_users },
            { label: "Workspaces", value: overview.total_workspaces },
            { label: "IG Accounts", value: overview.total_ig_accounts },
            { label: "Reels Scheduled", value: overview.total_reels },
            { label: "DM Messages", value: overview.total_messages },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="text-[11px] font-medium text-zinc-500">{stat.label}</div>
              <div className="mt-1 text-2xl font-extrabold text-zinc-950">{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Maintenance & Broadcast Controls */}
        <form
          onSubmit={saveMaintenanceFlags}
          className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-bold text-zinc-950">Maintenance &amp; Broadcast</h2>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-[#0066FF]"
              />
              <span className={`text-xs font-bold ${maintenanceMode ? "text-rose-600" : "text-zinc-600"}`}>
                {maintenanceMode ? "MAINTENANCE ON" : "Maintenance Off"}
              </span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">
              Maintenance Banner Message (shown when Maintenance Mode is ON)
            </label>
            <input
              type="text"
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder="Scheduled maintenance in progress — we'll be back in 10 minutes."
              className="w-full h-10 rounded-xl border border-zinc-300 px-3.5 text-sm focus:border-[#0066FF] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700">
              <Megaphone className="h-3.5 w-3.5 text-[#0066FF]" />
              Live Site-Wide Announcement (optional)
            </label>
            <input
              type="text"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              placeholder="e.g. New Reels Viral Score v2 is live!"
              className="w-full h-10 rounded-xl border border-zinc-300 px-3.5 text-sm focus:border-[#0066FF] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingFlags}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0066FF] hover:bg-[#0055D4] px-5 py-2.5 text-xs font-bold text-white transition disabled:opacity-50"
          >
            {savingFlags && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Platform Controls
          </button>
        </form>

        {/* Service Health */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-zinc-950">Service Health</h2>
          </div>
          <div className="space-y-2.5">
            {overview?.services.map((svc) => (
              <div
                key={svc.name}
                className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50/70 px-3.5 py-2.5"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-900">{svc.name}</div>
                  <div className="text-[11px] text-zinc-500">{svc.detail}</div>
                </div>
                {svc.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-zinc-700" />
            <h2 className="text-base font-bold text-zinc-950">
              Registered Users ({filteredUsers.length})
            </h2>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search email or name..."
              className="w-full h-9 rounded-lg border border-zinc-200 pl-8 pr-3 text-xs focus:border-[#0066FF] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-3">User</th>
                <th className="px-4 py-3">Workspaces</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-50/70">
                  <td className="px-6 py-3.5">
                    <div className="font-semibold text-zinc-900">{u.full_name}</div>
                    <div className="text-zinc-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-700">{u.workspace_count}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        u.is_active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.is_active ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-500">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      disabled={updatingUserId === u.id}
                      onClick={() => void toggleUserActive(u)}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold border transition ${
                        u.is_active
                          ? "border-rose-200 text-rose-600 hover:bg-rose-50"
                          : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      {updatingUserId === u.id
                        ? "..."
                        : u.is_active
                          ? "Suspend"
                          : "Reactivate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
