import {
  BarChart3,
  ChevronDown,
  Layers,
  Megaphone,
  Send,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { id: "outreach", label: "Outreach", icon: Send },
  { id: "leads", label: "Leads", icon: Users, showCount: true },
  { id: "campaigns", label: "Campaigns", icon: Megaphone },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "templates", label: "Templates", icon: Layers },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ activeView, onNavigate, leadCount }) {
  const { user } = useAuth();
  const initial = (user?.name || "B").trim().charAt(0).toUpperCase();

  return (
    <aside className="hidden lg:flex sidebar-glow w-64 border-r border-violet-950/70 flex-col justify-between shrink-0 sticky top-0 h-screen">
      <div className="p-5 space-y-6">
        <div className="px-1 pt-1">
          <button
            type="button"
            onClick={() => onNavigate("outreach")}
            className="inline-flex items-center focus:outline-none"
          >
            <img
              src="/logo.png"
              alt="Bigri Batta"
              className="w-52 h-auto object-contain select-none"
            />
          </button>
        </div>

        <nav className="space-y-1.5 text-sm">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl font-medium transition text-left ${
                  active
                    ? "nav-active"
                    : "text-slate-400 hover:text-white hover:bg-violet-950/40"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.showCount && leadCount > 0 && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-violet-950 text-violet-300 border border-violet-800/50 font-mono">
                    {leadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-violet-950/70 bg-black/20">
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-violet-950/40 transition text-left"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-sm text-white shrink-0">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white truncate">
              {user?.name || "User"}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {user?.email || ""}
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        </button>
      </div>
    </aside>
  );
}
