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
    <header className="hidden lg:flex border-b border-violet-950/70 bg-[#0a0817]/90 backdrop-blur px-6 py-3.5 items-center justify-between gap-4">
      <div className="relative flex-1 max-w-md min-w-[220px]">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search leads, campaigns, socials..."
          className="w-full bg-[#130f26] border border-violet-900/50 rounded-full pl-10 pr-14 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 transition"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 bg-[#1c1638] border border-violet-900/50 px-1.5 py-0.5 rounded font-mono pointer-events-none">
          ⌘ K
        </span>
      </div>

      <div className="flex items-center gap-3">
        {dailyQuota && (
          <div className="text-xs px-3 py-1.5 rounded-full bg-[#130f26] border border-violet-900/60 text-slate-300">
            Today:{" "}
            <span className="font-mono font-semibold text-emerald-400">
              {dailyQuota.whatsappUsed}
            </span>{" "}
            / {dailyQuota.whatsappLimit} WA
          </div>
        )}

        {previewMode && (
          <span className="text-xs px-3 py-1.5 rounded-full bg-amber-950/70 border border-amber-700/60 text-amber-300 font-medium">
            Local Preview (DB Not Connected)
          </span>
        )}

        {cooldownSec > 0 && (
          <div className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-amber-950/70 border border-amber-700/60 text-amber-300 font-medium">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span>Wait {cooldownSec}s before next send</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onNavigate("analytics")}
          title="Analytics"
          className="p-2 rounded-xl bg-[#130f26] border border-violet-900/50 text-slate-300 hover:text-white hover:border-violet-600 transition"
        >
          <Bell className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 bg-[#130f26] border border-violet-900/50 rounded-xl px-2.5 py-1.5">
          <Building2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
          <select
            value={activeWorkspace?._id || ""}
            onChange={(e) => switchWorkspace(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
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
