import {
  BarChart3,
  Building2,
  ChevronDown,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const WORKSPACE_NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "outreach", label: "Outreach", icon: Send },
  { id: "leads", label: "Leads", icon: Users, showCount: true },
  { id: "campaigns", label: "Campaigns", icon: Megaphone },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "templates", label: "Templates", icon: Layers },
  { id: "settings", label: "Settings", icon: Settings },
];

const ADMIN_NAV_ITEMS = [
  { id: "admin_dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "admin_workspaces", label: "Workspaces", icon: Building2 },
  { id: "admin_users", label: "Users", icon: Users },
  { id: "admin_credentials", label: "Credentials", icon: KeyRound },
  { id: "admin_settings", label: "Global Settings", icon: SlidersHorizontal },
];

export default function Sidebar({
  activePanel,
  activeView,
  onNavigate,
  leadCount,
}) {
  const { user, isSuperAdmin, logout } = useAuth();
  const initial = (user?.name || "B").trim().charAt(0).toUpperCase();
  const isAdminPanel = isSuperAdmin && activePanel === "super_admin";
  const navItems = isAdminPanel ? ADMIN_NAV_ITEMS : WORKSPACE_NAV_ITEMS;
  const homeView = isAdminPanel ? "admin_dashboard" : "dashboard";
  const profileTargetView = isAdminPanel ? "admin_settings" : "settings";

  return (
    <aside className="hidden lg:flex sidebar-glow w-64 flex-col justify-between shrink-0 sticky top-0 h-screen z-20">
      <div className="p-5 space-y-6">
        <div className="px-1 pt-1 space-y-2">
          <button
            type="button"
            onClick={() => onNavigate(homeView)}
            className="inline-flex items-center focus:outline-none"
          >
            <img
              src="/logo.png"
              alt="Bigri Batta"
              className="w-52 h-auto object-contain select-none"
            />
          </button>
          {isAdminPanel && (
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-sky-950/80 text-cyan-300 shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-fuchsia-400" />
              <span>Super Admin</span>
            </div>
          )}
        </div>

        <nav className="space-y-1.5 text-[15px]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl font-medium transition text-left ${
                  active
                    ? "nav-active"
                    : isAdminPanel
                      ? "text-slate-400 hover:text-white hover:bg-sky-950/40"
                      : "text-slate-400 hover:text-white hover:bg-violet-950/40"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.showCount && leadCount > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded-md bg-violet-950/90 text-violet-300 shadow-sm font-mono">
                    {leadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 bg-black/25 shadow-[0_-4px_20px_rgba(0,0,0,0.35)] space-y-2">
        <button
          type="button"
          onClick={() => onNavigate(profileTargetView)}
          className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition text-left ${
            isAdminPanel ? "hover:bg-sky-950/40" : "hover:bg-violet-950/40"
          }`}
        >
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-base text-white shrink-0 shadow-md ${
              isAdminPanel
                ? "bg-gradient-to-br from-cyan-500 via-indigo-600 to-fuchsia-600 shadow-sky-950/60"
                : "bg-gradient-to-br from-violet-600 to-indigo-600 shadow-violet-950/60"
            }`}
          >
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white truncate">
              {user?.name || "User"}
            </div>
            <div className="text-xs text-slate-400 truncate">
              {user?.email || ""}
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        </button>

        {isAdminPanel && (
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#130f26] hover:bg-rose-950/60 text-slate-300 hover:text-rose-200 text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        )}
      </div>
    </aside>
  );
}
