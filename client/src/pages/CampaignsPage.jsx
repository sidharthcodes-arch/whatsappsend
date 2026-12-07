import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

export default function CampaignsPage({
  campaigns,
  onCreateCampaign,
  onDeleteCampaign,
  onOpenCampaignLeads,
}) {
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [niche, setNiche] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      await onCreateCampaign({
        name: name.trim(),
        area: area.trim() || name.trim(),
        niche: niche.trim(),
      });
      setName("");
      setArea("");
      setNiche("");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleCreate}
        className="glass-card rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Campaign Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Siliguri - Cafes"
            className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Area / City
          </label>
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="e.g. Siliguri"
            className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Niche / Category
          </label>
          <input
            type="text"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder="e.g. Cafes, Salons..."
            className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
          />
        </div>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold transition"
        >
          <Plus className="w-4 h-4" />
          <span>{creating ? "Creating..." : "New Campaign"}</span>
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {campaigns.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
            No campaigns yet. Create one above or import a CSV in Outreach.
          </div>
        ) : (
          campaigns.map((c) => {
            const s = c.stats || {
              total: 0,
              pending: 0,
              sent: 0,
              replied: 0,
              won: 0,
            };
            const contacted = Math.max(0, s.total - s.pending);
            const pct = s.total > 0 ? Math.round((contacted / s.total) * 100) : 0;

            return (
              <div
                key={c._id}
                className="glass-card rounded-2xl p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{c.name}</h3>
                      <p className="text-[11px] text-slate-400">
                        {c.area || "General"}
                        {c.niche ? ` · ${c.niche}` : ""}
                      </p>
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-950/80 text-violet-300 border border-violet-800/50 font-mono">
                      {s.total} leads
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Outreach Progress</span>
                      <span className="font-mono text-slate-200">
                        {contacted}/{s.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#090714] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] pt-1">
                    <span className="px-2 py-0.5 rounded bg-[#17122b] text-slate-300">
                      Pending: {s.pending}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300">
                      Sent: {s.sent}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-sky-950/70 text-sky-300">
                      Replied: {s.replied}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-950/70 text-amber-300">
                      Won: {s.won}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-violet-950/60 text-xs">
                  <button
                    type="button"
                    onClick={() => onOpenCampaignLeads(c.area || c.name)}
                    className="text-violet-300 hover:underline font-medium"
                  >
                    Open Leads →
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCampaign(c._id, c.name)}
                    className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
