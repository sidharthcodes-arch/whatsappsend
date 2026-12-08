import {
  Activity,
  ArrowRight,
  Building2,
  Database,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";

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

export default function AdminDashboardPage({
  overview,
  loading,
  onRefresh,
  onNavigate,
}) {
  const stats = overview?.stats || {
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    superAdminCount: 0,
    totalWorkspaces: 0,
    activeWorkspaces: 0,
    suspendedWorkspaces: 0,
    totalLeads: 0,
    totalCampaigns: 0,
    totalOutreachAllTime: 0,
    outreachToday: 0,
  };

  const recentWorkspaces = overview?.recentWorkspaces || [];
  const recentUsers = overview?.recentUsers || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-slate-400">
          Platform-wide metrics across all tenant workspaces and user accounts.
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0d162d] hover:bg-sky-950/60 text-slate-200 text-xs sm:text-sm font-semibold shadow-md transition disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Total Workspaces</span>
            <Building2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-bold text-white font-mono">
            {stats.totalWorkspaces}
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="text-emerald-400 font-medium">
              {stats.activeWorkspaces} active
            </span>
            {stats.suspendedWorkspaces > 0 && (
              <span className="text-rose-400 font-medium">
                · {stats.suspendedWorkspaces} suspended
              </span>
            )}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Registered Users</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-3xl font-bold text-white font-mono">
            {stats.totalUsers}
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="text-emerald-400 font-medium">
              {stats.activeUsers} active
            </span>
            {stats.inactiveUsers > 0 && (
              <span className="text-amber-400 font-medium">
                · {stats.inactiveUsers} deactivated
              </span>
            )}
            <span className="text-fuchsia-300">
              · {stats.superAdminCount} admin
            </span>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Platform Leads</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold text-white font-mono">
            {stats.totalLeads.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400">
            Across {stats.totalCampaigns} campaigns
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Outreach Activity</span>
            <Activity className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold text-white font-mono">
            {stats.outreachToday}
          </div>
          <div className="text-xs text-slate-400">
            Sent today (UTC) · {stats.totalOutreachAllTime.toLocaleString()} all-time
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-white">
              Recent Workspaces
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("admin_workspaces")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition"
            >
              <span>Manage All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentWorkspaces.length === 0 ? (
            <div className="soft-tile rounded-xl p-4 text-sm text-slate-400">
              No workspaces created yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentWorkspaces.map((ws) => (
                <div
                  key={ws._id}
                  className="soft-tile rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white truncate">
                        {ws.name}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          ws.status === "suspended"
                            ? "bg-rose-950/80 text-rose-300"
                            : "bg-emerald-950/80 text-emerald-300"
                        }`}
                      >
                        {ws.status === "suspended" ? "Suspended" : "Active"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      Owner: {ws.owner?.name || "Unknown"} ({ws.owner?.email || "—"})
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono text-slate-200">
                      {ws.leadCount} leads
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formatShortDate(ws.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-white">Recent Users</h3>
            <button
              type="button"
              onClick={() => onNavigate("admin_users")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition"
            >
              <span>Manage All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentUsers.length === 0 ? (
            <div className="soft-tile rounded-xl p-4 text-sm text-slate-400">
              No users registered yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentUsers.map((u) => (
                <div
                  key={u._id}
                  className="soft-tile rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-white truncate">
                        {u.name}
                      </span>
                      {u.platformRole === "super_admin" && (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-fuchsia-950/80 text-fuchsia-300 font-medium">
                          <ShieldCheck className="w-3 h-3" />
                          Super Admin
                        </span>
                      )}
                      {u.isActive === false && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-950/80 text-rose-300 font-medium">
                          Deactivated
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      {u.email}
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 shrink-0">
                    {formatShortDate(u.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
