import { AlertTriangle, RefreshCw, Sparkles, Square } from "lucide-react";
import { useState } from "react";

const PROVIDER_LABELS = {
  brave: "Brave",
  serper: "Serper",
  serpapi: "SerpApi",
};

export default function SocialEnrichBar({
  quotas,
  igLaunchMode,
  onIgLaunchModeChange,
  enrichProgress,
  uncheckedMissingCount,
  totalMissingCount,
  selectedCount = 0,
  selectedMissingCount = 0,
  onClearSelection,
  onStartEnrich,
  onStopEnrich,
  previewMode,
}) {
  const [forceRecheck, setForceRecheck] = useState(false);

  const running = Boolean(enrichProgress?.running);
  const providerList = Object.values(quotas?.providers || {}).filter(
    (p) => p.configured,
  );
  const hasActiveSearchProvider = providerList.some(
    (p) => p.enabled && !p.disabled && (p.remaining === null || p.remaining > 0),
  );
  const warningProviders = providerList.filter((p) => {
    if (p.disabled || (p.enabled && p.remaining === 0)) return true;
    if (p.limit > 0 && p.usedCount >= Math.floor(p.limit * 0.8)) return true;
    return false;
  });

  const hasSelection = selectedCount > 0;
  const targetCount = hasSelection
    ? selectedMissingCount
    : forceRecheck
      ? totalMissingCount
      : uncheckedMissingCount;
  const pct =
    enrichProgress?.total > 0
      ? Math.min(
          100,
          Math.round((enrichProgress.checked / enrichProgress.total) * 100),
        )
      : 0;

  return (
    <div className="glass-card rounded-2xl p-4 space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {running ? (
            <button
              type="button"
              onClick={onStopEnrich}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900/80 text-rose-200 text-sm font-semibold shadow-md transition"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop Scan</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={previewMode || targetCount === 0}
              onClick={() => onStartEnrich({ force: forceRecheck })}
              title={
                previewMode
                  ? "Connect MongoDB backend to run live enrichment"
                  : targetCount === 0
                    ? hasSelection
                      ? "Selected leads already have Instagram and Facebook"
                      : "All matching leads already have socials or were checked"
                    : hasSelection
                      ? "Scan websites & configured search APIs for selected leads"
                      : "Scan websites & configured search APIs for IG/FB handles"
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-45 text-white text-sm font-semibold shadow-md transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {hasSelection
                  ? `Auto-Find Selected (${targetCount})`
                  : `Auto-Find IG / FB (${targetCount})`}
              </span>
            </button>
          )}

          {hasSelection ? (
            <button
              type="button"
              disabled={running}
              onClick={onClearSelection}
              className="text-xs px-3 py-1.5 rounded-xl bg-[#130f26] hover:bg-violet-950/60 text-slate-300 font-medium transition disabled:opacity-45"
            >
              Clear selection ({selectedCount})
            </button>
          ) : (
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                disabled={running}
                checked={forceRecheck}
                onChange={(e) => setForceRecheck(e.target.checked)}
                className="w-4 h-4 rounded accent-violet-500 cursor-pointer"
              />
              <span>Re-check scanned ({totalMissingCount})</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {providerList.length === 0 ? (
              <span className="text-xs px-2.5 py-1 rounded-full bg-[#130f26] text-slate-300 shadow-sm">
                Website Crawl Only ($0)
              </span>
            ) : (
              providerList.map((p) => {
                const isDead = p.disabled || !p.enabled || p.remaining === 0;
                const isWarn =
                  !isDead &&
                  p.limit > 0 &&
                  p.usedCount >= Math.floor(p.limit * 0.8);
                const badgeClass = isDead
                  ? "bg-rose-950/80 text-rose-300"
                  : isWarn
                    ? "bg-amber-950/80 text-amber-300"
                    : "bg-[#130f26] text-slate-300";

                return (
                  <span
                    key={p.provider}
                    className={`text-xs px-2.5 py-1 rounded-full font-medium shadow-sm ${badgeClass}`}
                    title={`Period: ${p.usedCount}/${p.limit || "∞"} · Today: ${p.dailyUsedCount}/${p.dailyLimit || "∞"}`}
                  >
                    {PROVIDER_LABELS[p.provider] || p.provider}:{" "}
                    {!p.enabled
                      ? "off"
                      : p.disabled
                        ? "exhausted"
                        : p.remaining === null
                          ? "unlimited"
                          : `${p.remaining} left`}
                  </span>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">IG click:</span>
            <select
              aria-label="Instagram Open Mode"
              value={igLaunchMode}
              onChange={(e) => onIgLaunchModeChange(e.target.value)}
              className="bg-[#130f26] text-xs rounded-xl px-2.5 py-1.5 text-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            >
              <option value="profile">Profile (Follow + DM)</option>
              <option value="dm">Direct DM (ig.me)</option>
            </select>
          </div>
        </div>
      </div>

      {running && enrichProgress && (
        <div className="soft-tile rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-200">
            <span className="inline-flex items-center gap-2 font-medium">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-violet-400" />
              <span>
                Scanning {enrichProgress.checked} / {enrichProgress.total} leads
                · Found {enrichProgress.foundIg} IG, {enrichProgress.foundFb} FB
              </span>
            </span>
            <span className="font-mono text-violet-300">{pct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#0a0817] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {!hasActiveSearchProvider && providerList.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-amber-200 bg-amber-950/60 rounded-xl px-3 py-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Search API quotas are paused or exhausted. Auto-Find will still scan
            business websites ($0), and you can use <strong>Find IG</strong> /{" "}
            <strong>Find FB</strong> links anytime.
          </span>
        </div>
      )}

      {hasActiveSearchProvider && warningProviders.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-amber-200 bg-amber-950/55 rounded-xl px-3 py-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Quota alert:{" "}
            {warningProviders
              .map(
                (p) =>
                  `${PROVIDER_LABELS[p.provider] || p.provider} (${p.usedCount}/${p.limit || "∞"})`,
              )
              .join(", ")}
            .
          </span>
        </div>
      )}
    </div>
  );
}
