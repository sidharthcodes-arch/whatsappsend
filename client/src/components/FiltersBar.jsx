import { Filter, Search } from "lucide-react";

export default function FiltersBar({
  filters,
  onChange,
  onReset,
  campaigns = [],
  areas,
  categories,
}) {
  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Filter className="w-4 h-4 text-violet-400" />
          <span>Filters</span>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.hideContacted}
              onChange={(e) =>
                onChange({ ...filters, hideContacted: e.target.checked })
              }
              className="w-4 h-4 rounded accent-violet-500 cursor-pointer"
            />
            <span>Hide Already Sent</span>
          </label>
          <button
            type="button"
            onClick={onReset}
            className="text-sm text-violet-400 hover:text-violet-300 font-medium hover:underline"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Campaign
          </label>
          <select
            value={filters.campaignId || ""}
            onChange={(e) =>
              onChange({ ...filters, campaignId: e.target.value })
            }
            className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="">All Campaigns</option>
            {campaigns.map((c) => (
              <option key={c._id} value={c._id} className="bg-[#0e0b1d]">
                {c.name} ({c.stats?.total ?? 0})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Area
          </label>
          <select
            value={filters.area}
            onChange={(e) => onChange({ ...filters, area: e.target.value })}
            className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="">All Areas</option>
            {areas.map(([a, count]) => (
              <option key={a} value={a} className="bg-[#0e0b1d]">
                {a} ({count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Type / Category
          </label>
          <select
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="">All Categories</option>
            {categories.map(([cat, count]) => (
              <option key={cat} value={cat} className="bg-[#0e0b1d]">
                {cat} ({count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            CRM Status
          </label>
          <select
            value={filters.status}
            onChange={(e) => onChange({ ...filters, status: e.target.value })}
            className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending Only</option>
            <option value="sent">Sent</option>
            <option value="replied">Replied</option>
            <option value="demo">Demo</option>
            <option value="won">Won</option>
            <option value="followup_due">Follow-Up Due</option>
            <option value="ignored">Ignored</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Website &amp; Socials
          </label>
          <select
            value={filters.websiteFilter}
            onChange={(e) =>
              onChange({ ...filters, websiteFilter: e.target.value })
            }
            className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="all">All Leads</option>
            <option value="no_website">No Real Website</option>
            <option value="has_website">Has Real Website</option>
            <option value="has_instagram">Has Instagram</option>
            <option value="has_facebook">Has Facebook</option>
            <option value="has_phone">Has Phone / WhatsApp</option>
            <option value="no_phone">No Phone · Social Only</option>
            <option value="no_web_no_social">No Website &amp; No Socials</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Max Reviews
          </label>
          <div className="flex items-center gap-2 soft-inset rounded-xl px-3 py-1.5">
            <input
              type="checkbox"
              checked={filters.maxReviewsEnabled}
              onChange={(e) =>
                onChange({ ...filters, maxReviewsEnabled: e.target.checked })
              }
              className="w-4 h-4 rounded accent-violet-500 cursor-pointer shrink-0"
            />
            <span className="text-xs text-slate-300 shrink-0">&le;</span>
            <input
              type="number"
              min={0}
              step={10}
              value={filters.maxReviewsLimit}
              onChange={(e) =>
                onChange({
                  ...filters,
                  maxReviewsLimit: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full min-w-0 bg-[#130f26] rounded-lg px-2 py-0.5 text-sm text-white font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Sort By
          </label>
          <select
            value={filters.sortOrder}
            onChange={(e) =>
              onChange({ ...filters, sortOrder: e.target.value })
            }
            className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="pending_first">Pending First</option>
            <option value="newest">Newest Added</option>
            <option value="reviews_asc">Fewest Reviews</option>
            <option value="reviews_desc">Most Reviews</option>
            <option value="rating_desc">Highest Rating</option>
          </select>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <label className="block text-xs text-slate-400 mb-1">
            Search
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Name, @ig, notes..."
              className="w-full soft-inset rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
