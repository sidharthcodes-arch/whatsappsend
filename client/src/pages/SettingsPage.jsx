import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";

export default function SettingsPage({ onToast, onClearAllLeads }) {
  const { user, logout, previewMode } = useAuth();
  const {
    workspaces,
    activeWorkspace,
    switchWorkspace,
    createWorkspace,
    updateWorkspaceSettings,
  } = useWorkspace();

  const [wsName, setWsName] = useState(activeWorkspace?.name || "");
  const [dailyLimit, setDailyLimit] = useState(
    activeWorkspace?.settings?.dailyWhatsAppLimit ?? 15,
  );
  const [cooldownSec, setCooldownSec] = useState(
    activeWorkspace?.settings?.cooldownSec ?? 35,
  );
  const [defaultMaxReviews, setDefaultMaxReviews] = useState(
    activeWorkspace?.settings?.defaultMaxReviews ?? 200,
  );
  const [newWsName, setNewWsName] = useState("");

  useEffect(() => {
    setWsName(activeWorkspace?.name || "");
    setDailyLimit(activeWorkspace?.settings?.dailyWhatsAppLimit ?? 15);
    setCooldownSec(activeWorkspace?.settings?.cooldownSec ?? 35);
    setDefaultMaxReviews(activeWorkspace?.settings?.defaultMaxReviews ?? 200);
  }, [activeWorkspace]);

  async function handleSave(e) {
    e.preventDefault();
    if (!activeWorkspace) return;
    await updateWorkspaceSettings(activeWorkspace._id, {
      name: wsName.trim() || activeWorkspace.name,
      settings: {
        dailyWhatsAppLimit: Number(dailyLimit) || 15,
        cooldownSec: Number(cooldownSec) || 35,
        defaultMaxReviews: Number(defaultMaxReviews) || 200,
      },
    });
    onToast("Workspace settings saved");
  }

  async function handleCreateWorkspace(e) {
    e.preventDefault();
    if (!newWsName.trim()) return;
    await createWorkspace(newWsName.trim());
    setNewWsName("");
    onToast("Created and switched workspace");
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <form
        onSubmit={handleSave}
        className="glass-card rounded-2xl p-5 space-y-4"
      >
        <div>
          <h3 className="text-lg font-semibold text-white">
            Workspace Settings
          </h3>
          <p className="text-xs sm:text-sm text-slate-400">
            Signed in as {user?.name} ({user?.email})
            {previewMode ? " · Local Preview Mode" : ""}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">
              Workspace Name
            </label>
            <input
              type="text"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Daily WhatsApp Limit
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Cooldown (seconds)
            </label>
            <input
              type="number"
              min={5}
              max={300}
              value={cooldownSec}
              onChange={(e) => setCooldownSec(e.target.value)}
              className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Default Max Reviews
            </label>
            <input
              type="number"
              min={0}
              value={defaultMaxReviews}
              onChange={(e) => setDefaultMaxReviews(e.target.value)}
              className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-md transition"
          >
            Save Settings
          </button>
          <button
            type="button"
            onClick={onClearAllLeads}
            className="px-4 py-2.5 rounded-xl bg-rose-950/80 hover:bg-rose-900/80 text-rose-300 text-sm font-semibold shadow-md transition"
          >
            Delete Workspace Leads
          </button>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2.5 rounded-xl bg-[#16112c] hover:bg-violet-950/60 text-slate-200 text-sm font-semibold shadow-md transition"
          >
            Sign Out
          </button>
        </div>
      </form>

      <div className="glass-card rounded-2xl p-5 space-y-4">
        <h3 className="text-lg font-semibold text-white">Workspaces</h3>

        <div className="space-y-2.5">
          {workspaces.map((ws) => (
            <button
              key={ws._id}
              type="button"
              onClick={() => switchWorkspace(ws._id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm transition ${
                ws._id === activeWorkspace?._id
                  ? "bg-violet-950/70 text-white shadow-[0_0_20px_rgba(124,58,237,0.28)]"
                  : "soft-tile text-slate-300 hover:bg-[#14102b]"
              }`}
            >
              <span className="font-semibold">{ws.name}</span>
              <span className="text-xs text-violet-300">
                {ws._id === activeWorkspace?._id ? "Active" : "Switch"}
              </span>
            </button>
          ))}
        </div>

        <form
          onSubmit={handleCreateWorkspace}
          className="pt-3 flex gap-2.5"
        >
          <input
            type="text"
            value={newWsName}
            onChange={(e) => setNewWsName(e.target.value)}
            placeholder="New workspace name..."
            className="flex-1 soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold shadow-md transition shrink-0"
          >
            + Create
          </button>
        </form>
      </div>
    </div>
  );
}
