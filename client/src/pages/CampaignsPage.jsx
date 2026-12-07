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
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="glass-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-end"
      >
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">
            Campaign Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Siliguri - Cafes"
            className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">
            Area / City
          </label>
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="e.g. Siliguri"
            className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">
            Niche / Category
          </label>
          <input
            type="text"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder="e.g. Cafes, Salons..."
            className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          />
        </div>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-950/60 transition"
        >
          <Plus className="w-4 h-4" />
          <span>{creating ? "Creating..." : "New Campaign"}</span>
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {campaigns.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 glass-card rounded-2xl p-10 text-center text-sm text-slate-400">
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
                className="glass-card rounded-2xl p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white">{c.name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {c.area || "General"}
                        {c.niche ? ` · ${c.niche}` : ""}
                      </p>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-violet-950/80 text-violet-300 shadow-sm font-mono">
                      {s.total} leads
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Outreach Progress</span>
                      <span className="font-mono text-slate-200 font-semibold">
                        {contacted}/{s.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full soft-inset overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs pt-1">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#17122b] text-slate-300 shadow-sm">
                      Pending: {s.pending}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-950/70 text-emerald-300 shadow-sm">
                      Sent: {s.sent}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-sky-950/70 text-sky-300 shadow-sm">
                      Replied: {s.replied}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-amber-950/70 text-amber-300 shadow-sm">
                      Won: {s.won}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 text-sm">
                  <button
                    type="button"
                    onClick={() => onOpenCampaignLeads(c._id)}
                    className="text-violet-300 hover:underline font-medium"
                  >
                    Open Leads →
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCampaign(c._id, c.name)}
                    className="inline-flex items-center gap-1.5 text-rose-400 hover:text-rose-300 text-xs font-medium"
                  >
                    <Trash2 className="w-4 h-4" />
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
