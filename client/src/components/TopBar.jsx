import { Bell, Building2, Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";

export default function TopBar({
  searchQuery,
  onSearchChange,
  cooldownSec,
  dailyQuota,
  onNavigate,
}) {
  const { previewMode } = useAuth();
  const { workspaces, activeWorkspace, switchWorkspace } = useWorkspace();
  const inputRef = useRef(null);

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="hidden lg:flex bg-[#0a0817]/90 backdrop-blur px-6 py-4 items-center justify-between gap-4 shadow-[0_6px_24px_rgba(0,0,0,0.45)] z-10">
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

      <div className="flex items-center gap-3">
        {dailyQuota && (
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

        {cooldownSec > 0 && (
          <div className="inline-flex items-center gap-2 text-sm px-3.5 py-2 rounded-full bg-amber-950/70 text-amber-300 font-medium shadow-md">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span>Wait {cooldownSec}s</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onNavigate("analytics")}
          title="Analytics"
          className="p-2.5 rounded-xl bg-[#130f26] text-slate-300 hover:text-white hover:bg-[#1a1533] shadow-md transition"
        >
          <Bell className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 bg-[#130f26] rounded-xl px-3.5 py-2 shadow-md">
          <Building2 className="w-4 h-4 text-violet-400 shrink-0" />
          <select
            value={activeWorkspace?._id || ""}
            onChange={(e) => switchWorkspace(e.target.value)}
            className="bg-transparent text-sm font-medium text-slate-200 focus:outline-none cursor-pointer"
          >
            {workspaces.map((ws) => (
              <option key={ws._id} value={ws._id} className="bg-[#130f26]">
                {ws.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
