import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Megaphone,
  MessageSquare,
  Send,
  Sparkles,
  TrendingUp,
  UploadCloud,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";

function buildLast7DaysSeries(weeklyActivity = []) {
  const map = new Map(weeklyActivity.map((d) => [d.date, d.count]));
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString(undefined, { weekday: "short" });
    days.push({ date: key, label, count: map.get(key) || 0 });
  }
  return days;
}

function formatShortTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export default function DashboardPage({
  leads,
  campaigns,
  overview,
  onNavigate,
  onOpenPendingLeads,
  onOpenFollowupsDue,
  onOpenCampaign,
}) {
  const { user } = useAuth();
  const { activeWorkspace } = useWorkspace();

  const funnel = overview?.funnel || {
    total: leads.length,
    pending: leads.filter((l) => l.status === "pending").length,
    sent: leads.filter((l) => l.status === "sent").length,
    replied: leads.filter((l) => l.status === "replied").length,
    demo: leads.filter((l) => l.status === "demo").length,
    won: leads.filter((l) => l.status === "won").length,
    ignored: leads.filter((l) => l.status === "ignored").length,
    contacted: leads.filter((l) => l.status !== "pending").length,
  };

  const channels = overview?.channels || {
    noWebsite: leads.filter((l) => !l.socials?.website).length,
    hasWebsite: leads.filter((l) => Boolean(l.socials?.website)).length,
    hasInstagram: leads.filter((l) => Boolean(l.socials?.instagram)).length,
    hasFacebook: leads.filter((l) => Boolean(l.socials?.facebook)).length,
  };

  const quota = overview?.dailyQuota || {
    whatsappUsed: 0,
    whatsappLimit: activeWorkspace?.settings?.dailyWhatsAppLimit || 15,
  };

  const activeCampaigns = campaigns.filter(
    (c) => (c.status || "active") === "active",
  );
  const pausedOrDoneCount = campaigns.length - activeCampaigns.length;

  const contactedPct =
    funnel.total > 0 ? Math.round((funnel.contacted / funnel.total) * 100) : 0;
  const engagedCount = funnel.replied + funnel.demo + funnel.won;
  const replyRatePct =
    funnel.contacted > 0
      ? Math.round((engagedCount / funnel.contacted) * 100)
      : 0;

  const quotaPct = Math.min(
    100,
    Math.round((quota.whatsappUsed / Math.max(1, quota.whatsappLimit)) * 100),
  );
  const remainingToday = Math.max(0, quota.whatsappLimit - quota.whatsappUsed);

  const now = Date.now();
  const followupsDueCount = leads.filter(
    (l) =>
      l.nextFollowupAt &&
      new Date(l.nextFollowupAt).getTime() <= now &&
      l.status !== "won" &&
      l.status !== "ignored",
  ).length;

  const last7Days = buildLast7DaysSeries(overview?.weeklyActivity || []);
  const maxDayCount = Math.max(1, ...last7Days.map((d) => d.count));

  const recentlyContacted = [...leads]
    .filter((l) => l.lastContactedAt)
    .sort(
      (a, b) =>
        new Date(b.lastContactedAt).getTime() -
        new Date(a.lastContactedAt).getTime(),
    )
    .slice(0, 5);

  const funnelStages = [
    { label: "Pending", count: funnel.pending, bar: "bg-slate-600", dot: "bg-slate-400" },
    { label: "Sent", count: funnel.sent, bar: "bg-emerald-500", dot: "bg-emerald-400" },
    { label: "Replied", count: funnel.replied, bar: "bg-sky-500", dot: "bg-sky-400" },
    { label: "Demo", count: funnel.demo, bar: "bg-violet-500", dot: "bg-violet-400" },
    { label: "Won", count: funnel.won, bar: "bg-amber-400", dot: "bg-amber-400" },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-60"
          style={{
            background:
              "radial-gradient(circle at 90% 15%, rgba(124,58,237,0.22), transparent 45%)",
          }}
        />
        <div className="relative space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-violet-950/90 text-violet-300 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{activeWorkspace?.name || "Workspace"} Overview</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Welcome back, {user?.name || "Founder"}
          </h2>
          <p className="text-sm text-slate-300">
            {funnel.pending > 0
              ? `You have ${funnel.pending} uncontacted leads waiting and ${remainingToday} WhatsApp sends left in today's safe quota.`
              : "Import a new scraped CSV batch to keep your outreach pipeline moving."}
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("outreach")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#181331] hover:bg-[#221b44] text-violet-200 text-sm font-semibold shadow-md transition"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Import CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenPendingLeads}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-950/70 transition"
          >
            <Send className="w-4 h-4" />
            <span>Start Outreach ({funnel.pending})</span>
          </button>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300 font-medium">
              Leads Contacted
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-950/80 flex items-center justify-center text-emerald-400 shadow-md">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold text-white">
            {funnel.contacted}
          </div>
          <div className="text-xs sm:text-sm text-emerald-400 font-medium">
            {contactedPct}% of {funnel.total} total leads
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPendingLeads}
          className="glass-card hover:-translate-y-0.5 rounded-2xl p-5 space-y-2.5 text-left transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300 font-medium">
              Yet to Contact
            </span>
            <div className="w-9 h-9 rounded-xl bg-violet-950/80 flex items-center justify-center text-violet-300 shadow-md">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold text-white">
            {funnel.pending}
          </div>
          <div className="text-xs sm:text-sm text-violet-300 inline-flex items-center gap-1 font-medium">
            <span>Ready in queue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("campaigns")}
          className="glass-card hover:-translate-y-0.5 rounded-2xl p-5 space-y-2.5 text-left transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300 font-medium">
              Active Campaigns
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-950/80 flex items-center justify-center text-indigo-300 shadow-md">
              <Megaphone className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold text-white">
            {activeCampaigns.length}
          </div>
          <div className="text-xs sm:text-sm text-slate-400">
            {campaigns.length} total
            {pausedOrDoneCount > 0 ? ` · ${pausedOrDoneCount} paused/done` : ""}
          </div>
        </button>

        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300 font-medium">
              Replies &amp; Deals
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-950/80 flex items-center justify-center text-sky-400 shadow-md">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold text-white">
            {engagedCount}
          </div>
          <div className="text-xs sm:text-sm text-sky-400 font-medium">
            {replyRatePct}% response rate · {funnel.won} won
          </div>
        </div>
      </div>

      {/* Middle Row: 7-Day Activity & Funnel + Daily Quota & Follow-Ups */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 glass-card rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-400" />
              <h3 className="text-base font-semibold text-white">
                Outreach Activity (Last 7 Days)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("analytics")}
              className="text-sm text-violet-300 hover:underline font-medium"
            >
              Full Analytics →
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2.5 items-end h-36 pt-2">
            {last7Days.map((day) => {
              const barHeightPct = Math.max(
                day.count > 0 ? 16 : 6,
                Math.round((day.count / maxDayCount) * 100),
              );
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="text-xs font-mono text-slate-300">
                    {day.count > 0 ? day.count : ""}
                  </span>
                  <div className="w-full max-w-[38px] flex-1 flex items-end soft-inset rounded-xl p-1">
                    <div
                      className={`w-full rounded-lg transition-all ${
                        day.count > 0
                          ? "bg-gradient-to-t from-violet-600 to-indigo-400 shadow-md"
                          : "bg-slate-800/50"
                      }`}
                      style={{ height: `${barHeightPct}%` }}
                      title={`${day.date}: ${day.count} outreach touches`}
                    />
                  </div>
                  <span className="text-xs text-slate-400">{day.label}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-white">Pipeline Funnel</span>
              <span className="text-slate-400">{funnel.total} total leads</span>
            </div>

            <div className="h-3 w-full rounded-full soft-inset overflow-hidden flex">
              {funnel.total > 0 &&
                funnelStages.map((s) => {
                  const w = (s.count / funnel.total) * 100;
                  if (w <= 0) return null;
                  return (
                    <div
                      key={s.label}
                      className={`${s.bar} h-full transition-all`}
                      style={{ width: `${w}%` }}
                      title={`${s.label}: ${s.count}`}
                    />
                  );
                })}
            </div>

            <div className="flex flex-wrap gap-4 text-xs sm:text-sm text-slate-300">
              {funnelStages.map((s) => (
                <div key={s.label} className="inline-flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                  <span className="text-slate-400">{s.label}:</span>
                  <span className="font-mono font-semibold text-white">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 space-y-4">
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                <h3 className="text-base font-semibold text-white">
                  Daily WhatsApp Safety Quota
                </h3>
              </div>
              <span className="text-sm font-mono font-semibold text-slate-200">
                {quota.whatsappUsed} / {quota.whatsappLimit}
              </span>
            </div>

            <div className="h-3 w-full rounded-full soft-inset overflow-hidden">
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

            <div className="flex items-center justify-between text-xs sm:text-sm text-slate-400">
              <span>
                {remainingToday > 0
                  ? `${remainingToday} safe sends remaining today`
                  : "Daily WhatsApp limit reached — switch to IG/FB"}
              </span>
              <button
                type="button"
                onClick={() => onNavigate("settings")}
                className="text-violet-300 hover:underline font-medium shrink-0 ml-2"
              >
                Adjust
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenFollowupsDue}
            className="w-full glass-card hover:-translate-y-0.5 rounded-2xl p-5 flex items-center justify-between gap-3 text-left transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-950/80 flex items-center justify-center text-amber-300 shrink-0 shadow-md">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  Follow-Ups Due
                </div>
                <div className="text-xs sm:text-sm text-slate-400">
                  {followupsDueCount > 0
                    ? `${followupsDueCount} leads ready for a follow-up bump`
                    : "No overdue follow-ups right now"}
                </div>
              </div>
            </div>
            <span className="text-2xl font-bold font-mono text-amber-300">
              {followupsDueCount}
            </span>
          </button>

          <div className="glass-card rounded-2xl p-4 grid grid-cols-2 gap-3 text-sm">
            <div className="soft-tile rounded-xl p-3.5">
              <div className="text-xs text-slate-400">No Real Website</div>
              <div className="text-xl font-bold text-violet-300 mt-1">
                {channels.noWebsite}
              </div>
            </div>
            <div className="soft-tile rounded-xl p-3.5">
              <div className="text-xs text-slate-400">Has Website</div>
              <div className="text-xl font-bold text-sky-300 mt-1">
                {channels.hasWebsite}
              </div>
            </div>
            <div className="soft-tile rounded-xl p-3.5">
              <div className="text-xs text-slate-400">Instagram</div>
              <div className="text-xl font-bold text-pink-400 mt-1">
                {channels.hasInstagram}
              </div>
            </div>
            <div className="soft-tile rounded-xl p-3.5">
              <div className="text-xs text-slate-400">Facebook</div>
              <div className="text-xl font-bold text-blue-400 mt-1">
                {channels.hasFacebook}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Active Campaigns + Recently Contacted */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 glass-card rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">
              Active Campaigns ({activeCampaigns.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("campaigns")}
              className="text-sm text-violet-300 hover:underline font-medium"
            >
              Manage Campaigns →
            </button>
          </div>

          {activeCampaigns.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              No active campaigns yet. Import a CSV or create a campaign.
            </div>
          ) : (
            <div className="space-y-3">
              {activeCampaigns.slice(0, 5).map((c) => {
                const s = c.stats || { total: 0, pending: 0, sent: 0, replied: 0 };
                const done = Math.max(0, s.total - s.pending);
                const pct = s.total > 0 ? Math.round((done / s.total) * 100) : 0;
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => onOpenCampaign(c._id)}
                    className="w-full soft-tile hover:bg-[#14102b] rounded-xl p-3.5 text-left space-y-2 transition"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="min-w-0">
                        <span className="font-semibold text-white truncate block">
                          {c.name}
                        </span>
                        <span className="text-xs text-slate-400">
                          {c.area || "General"}
                          {c.niche ? ` · ${c.niche}` : ""}
                        </span>
                      </div>
                      <span className="font-mono text-violet-300 shrink-0 font-semibold">
                        {done}/{s.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full soft-inset overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-emerald-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 glass-card rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">
              Recently Contacted
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("leads")}
              className="text-sm text-violet-300 hover:underline font-medium"
            >
              All Leads →
            </button>
          </div>

          {recentlyContacted.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              No outreach logged yet. Send your first message to see recent
              activity here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentlyContacted.map((lead) => (
                <div
                  key={lead._id}
                  className="soft-tile rounded-xl px-3.5 py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">
                      {lead.businessName}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {lead.area || "General"}
                      {lead.category ? ` · ${lead.category}` : ""}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block text-xs px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 shadow-sm capitalize">
                      {lead.status}
                    </span>
                    <div className="text-xs text-slate-500 mt-1">
                      {formatShortTime(lead.lastContactedAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
