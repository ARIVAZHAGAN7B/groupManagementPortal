import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchSupportTriageTickets,
  updateSupportTriageTicket
} from "../../service/support.api";
import { useDebouncedCallback } from "../../hooks/useDebouncedCallback";
import { useRealtimeEvents } from "../../hooks/useRealtimeEvents";
import { REALTIME_EVENTS } from "../../lib/realtime";

const STATUS_OPTIONS = ["ALL", "OPEN", "IN_PROGRESS", "RESOLVED"];
const PRIORITY_OPTIONS = ["ALL", "URGENT", "HIGH", "MEDIUM", "LOW"];
const CATEGORY_OPTIONS = [
  "ALL",
  "POINTS_DISPUTE",
  "SQUAD_MEMBERSHIP",
  "LEADERSHIP_ROLE",
  "ON_DUTY_ISSUE",
  "PHASE_ELIGIBILITY",
  "EVENT_REGISTRATION",
  "TECHNICAL_BUG",
  "GENERAL_INQUIRY"
];

const PRIORITY_BADGE = {
  URGENT: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
  HIGH: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  MEDIUM: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
  LOW: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
};

const STATUS_BADGE = {
  OPEN: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800",
  IN_PROGRESS: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  RESOLVED: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
};

export default function SupportTriageQueue() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [summary, setSummary] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0, highPriorityOpen: 0 });
  const [filters, setFilters] = useState({ status: "OPEN", priority: "ALL", category: "ALL", search: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [notesByTicket, setNotesByTicket] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    let active = true;
    fetchSupportTriageTickets(filters)
      .then((data) => {
        if (!active) return;
        setTickets(Array.isArray(data?.tickets) ? data.tickets : []);
        if (data?.summary) setSummary(data.summary);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || err?.message || "Failed to load triage queue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters, refreshNonce]);

  const triggerRefresh = useDebouncedCallback(() => {
    setRefreshNonce((n) => n + 1);
  }, 300);

  useRealtimeEvents(REALTIME_EVENTS.ADMIN_NOTIFICATIONS, triggerRefresh);

  const handleFilterChange = useCallback((key, value) => {
    setLoading(true);
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleStatusUpdate = async (ticket, nextStatus) => {
    setSavingId(ticket.ticketId);
    setError("");
    try {
      const note = notesByTicket[ticket.ticketId] ?? ticket.resolutionNote ?? "";
      await updateSupportTriageTicket(ticket.ticketId, {
        status: nextStatus,
        resolutionNote: note
      });
      setRefreshNonce((n) => n + 1);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to update ticket.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            AI Support Triage Queue
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Escalated student and staff queries automatically classified, prioritized, and snapshot-grounded by Gemini.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/support")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Open Support Assistant
          </button>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshNonce((n) => n + 1);
            }}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-500"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Open Queue</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">{summary.open}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">High / Urgent Open</p>
          <p className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">{summary.highPriorityOpen}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">In Progress</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">{summary.inProgress}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Resolved</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{summary.resolved}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <input
          type="text"
          value={filters.search}
          onChange={(e) => handleFilterChange("search", e.target.value)}
          placeholder="Search ticket #, user, summary..."
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <select
          value={filters.status}
          onChange={(e) => handleFilterChange("status", e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>Status: {opt}</option>
          ))}
        </select>
        <select
          value={filters.priority}
          onChange={(e) => handleFilterChange("priority", e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>Priority: {opt}</option>
          ))}
        </select>
        <select
          value={filters.category}
          onChange={(e) => handleFilterChange("category", e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>Category: {opt.replace(/_/g, " ")}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Ticket List */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Loading triage queue...
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            No support triage tickets match the selected filters.
          </div>
        ) : (
          tickets.map((ticket) => {
            const isExpanded = expandedId === ticket.ticketId;
            return (
              <div
                key={ticket.ticketId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        #{ticket.ticketCode}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${PRIORITY_BADGE[ticket.priority] || PRIORITY_BADGE.LOW}`}>
                        {ticket.priority}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[ticket.status] || STATUS_BADGE.OPEN}`}>
                        {ticket.status}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {ticket.targetQueue}
                      </span>
                      <span className="text-xs text-slate-400">
                        {ticket.userName || ticket.userId} ({ticket.userRole})
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      {ticket.triageSummary}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Original query: &ldquo;{ticket.userQuery}&rdquo;
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : ticket.ticketId)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {isExpanded ? "Hide Details" : "Inspect & Resolve"}
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                    {ticket.contextSnapshot && (
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                        <p className="mb-1 font-semibold text-slate-700 dark:text-slate-200">
                          Captured DB Context Snapshot
                        </p>
                        <pre className="overflow-x-auto text-[11px] text-slate-600 dark:text-slate-300">
                          {JSON.stringify(ticket.contextSnapshot, null, 2)}
                        </pre>
                      </div>
                    )}

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={notesByTicket[ticket.ticketId] ?? ticket.resolutionNote ?? ""}
                        onChange={(e) =>
                          setNotesByTicket((prev) => ({ ...prev, [ticket.ticketId]: e.target.value }))
                        }
                        placeholder="Add admin resolution note..."
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingId === ticket.ticketId || ticket.status === "IN_PROGRESS"}
                          onClick={() => handleStatusUpdate(ticket, "IN_PROGRESS")}
                          className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                        >
                          Mark In Progress
                        </button>
                        <button
                          type="button"
                          disabled={savingId === ticket.ticketId || ticket.status === "RESOLVED"}
                          onClick={() => handleStatusUpdate(ticket, "RESOLVED")}
                          className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Resolve Ticket
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
