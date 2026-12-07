import {
  BarChart3,
  ChevronDown,
  Layers,
  LayoutDashboard,
  Megaphone,
  Send,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const MOBILE_NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "outreach", label: "Outreach", icon: Send },
  { id: "leads", label: "Leads", icon: Users },
  { id: "campaigns", label: "Campaigns", icon: Megaphone },
  { id: "settings", label: "Settings", icon: Settings },
];

export function MobileHeader({ activeView, onNavigate, cooldownSec }) {
  const { user, previewMode } = useAuth();
  const initial = (user?.name || "B").trim().charAt(0).toUpperCase();

  return (
    <header className="lg:hidden sticky top-0 z-30 bg-[#0a0817]/95 backdrop-blur px-4 py-3 flex items-center justify-between gap-2 shadow-[0_6px_24px_rgba(0,0,0,0.55)]">
      <button
        type="button"
        onClick={() => onNavigate("dashboard")}
        className="inline-flex items-center focus:outline-none min-w-0"
      >
        <img
          src="/logo.png"
          alt="Bigri Batta"
          className="h-9 sm:h-11 max-w-[165px] w-auto object-contain select-none"
        />
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        {previewMode && (
          <span className="hidden sm:inline text-xs px-2.5 py-1 rounded-full bg-amber-950/70 text-amber-300 shadow-sm">
            Preview
          </span>
        )}
        {cooldownSec > 0 && (
          <div className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-amber-950/80 text-amber-300 font-medium shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span>{cooldownSec}s</span>
          </div>
        )}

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

        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="flex items-center gap-1 p-1 rounded-full hover:bg-violet-950/50 transition"
          title="Profile & Settings"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-sm text-white shadow-md shadow-violet-950/60">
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
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0b0818]/95 backdrop-blur-lg px-2 pt-1.5 pb-2 grid grid-cols-5 gap-1 text-xs shadow-[0_-8px_28px_rgba(0,0,0,0.65)]">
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
