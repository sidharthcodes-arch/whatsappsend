import {
  BarChart3,
  ChevronDown,
  FileText,
  Home,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const MOBILE_NAV = [
  { id: "outreach", label: "Outreach", icon: Home },
  { id: "leads", label: "Leads", icon: Users },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "templates", label: "Templates", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings },
];

export function MobileHeader({ onNavigate, cooldownSec }) {
  const { user, previewMode } = useAuth();
  const initial = (user?.name || "B").trim().charAt(0).toUpperCase();

  return (
    <header className="lg:hidden sticky top-0 z-30 border-b border-violet-950/70 bg-[#0a0817]/95 backdrop-blur px-4 py-3 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => onNavigate("outreach")}
        className="inline-flex items-center focus:outline-none"
      >
        <img
          src="/logo.png"
          alt="Bigri Batta"
          className="h-10 sm:h-11 max-w-[200px] w-auto object-contain select-none"
        />
      </button>

      <div className="flex items-center gap-2">
        {previewMode && (
          <span className="text-[10px] px-2 py-1 rounded-full bg-amber-950/70 border border-amber-800/60 text-amber-300">
            Preview
          </span>
        )}
        {cooldownSec > 0 && (
          <div className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-amber-950/80 border border-amber-700/60 text-amber-300 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span>{cooldownSec}s</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="flex items-center gap-1 p-1 pr-1.5 rounded-full hover:bg-violet-950/50 transition"
          title="Profile & Settings"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-sm text-white shadow-md shadow-violet-950/60">
            {initial}
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>
    </header>
  );
}

export function MobileBottomNav({ activeView, onNavigate }) {
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0b0818]/95 backdrop-blur-lg border-t border-violet-950/80 px-2 pt-1.5 pb-2 grid grid-cols-5 gap-1 text-[11px]">
      {MOBILE_NAV.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg transition ${
              active ? "text-violet-400" : "text-slate-400"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
            <span
              className={`absolute -bottom-1.5 w-10 h-0.5 rounded-full bg-violet-500 transition-opacity ${
                active ? "opacity-100" : "opacity-0"
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
