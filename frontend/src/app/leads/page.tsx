"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Download, MessageSquare, Plus, Search, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getActiveAccountId, onActiveAccountChange } from "@/lib/active-account";
import { getStoredAuth } from "@/lib/auth";

interface LeadRow {
  id: string;
  instagram_account_id: string;
  customer_id: string;
  conversation_id: string | null;
  customer_username?: string | null;
  customer_ig_id?: string | null;
  ig_username?: string | null;
  interest_category: string | null;
  status: string;
  notes: string | null;
  created_at: string;
}

const STATUS_BADGE: Record<string, string> = {
  new: "bg-zinc-950 text-white",
  qualified: "bg-indigo-100 text-indigo-800",
  contacted: "bg-amber-100 text-amber-800",
  converted: "bg-emerald-100 text-emerald-800",
  lost: "bg-zinc-200 text-zinc-600",
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [activeId, setActiveId] = useState("");
  const [scope, setScope] = useState<"active" | "all">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [convs, setConvs] = useState<Array<{ id: string; instagram_account_id: string; customer_username: string | null; customer_ig_id: string }>>([]);
  const [selectedConvId, setSelectedConvId] = useState("");
  const [newInterest, setNewInterest] = useState("product_inquiry");
  const [newNotes, setNewNotes] = useState("");

  async function loadLeads(accId = activeId, curScope = scope) {
    const auth = getStoredAuth();
    if (!auth) return;
    const qs = curScope === "active" && accId ? `?account_id=${accId}` : "";
    const data = await apiFetch<LeadRow[]>(`/leads${qs}`, auth);
    setLeads(data);
  }

  useEffect(() => {
    const initial = getActiveAccountId();
    setActiveId(initial);
    void loadLeads(initial, scope).catch(() => undefined);
    return onActiveAccountChange((newId) => {
      setActiveId(newId);
      void loadLeads(newId, scope).catch(() => undefined);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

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

  async function saveNote(leadId: string) {
    const auth = getStoredAuth();
    if (!auth) return;
    await apiFetch(`/leads/${leadId}`, {
      ...auth,
      method: "PATCH",
      body: JSON.stringify({ notes: noteDraft }),
    });
    setEditingNoteId(null);
    await loadLeads();
  }

  async function deleteLead(leadId: string) {
    const auth = getStoredAuth();
    if (!auth) return;
    await apiFetch(`/leads/${leadId}`, { ...auth, method: "DELETE" });
    await loadLeads();
  }

  async function openAddContact() {
    setShowAddModal((v) => !v);
    const auth = getStoredAuth();
    if (!auth) return;
    try {
      const list = await apiFetch<Array<{ id: string; instagram_account_id: string; customer_username: string | null; customer_ig_id: string }>>("/inbox/conversations", auth);
      setConvs(list);
      if (list.length > 0 && !selectedConvId) setSelectedConvId(list[0].id);
    } catch {
      // ignore
    }
  }

  async function submitNewLead(e: React.FormEvent) {
    e.preventDefault();
    const auth = getStoredAuth();
    const chosen = convs.find((c) => c.id === selectedConvId);
    if (!auth || !chosen) return;
    const detail = await apiFetch<{ customer: { id: string } }>(`/inbox/conversations/${chosen.id}`, auth);
    await apiFetch("/leads", {
      ...auth,
      method: "POST",
      body: JSON.stringify({
        instagram_account_id: chosen.instagram_account_id,
        customer_id: detail.customer.id,
        conversation_id: chosen.id,
        status: "new",
        interest_category: newInterest,
        notes: newNotes.trim() || null,
      }),
    });
    setShowAddModal(false);
    setNewNotes("");
    await loadLeads();
  }

  function exportCsv() {
    const header = ["Instagram Handle", "Profile", "Interest", "Status", "Notes"];
    const rows = filteredLeads.map((l) => [
      l.customer_username ? `@${l.customer_username}` : l.customer_ig_id || l.customer_id,
      l.ig_username ? `@${l.ig_username}` : "",
      (l.interest_category || "").replace(/"/g, '""'),
      l.status,
      (l.notes || "").replace(/"/g, '""'),
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "instapilot-crm-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredLeads = leads.filter((l) => {
    if (statusFilter !== "all" && l.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = `${l.customer_username || ""} ${l.customer_ig_id || ""} ${l.interest_category || ""} ${l.notes || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const convertedCount = leads.filter((l) => l.status === "converted").length;
  const newCount = leads.filter((l) => l.status === "new").length;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Contacts &amp; CRM</h1>
          <p className="text-sm text-zinc-500">
            Auto-captured high-intent DMs and saved Instagram contacts with 1-click chat jump.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-zinc-200 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setScope("active")}
              className={`rounded-full px-3 py-1 transition ${scope === "active" ? "bg-zinc-950 text-white" : "text-zinc-600"}`}
            >
              Active Profile
            </button>
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`rounded-full px-3 py-1 transition ${scope === "all" ? "bg-zinc-950 text-white" : "text-zinc-600"}`}
            >
              All Profiles
            </button>
          </div>
          <button
            type="button"
            onClick={() => void openAddContact()}
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Contact
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-900 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {showAddModal && (
        <form onSubmit={submitNewLead} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs grid gap-3 sm:grid-cols-4 items-end">
          <div>
            <label className="text-[11px] font-semibold text-zinc-600">Instagram Contact</label>
            <select
              value={selectedConvId}
              onChange={(e) => setSelectedConvId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            >
              {convs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.customer_username ? `@${c.customer_username}` : `IG User · ${c.customer_ig_id.slice(-4)}`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-zinc-600">Interest</label>
            <select
              value={newInterest}
              onChange={(e) => setNewInterest(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            >
              <option value="product_inquiry">Product Inquiry</option>
              <option value="pricing_question">Pricing Question</option>
              <option value="booking_request">Booking Request</option>
              <option value="collaboration">Collaboration</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-zinc-600">Notes</label>
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="e.g. Interested in monthly pack"
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={!selectedConvId}
            className="rounded-full bg-zinc-950 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-40"
          >
            Save Contact
          </button>
        </form>
      )}

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-[11px] font-semibold uppercase text-zinc-400">Total Contacts</div>
          <div className="mt-1 text-2xl font-bold text-zinc-950">{leads.length}</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-[11px] font-semibold uppercase text-zinc-400">New Leads</div>
          <div className="mt-1 text-2xl font-bold text-zinc-950">{newCount}</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-[11px] font-semibold uppercase text-zinc-400">Converted</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{convertedCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          {["all", "new", "qualified", "contacted", "converted", "lost"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 capitalize transition ${
                statusFilter === st ? "bg-zinc-950 text-white" : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search @username or notes..."
            className="w-full rounded-full border border-zinc-200 bg-white pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase text-zinc-500">
            <tr>
              <th className="p-3.5">Instagram Contact</th>
              <th className="p-3.5">Interest</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Notes</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filteredLeads.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-xs text-zinc-400">
                  No contacts yet. High-intent DMs (pricing/product questions) are captured automatically, or save any chat from Unified Inbox!
                </td>
              </tr>
            ) : (
              filteredLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-zinc-50/70">
                  <td className="p-3.5">
                    <div className="font-bold text-zinc-950 text-xs">
                      {lead.customer_username ? `@${lead.customer_username}` : `IG User · ${(lead.customer_ig_id || lead.customer_id).slice(-4)}`}
                    </div>
                    {lead.ig_username && (
                      <div className="text-[11px] text-zinc-400 mt-0.5">via @{lead.ig_username}</div>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                      {(lead.interest_category || "general")
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (ch) => ch.toUpperCase())}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <select
                      value={lead.status}
                      onChange={(e) => updateStatus(lead.id, e.target.value)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize cursor-pointer ${
                        STATUS_BADGE[lead.status] || "bg-zinc-100 text-zinc-800"
                      }`}
                    >
                      <option value="new">New</option>
                      <option value="qualified">Qualified</option>
                      <option value="contacted">Contacted</option>
                      <option value="converted">Converted</option>
                      <option value="lost">Lost</option>
                    </select>
                  </td>
                  <td className="p-3.5 max-w-xs">
                    {editingNoteId === lead.id ? (
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          className="flex-1 rounded-lg border border-zinc-200 px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => saveNote(lead.id)}
                          className="rounded-lg bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(lead.id);
                          setNoteDraft(lead.notes || "");
                        }}
                        className="text-left text-xs text-zinc-600 hover:text-zinc-950 line-clamp-2"
                        title="Click to edit note"
                      >
                        {lead.notes
                          ? lead.notes
                              .replace(/\*\*/g, "")
                              .replace(/\[[^\]]+\]\s*/g, "")
                              .replace(/^\(?(sent|escalated)\)?:\s*/i, "")
                              .trim()
                          : "Click to add note..."}
                      </button>
                    )}
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {lead.conversation_id && (
                        <Link
                          href={`/inbox?convId=${lead.conversation_id}`}
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-100"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Open Chat
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteLead(lead.id)}
                        className="text-zinc-400 hover:text-rose-600 p-1"
                        title="Delete lead"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
