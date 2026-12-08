import { Bell, Building2, Search, ShieldCheck } from "lucide-react";
import { useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";

export default function TopBar({
  searchQuery,
  onSearchChange,
  cooldownSec,
  dailyQuota,
  onNavigate,
  onSwitchPanel,
}) {
  const { previewMode, isSuperAdmin, activePanel } = useAuth();
  const { workspaces, activeWorkspace, switchWorkspace } = useWorkspace();
  const inputRef = useRef(null);
  const isAdminPanel = isSuperAdmin && activePanel === "super_admin";

  useEffect(() => {
    if (isAdminPanel) return undefined;
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAdminPanel]);

  return (
    <header
      className={`hidden lg:flex backdrop-blur px-6 py-4 items-center justify-between gap-4 shadow-[0_6px_24px_rgba(0,0,0,0.45)] z-10 ${
        isAdminPanel ? "bg-[#070c1c]/90" : "bg-[#0a0817]/90"
      }`}
    >
      {isAdminPanel ? (
        <div className="flex items-center gap-2.5 text-sm text-slate-300">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-950/75 text-cyan-200 font-medium shadow-sm">
            <ShieldCheck className="w-4 h-4 text-fuchsia-400" />
            <span>Platform Control Plane</span>
          </span>
        </div>
      ) : (
        <div className="relative flex-1 max-w-md min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search leads, campaigns, socials..."
            className="w-full soft-inset rounded-full pl-11 pr-16 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 bg-[#1c1638] px-2 py-0.5 rounded-md font-mono shadow-sm pointer-events-none">
            ⌘ K
          </span>
        </div>
      )}

      <div className="flex items-center gap-3">
        {!isAdminPanel && dailyQuota && (
          <div className="text-sm px-3.5 py-2 rounded-full bg-[#130f26] text-slate-300 shadow-md">
            Today:{" "}
            <span className="font-mono font-semibold text-emerald-400">
              {dailyQuota.whatsappUsed}
            </span>{" "}
            / {dailyQuota.whatsappLimit} WA
          </div>
        )}

        {previewMode && (
          <span className="text-xs px-3 py-1.5 rounded-full bg-amber-950/70 text-amber-300 font-medium shadow-md">
            Local Preview
          </span>
        )}

        {!isAdminPanel && cooldownSec > 0 && (
          <div className="inline-flex items-center gap-2 text-sm px-3.5 py-2 rounded-full bg-amber-950/70 text-amber-300 font-medium shadow-md">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span>Wait {cooldownSec}s</span>
          </div>
        )}

        {!isAdminPanel && (
          <button
            type="button"
            onClick={() => onNavigate("analytics")}
            title="Analytics"
            className="p-2.5 rounded-xl bg-[#130f26] text-slate-300 hover:text-white hover:bg-[#1a1533] shadow-md transition"
          >
            <Bell className="w-4 h-4" />
          </button>
        )}

        {isSuperAdmin && (
          <div
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 shadow-md ${
              isAdminPanel ? "bg-[#0d162d]" : "bg-[#16112c]"
            }`}
          >
            <ShieldCheck
              className={`w-4 h-4 shrink-0 ${
                isAdminPanel ? "text-cyan-400" : "text-violet-400"
              }`}
            />
            <select
              aria-label="Switch Panel"
              value={activePanel}
              onChange={(e) => onSwitchPanel(e.target.value)}
              className={`bg-transparent text-sm font-semibold focus:outline-none cursor-pointer ${
                isAdminPanel ? "text-cyan-200" : "text-violet-200"
              }`}
            >
              <option value="super_admin" className="bg-[#0b1326] text-white">
                Super Admin Panel
              </option>
              <option value="workspace" className="bg-[#0b1326] text-white">
                Workspace Panel
              </option>
            </select>
          </div>
        )}

        {!isAdminPanel && (
          <div className="flex items-center gap-2 bg-[#130f26] rounded-xl px-3.5 py-2 shadow-md">
            <Building2 className="w-4 h-4 text-violet-400 shrink-0" />
            <select
              aria-label="Select Workspace"
              value={activeWorkspace?._id || ""}
              onChange={(e) => switchWorkspace(e.target.value)}
              disabled={workspaces.length === 0}
              className="bg-transparent text-sm font-medium text-slate-200 focus:outline-none cursor-pointer max-w-[220px]"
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
      </div>
    </header>
  );
}
