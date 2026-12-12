import {
  ArrowDown,
  ArrowUp,
  BellRing,
  CheckCircle2,
  KeyRound,
  Mail,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";

const PROVIDER_META = {
  brave: {
    title: "Brave Search API",
    subtitle: "1,000/mo free tier · recommended cap 900/mo",
    limitLabel: "Monthly Limit",
  },
  serper: {
    title: "Serper.dev (Google Search)",
    subtitle: "2,500 one-time free credits · recommended cap 2,400 lifetime",
    limitLabel: "Lifetime Limit",
  },
  serpapi: {
    title: "SerpApi (Google Search)",
    subtitle: "250/mo free tier · recommended cap 230/mo",
    limitLabel: "Monthly Limit",
  },
};

function buildDraftFromCredentials(credentials) {
  const providers = {};
  for (const name of ["brave", "serper", "serpapi", "resend"]) {
    const p = credentials?.providers?.[name] || {};
    providers[name] = {
      enabled: Boolean(p.enabled),
      hasKey: Boolean(p.hasKey),
      keyMask: p.keyMask || "",
      apiKeyInput: "",
      clearKey: false,
      periodLimit: p.periodLimit ?? (name === "brave" ? 900 : name === "serper" ? 2400 : 230),
      quota: p.quota || null,
    };
  }
  return {
    providers,
    providerOrder: credentials?.providerOrder || ["brave", "serper", "serpapi"],
    dailyEnrichLimit: credentials?.dailyEnrichLimit ?? 50,
    alertEmail: credentials?.alerts?.alertEmail || "",
    fromEmail:
      credentials?.alerts?.fromEmail || "Bigri Batta <onboarding@resend.dev>",
  };
}

function MeterBar({ used, limit }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const barColor =
    pct >= 100
      ? "bg-rose-500"
      : pct >= 80
        ? "bg-amber-400"
        : "bg-gradient-to-r from-cyan-500 to-indigo-500";
  return (
    <div className="w-full h-2 rounded-full bg-[#060b18] overflow-hidden">
      <div
        className={`h-full rounded-full transition-all ${barColor}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function AdminCredentialsPage({
  credentials,
  loading,
  onRefresh,
  onSave,
  onSendTestAlert,
}) {
  const [draft, setDraft] = useState(() =>
    buildDraftFromCredentials(credentials),
  );
  const [saving, setSaving] = useState(false);
  const [testingAlert, setTestingAlert] = useState(false);

  useEffect(() => {
    setDraft(buildDraftFromCredentials(credentials));
  }, [credentials]);

  function updateProviderField(name, patch) {
    setDraft((prev) => ({
      ...prev,
      providers: {
        ...prev.providers,
        [name]: { ...prev.providers[name], ...patch },
      },
    }));
  }

  function moveProviderOrder(idx, dir) {
    const target = idx + dir;
    setDraft((prev) => {
      if (target < 0 || target >= prev.providerOrder.length) return prev;
      const next = [...prev.providerOrder];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, providerOrder: next };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const providersPayload = {};
      for (const name of ["brave", "serper", "serpapi", "resend"]) {
        const entry = draft.providers[name];
        providersPayload[name] = {
          enabled: entry.enabled,
          ...(entry.apiKeyInput.trim()
            ? { apiKey: entry.apiKeyInput.trim() }
            : {}),
          ...(entry.clearKey ? { clearKey: true } : {}),
          ...(name !== "resend"
            ? { periodLimit: Math.max(0, Number(entry.periodLimit) || 0) }
            : {}),
        };
      }

      await onSave({
        providers: providersPayload,
        providerOrder: draft.providerOrder,
        dailyEnrichLimit: Math.max(0, Number(draft.dailyEnrichLimit) || 0),
        alerts: {
          alertEmail: draft.alertEmail.trim(),
          fromEmail: draft.fromEmail.trim(),
        },
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTestAlert() {
    setTestingAlert(true);
    try {
      await onSendTestAlert();
    } finally {
      setTestingAlert(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-slate-400">
          API keys are encrypted at rest in MongoDB and masked on read. Website
          HTML Crawl remains free and active even without search keys.
        </p>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0d162d] hover:bg-sky-950/60 text-slate-200 text-xs sm:text-sm font-semibold shadow-md transition disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
          />
          <span>Refresh Quotas</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {["brave", "serper", "serpapi"].map((name) => {
          const meta = PROVIDER_META[name];
          const entry = draft.providers[name];
          const quota = entry.quota;
          const isExhausted = Boolean(quota?.disabled);
          const hasStoredKey = entry.hasKey && !entry.clearKey;

          return (
            <div
              key={name}
              className="glass-card rounded-2xl p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      {meta.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {meta.subtitle}
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={entry.enabled}
                      disabled={!hasStoredKey && !entry.apiKeyInput.trim()}
                      onChange={(e) =>
                        updateProviderField(name, { enabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-cyan-500 rounded cursor-pointer disabled:opacity-40"
                    />
                    <span className="text-slate-300">Enabled</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {isExhausted ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-950/80 text-rose-300 font-medium">
                      Exhausted &amp; Auto-Disabled
                    </span>
                  ) : hasStoredKey ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-300 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      Key Saved ({entry.keyMask})
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-[#0d162d] text-slate-400 font-medium">
                      Not Configured
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    {hasStoredKey ? "Replace API Key" : "API Key"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={entry.apiKeyInput}
                      onChange={(e) =>
                        updateProviderField(name, {
                          apiKeyInput: e.target.value,
                          clearKey: false,
                          ...(e.target.value.trim() && !hasStoredKey
                            ? { enabled: true }
                            : {}),
                        })
                      }
                      placeholder={
                        hasStoredKey
                          ? "Leave blank to keep existing key"
                          : "Paste API key..."
                      }
                      className="flex-1 min-w-0 soft-inset rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                    />
                    {hasStoredKey && (
                      <button
                        type="button"
                        onClick={() =>
                          updateProviderField(name, {
                            clearKey: true,
                            apiKeyInput: "",
                            enabled: false,
                          })
                        }
                        title="Clear Saved Key"
                        className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 text-xs font-semibold transition shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    {meta.limitLabel} (0 = no period cap)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={entry.periodLimit}
                    onChange={(e) =>
                      updateProviderField(name, {
                        periodLimit: e.target.value,
                      })
                    }
                    className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                  />
                </div>
              </div>

              {quota && (
                <div className="soft-tile rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Usage ({quota.periodKey})
                    </span>
                    <span className="font-mono text-slate-200">
                      {quota.usedCount} / {quota.limit || "∞"}
                    </span>
                  </div>
                  <MeterBar used={quota.usedCount} limit={quota.limit} />
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Today: {quota.dailyUsedCount} / {quota.dailyLimit || "∞"}
                    </span>
                    {quota.lastError && (
                      <span
                        className="text-rose-400 truncate max-w-[160px]"
                        title={quota.lastError}
                      >
                        {quota.lastError}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-950/70 text-cyan-300">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                Waterfall Priority &amp; Daily Pacing
              </h3>
              <p className="text-xs text-slate-400">
                Website HTML Crawl always runs first ($0), then configured
                providers in this order.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {draft.providerOrder.map((pName, idx) => (
              <div
                key={pName}
                className="soft-tile rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-[#0d162d] text-cyan-300">
                    #{idx + 1}
                  </span>
                  <span className="text-sm font-medium text-white capitalize">
                    {PROVIDER_META[pName]?.title || pName}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveProviderOrder(idx, -1)}
                    className="p-1.5 rounded-lg bg-[#0d162d] text-slate-300 hover:text-white disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draft.providerOrder.length - 1}
                    onClick={() => moveProviderOrder(idx, 1)}
                    className="p-1.5 rounded-lg bg-[#0d162d] text-slate-300 hover:text-white disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Daily Search API Cap per Provider (0 = unlimited up to period cap)
            </label>
            <input
              type="number"
              min={0}
              value={draft.dailyEnrichLimit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  dailyEnrichLimit: e.target.value,
                }))
              }
              className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-fuchsia-950/70 text-fuchsia-300">
                <BellRing className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">
                  Quota Alert Email (Resend)
                </h3>
                <p className="text-xs text-slate-400">
                  Sends 80% warnings and a one-time alert when Serper credits
                  exhaust.
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={draft.providers.resend.enabled}
                disabled={
                  !(
                    draft.providers.resend.hasKey &&
                    !draft.providers.resend.clearKey
                  ) && !draft.providers.resend.apiKeyInput.trim()
                }
                onChange={(e) =>
                  updateProviderField("resend", { enabled: e.target.checked })
                }
                className="h-4 w-4 accent-cyan-500 rounded cursor-pointer disabled:opacity-40"
              />
              <span className="text-slate-300">Enabled</span>
            </label>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Resend API Key{" "}
              {draft.providers.resend.hasKey && !draft.providers.resend.clearKey
                ? `(Saved: ${draft.providers.resend.keyMask})`
                : ""}
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={draft.providers.resend.apiKeyInput}
                onChange={(e) =>
                  updateProviderField("resend", {
                    apiKeyInput: e.target.value,
                    clearKey: false,
                    ...(e.target.value.trim() &&
                    !(
                      draft.providers.resend.hasKey &&
                      !draft.providers.resend.clearKey
                    )
                      ? { enabled: true }
                      : {}),
                  })
                }
                placeholder={
                  draft.providers.resend.hasKey &&
                  !draft.providers.resend.clearKey
                    ? "Leave blank to keep existing key"
                    : "re_..."
                }
                className="flex-1 min-w-0 soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              />
              {draft.providers.resend.hasKey &&
                !draft.providers.resend.clearKey && (
                  <button
                    type="button"
                    onClick={() =>
                      updateProviderField("resend", {
                        clearKey: true,
                        apiKeyInput: "",
                        enabled: false,
                      })
                    }
                    title="Clear Resend Key"
                    className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 text-xs font-semibold transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Alert Recipient Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={draft.alertEmail}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      alertEmail: e.target.value,
                    }))
                  }
                  placeholder="you@domain.com"
                  className="w-full soft-inset rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                From Email
              </label>
              <input
                type="text"
                value={draft.fromEmail}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, fromEmail: e.target.value }))
                }
                placeholder="Bigri Batta <onboarding@resend.dev>"
                className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={testingAlert || loading}
              onClick={handleTestAlert}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0d162d] hover:bg-sky-950/60 text-cyan-200 text-xs sm:text-sm font-semibold shadow-md transition disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {testingAlert ? "Sending Test..." : "Send Test Alert"}
              </span>
            </button>

            <button
              type="submit"
              disabled={saving || loading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-fuchsia-600 hover:from-cyan-500 hover:to-fuchsia-500 text-white text-sm font-semibold shadow-md transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Credentials"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
