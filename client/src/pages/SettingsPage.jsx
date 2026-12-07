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
        className="glass-card rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div>
          <h3 className="text-base font-semibold text-white">
            Workspace Settings
          </h3>
          <p className="text-xs text-slate-400">
            Signed in as {user?.name} ({user?.email})
            {previewMode ? " · Local Preview Mode" : ""}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">
              Workspace Name
            </label>
            <input
              type="text"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Daily WhatsApp Limit
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Cooldown (seconds)
            </label>
            <input
              type="number"
              min={5}
              max={300}
              value={cooldownSec}
              onChange={(e) => setCooldownSec(e.target.value)}
              className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Default Max Reviews
            </label>
            <input
              type="number"
              min={0}
              value={defaultMaxReviews}
              onChange={(e) => setDefaultMaxReviews(e.target.value)}
              className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition"
          >
            Save Settings
          </button>
          <button
            type="button"
            onClick={onClearAllLeads}
            className="px-4 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-800/60 text-rose-300 text-xs font-semibold transition"
          >
            Delete Workspace Leads
          </button>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 rounded-xl bg-[#130f26] hover:bg-violet-950/60 border border-violet-900/60 text-slate-300 text-xs font-semibold transition"
          >
            Sign Out
          </button>
        </div>
      </form>

      <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <h3 className="text-base font-semibold text-white">Workspaces</h3>

        <div className="space-y-2">
          {workspaces.map((ws) => (
            <button
              key={ws._id}
              type="button"
              onClick={() => switchWorkspace(ws._id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left text-xs transition ${
                ws._id === activeWorkspace?._id
                  ? "bg-violet-950/60 border-violet-500 text-white"
                  : "bg-[#090714] border-violet-950/70 text-slate-300 hover:border-violet-700"
              }`}
            >
              <span className="font-semibold">{ws.name}</span>
              <span className="text-[11px] text-slate-400">
                {ws._id === activeWorkspace?._id ? "Active" : "Switch"}
              </span>
            </button>
          ))}
        </div>

        <form
          onSubmit={handleCreateWorkspace}
          className="pt-3 border-t border-violet-950/70 flex gap-2"
        >
          <input
            type="text"
            value={newWsName}
            onChange={(e) => setNewWsName(e.target.value)}
            placeholder="New workspace name..."
            className="flex-1 bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition shrink-0"
          >
            + Create
          </button>
        </form>
      </div>
    </div>
  );
}
