"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { getStoredAuth } from "@/lib/auth";

interface LeadRow {
  id: string;
  customer_id: string;
  interest_category: string | null;
  status: string;
  notes: string | null;
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);

  async function loadLeads() {
    const auth = getStoredAuth();
    if (!auth) return;
    const data = await apiFetch<LeadRow[]>("/leads", auth);
    setLeads(data);
  }

  useEffect(() => {
    void loadLeads().catch(() => undefined);
  }, []);

  async function updateStatus(leadId: string, status: string) {
    const auth = getStoredAuth();
    if (!auth) return;
    await apiFetch(`/leads/${leadId}`, {
      ...auth,
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    await loadLeads();
  }

  function exportCsv() {
    const header = ["Customer ID", "Interest", "Status", "Notes"];
    const rows = leads.map((l) => [
      l.customer_id,
      (l.interest_category || "").replace(/"/g, '""'),
      l.status,
      (l.notes || "").replace(/"/g, '""'),
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "instapilot-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Contacts & CRM</h1>
          <p className="text-sm text-zinc-500">
            Track AI-qualified and operator-managed leads across your Instagram accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={leads.length === 0}
          className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 disabled:opacity-50"
        >
          Export CSV ({leads.length})
        </button>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-100 bg-zinc-50 text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Customer ID</th>
              <th className="px-4 py-3">Interest</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-4 text-xs text-zinc-500">
                  No leads captured yet.
                </td>
              </tr>
            ) : (
              leads.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-600">{l.customer_id.slice(0, 8)}...</td>
                  <td className="px-4 py-3 font-medium text-zinc-900">{l.interest_category ?? "—"}</td>
                  <td className="px-4 py-3">
                    <select
                      value={l.status}
                      onChange={(e) => updateStatus(l.id, e.target.value)}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-semibold uppercase"
                    >
                      <option value="new">New</option>
                      <option value="qualified">Qualified</option>
                      <option value="contacted">Contacted</option>
                      <option value="converted">Converted</option>
                      <option value="lost">Lost</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{l.notes ?? "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
