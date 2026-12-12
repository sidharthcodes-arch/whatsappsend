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
import { useWorkspace } from "../context/WorkspaceContext";

const MOBILE_WORKSPACE_NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "outreach", label: "Outreach", icon: Send },
  { id: "leads", label: "Leads", icon: Users },
  { id: "campaigns", label: "Campaigns", icon: Megaphone },
  { id: "settings", label: "Settings", icon: Settings },
];

const MOBILE_ADMIN_NAV = [
  { id: "admin_dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "admin_workspaces", label: "Workspaces", icon: Building2 },
  { id: "admin_users", label: "Users", icon: Users },
  { id: "admin_credentials", label: "Credentials", icon: KeyRound },
  { id: "admin_settings", label: "Settings", icon: SlidersHorizontal },
];

export function MobileHeader({
  activePanel,
  activeView,
  onNavigate,
  onSwitchPanel,
  cooldownSec,
}) {
  const { user, previewMode, isSuperAdmin, logout } = useAuth();
  const { workspaces, activeWorkspace, switchWorkspace } = useWorkspace();
  const initial = (user?.name || "B").trim().charAt(0).toUpperCase();
  const isAdminPanel = isSuperAdmin && activePanel === "super_admin";

  return (
    <header
      className={`lg:hidden sticky top-0 z-30 backdrop-blur px-4 py-3 space-y-2 shadow-[0_6px_24px_rgba(0,0,0,0.55)] ${
        isAdminPanel ? "bg-[#070c1c]/95" : "bg-[#0a0817]/95"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            onNavigate(isAdminPanel ? "admin_dashboard" : "dashboard")
          }
          className="inline-flex items-center focus:outline-none min-w-0"
        >
          <img
            src="/logo.png"
            alt="Bigri Batta"
            className="h-9 sm:h-11 max-w-[155px] w-auto object-contain select-none"
          />
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {previewMode && (
            <span className="hidden sm:inline text-xs px-2.5 py-1 rounded-full bg-amber-950/70 text-amber-300 shadow-sm">
              Preview
            </span>
          )}
          {!isAdminPanel && cooldownSec > 0 && (
            <div className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-amber-950/80 text-amber-300 font-medium shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span>{cooldownSec}s</span>
            </div>
          )}

          {isSuperAdmin && (
            <div
              className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 shadow-sm ${
                isAdminPanel ? "bg-[#0d162d]" : "bg-[#16112c]"
              }`}
            >
              <ShieldCheck
                className={`w-3.5 h-3.5 shrink-0 ${
                  isAdminPanel ? "text-cyan-400" : "text-violet-400"
                }`}
              />
              <select
                aria-label="Switch Panel"
                value={activePanel}
                onChange={(e) => onSwitchPanel(e.target.value)}
                className={`bg-transparent text-xs font-semibold focus:outline-none cursor-pointer ${
                  isAdminPanel ? "text-cyan-200" : "text-violet-200"
                }`}
              >
                <option value="super_admin" className="bg-[#0b1326] text-white">
                  Super Admin
                </option>
                <option value="workspace" className="bg-[#0b1326] text-white">
                  Workspace
                </option>
              </select>
            </div>
          )}

          {!isAdminPanel && (
            <>
              <button
                type="button"
                onClick={() => onNavigate("analytics")}
                title="Analytics"
                className={`p-2 rounded-xl transition ${
                  activeView === "analytics"
                    ? "bg-violet-600 text-white shadow-md"
                    : "bg-[#130f26] text-slate-300 hover:text-white"
                }`}
              >
                <BarChart3 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate("templates")}
                title="Templates"
                className={`p-2 rounded-xl transition ${
                  activeView === "templates"
                    ? "bg-violet-600 text-white shadow-md"
                    : "bg-[#130f26] text-slate-300 hover:text-white"
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>
            </>
          )}

          {isAdminPanel && (
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="p-2 rounded-xl bg-[#130f26] text-slate-300 hover:text-rose-300 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onNavigate(isAdminPanel ? "admin_settings" : "settings")
            }
            className="flex items-center gap-1 p-1 rounded-full hover:bg-violet-950/50 transition"
            title="Profile & Settings"
          >
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-bold text-sm text-white shadow-md ${
                isAdminPanel
                  ? "bg-gradient-to-br from-cyan-500 via-indigo-600 to-fuchsia-600 shadow-sky-950/60"
                  : "bg-gradient-to-br from-violet-600 to-indigo-600 shadow-violet-950/60"
              }`}
            >
              {initial}
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>

      {isSuperAdmin && !isAdminPanel && (
        <div className="flex items-center gap-2 bg-[#130f26] rounded-xl px-3 py-1.5 shadow-sm">
          <Building2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
          <select
            aria-label="Select Workspace"
            value={activeWorkspace?._id || ""}
            onChange={(e) => switchWorkspace(e.target.value)}
            disabled={workspaces.length === 0}
            className="w-full bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
          >
            {workspaces.length === 0 ? (
              <option value="" className="bg-[#130f26]">
                No workspaces
              </option>
            ) : (
              workspaces.map((ws) => (
                <option key={ws._id} value={ws._id} className="bg-[#130f26]">
                  {ws.name}
                  {ws.status === "suspended" ? " (Suspended)" : ""}
                </option>
              ))
            )}
          </select>
        </div>
      )}
    </header>
  );
}

export function MobileBottomNav({ activePanel, activeView, onNavigate }) {
  const { isSuperAdmin } = useAuth();
  const isAdminPanel = isSuperAdmin && activePanel === "super_admin";
  const items = isAdminPanel ? MOBILE_ADMIN_NAV : MOBILE_WORKSPACE_NAV;

  return (
    <nav
      className={`lg:hidden fixed bottom-0 inset-x-0 z-40 backdrop-blur-lg px-2 pt-1.5 pb-2 grid grid-cols-5 ${
        isAdminPanel ? "bg-[#070c1c]/95" : "bg-[#0b0818]/95"
      } gap-1 text-xs shadow-[0_-8px_28px_rgba(0,0,0,0.65)]`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg transition ${
              active
                ? isAdminPanel
                  ? "text-cyan-400"
                  : "text-violet-400"
                : "text-slate-400"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
            <span
              className={`absolute -bottom-1.5 w-10 h-0.5 rounded-full transition-opacity ${
                isAdminPanel ? "bg-cyan-400" : "bg-violet-500"
              } ${active ? "opacity-100" : "opacity-0"}`}
            />
          </button>
        );
      })}
    </nav>
  );
}
