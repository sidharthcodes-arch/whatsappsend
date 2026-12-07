export default function AnalyticsPage({ overview, onSelectArea }) {
  const funnel = overview?.funnel || {
    total: 0,
    pending: 0,
    sent: 0,
    replied: 0,
    demo: 0,
    won: 0,
    contacted: 0,
  };
  const channels = overview?.channels || {
    noWebsite: 0,
    hasWebsite: 0,
    hasInstagram: 0,
    hasFacebook: 0,
  };
  const quota = overview?.dailyQuota || { whatsappUsed: 0, whatsappLimit: 15 };
  const areas = overview?.areas || [];
  const categories = overview?.categories || [];

  const cards = [
    ["Total Leads", funnel.total, "text-white"],
    ["Contacted", funnel.contacted, "text-emerald-400"],
    ["Replied / Demo", funnel.replied + funnel.demo, "text-sky-400"],
    ["No Real Website", channels.noWebsite, "text-violet-300"],
    ["Instagram Profiles", channels.hasInstagram, "text-pink-400"],
    ["Facebook Pages", channels.hasFacebook, "text-blue-400"],
  ];

  const quotaPct = Math.min(
    100,
    Math.round((quota.whatsappUsed / Math.max(1, quota.whatsappLimit)) * 100),
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {cards.map(([label, val, color]) => (
          <div key={label} className="glass-card rounded-2xl p-4">
            <div className="text-xs text-slate-400">{label}</div>
            <div className={`text-2xl font-bold mt-1 ${color}`}>{val}</div>
          </div>
        ))}
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-white">
            Daily WhatsApp Safety Quota
          </span>
          <span className="font-mono text-slate-300">
            {quota.whatsappUsed} / {quota.whatsappLimit} sent today
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#090714] overflow-hidden">
          <div
            className={`h-full transition-all ${
              quotaPct >= 100
                ? "bg-rose-500"
                : quotaPct >= 75
                  ? "bg-amber-400"
                  : "bg-gradient-to-r from-violet-500 to-emerald-400"
            }`}
            style={{ width: `${quotaPct}%` }}
          />
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Areas Covered
          </h3>
          <p className="text-xs text-slate-400">
            Click an area to jump directly to its leads.
          </p>
        </div>

        {areas.length === 0 ? (
          <div className="text-xs text-slate-500">No areas loaded yet.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {areas.map((a) => (
              <button
                key={a.area}
                type="button"
                onClick={() => onSelectArea(a.area)}
                className="bg-[#090714] hover:border-violet-600 border border-violet-950/70 rounded-xl p-3.5 text-left space-y-2 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white truncate pr-2">
                    {a.area}
                  </span>
                  <span className="font-mono text-violet-300 font-bold">
                    {a.total}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-[#17122b] text-slate-300">
                    Pending: {a.pending}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300">
                    Sent: {a.sent}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-sky-950/70 text-sky-300">
                    Replied: {a.replied}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white mb-3">
          Top Categories
        </h3>
        {categories.length === 0 ? (
          <div className="text-xs text-slate-500">No categories yet.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {categories.map((c) => (
              <div
                key={c.category}
                className="flex items-center justify-between bg-[#090714] border border-violet-950/70 rounded-xl px-3.5 py-2.5"
              >
                <span className="truncate pr-2 text-slate-200">
                  {c.category}
                </span>
                <span className="font-mono text-violet-300 font-semibold">
                  {c.count}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
