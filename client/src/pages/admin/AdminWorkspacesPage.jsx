import {
  Ban,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

function formatShortDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function AdminWorkspacesPage({
  workspaces,
  loading,
  onRefresh,
  onUpdateWorkspace,
  onDeleteWorkspace,
  onOpenInWorkspacePanel,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspaces.filter((ws) => {
      const status = ws.status || "active";
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (!q) return true;
      const hay =
        `${ws.name} ${ws.slug} ${ws.owner?.name || ""} ${ws.owner?.email || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [workspaces, search, statusFilter]);

  async function handleToggleStatus(ws) {
    const nextStatus = ws.status === "suspended" ? "active" : "suspended";
    setBusyId(ws._id);
    try {
      await onUpdateWorkspace(ws._id, { status: nextStatus });
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(ws) {
    const confirmed = window.confirm(
      `Delete workspace "${ws.name}"?\n\nThis permanently deletes its ${ws.leadCount} leads, ${ws.campaignCount} campaigns, templates, and outreach logs.`,
    );
    if (!confirmed) return;
    setBusyId(ws._id);
    try {
      await onDeleteWorkspace(ws._id);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workspace name, slug, or owner..."
            className="w-full soft-inset rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#0d162d] text-sm rounded-xl px-3.5 py-2.5 text-slate-200 shadow-md focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <option value="all">All Statuses ({workspaces.length})</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0d162d] hover:bg-sky-950/60 text-slate-200 text-sm font-semibold shadow-md transition disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
          No workspaces match your filters.
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map((ws) => {
              const isSuspended = ws.status === "suspended";
              const isBusy = busyId === ws._id;
              return (
                <div key={ws._id} className="glass-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-white truncate">
                        {ws.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        Owner: {ws.owner?.name || "Unknown"} ({ws.owner?.email || "—"})
                      </div>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium shrink-0 ${
                        isSuspended
                          ? "bg-rose-950/80 text-rose-300"
                          : "bg-emerald-950/80 text-emerald-300"
                      }`}
                    >
                      {isSuspended ? "Suspended" : "Active"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="soft-tile rounded-xl p-2">
                      <div className="text-[11px] text-slate-400">Leads</div>
                      <div className="text-sm font-mono font-semibold text-white">
                        {ws.leadCount}
                      </div>
                    </div>
                    <div className="soft-tile rounded-xl p-2">
                      <div className="text-[11px] text-slate-400">Campaigns</div>
                      <div className="text-sm font-mono font-semibold text-white">
                        {ws.campaignCount}
                      </div>
                    </div>
                    <div className="soft-tile rounded-xl p-2">
                      <div className="text-[11px] text-slate-400">Outreach</div>
                      <div className="text-sm font-mono font-semibold text-white">
                        {ws.outreachCount}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenInWorkspacePanel(ws._id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900/70 text-cyan-200 text-xs font-semibold transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleStatus(ws)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition disabled:opacity-50 ${
                        isSuspended
                          ? "bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-200"
                          : "bg-amber-950/70 hover:bg-amber-900/70 text-amber-200"
                      }`}
                    >
                      {isSuspended ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Ban className="w-3.5 h-3.5" />
                      )}
                      <span>{isSuspended ? "Activate" : "Suspend"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(ws)}
                      className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 text-xs font-semibold transition disabled:opacity-50"
                      title="Delete Workspace"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#081022]/90 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Workspace</th>
                    <th className="px-5 py-3.5">Owner</th>
                    <th className="px-5 py-3.5 text-right">Members</th>
                    <th className="px-5 py-3.5 text-right">Leads</th>
                    <th className="px-5 py-3.5 text-right">Outreach</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Created</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((ws) => {
                    const isSuspended = ws.status === "suspended";
                    const isBusy = busyId === ws._id;
                    return (
                      <tr
                        key={ws._id}
                        className="hover:bg-sky-950/20 transition"
                      >
                        <td className="px-5 py-4">
                          <div className="font-semibold text-white">
                            {ws.name}
                          </div>
                          <div className="text-xs text-slate-500 font-mono">
                            {ws.slug}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-slate-200">
                            {ws.owner?.name || "Unknown"}
                          </div>
                          <div className="text-xs text-slate-400">
                            {ws.owner?.email || "—"}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-slate-300">
                          {ws.memberCount}
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-slate-200">
                          {ws.leadCount}
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-slate-300">
                          {ws.outreachCount}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                              isSuspended
                                ? "bg-rose-950/80 text-rose-300"
                                : "bg-emerald-950/80 text-emerald-300"
                            }`}
                          >
                            {isSuspended ? "Suspended" : "Active"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-400">
                          {formatShortDate(ws.createdAt)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenInWorkspacePanel(ws._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-950/70 hover:bg-sky-900/70 text-cyan-200 text-xs font-semibold transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleStatus(ws)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50 ${
                                isSuspended
                                  ? "bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-200"
                                  : "bg-amber-950/70 hover:bg-amber-900/70 text-amber-200"
                              }`}
                            >
                              {isSuspended ? "Activate" : "Suspend"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(ws)}
                              className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 transition disabled:opacity-50"
                              title="Delete Workspace"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
