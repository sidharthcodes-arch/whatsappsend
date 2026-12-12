const {
  ProviderCredentials,
  SEARCH_PROVIDERS,
  CREDENTIAL_PROVIDERS,
} = require("../models/ProviderCredentials.model");
const { ApiQuotaUsage } = require("../models/ApiQuotaUsage.model");
const { ApiError } = require("../utils/asyncHandler");
const {
  encryptSecret,
  decryptSecret,
  maskSecret,
} = require("../utils/cryptoConfig");

const DEFAULT_LIMITS = {
  brave: 900,
  serper: 2400,
  serpapi: 230,
};

function getTodayUtcKey() {
  return new Date().toISOString().slice(0, 10);
}

function getPeriodKey(provider) {
  if (provider === "serper") return "lifetime";
  return new Date().toISOString().slice(0, 7);
}

async function getCredentialsDoc() {
  return ProviderCredentials.findOneAndUpdate(
    { key: "credentials" },
    {
      $setOnInsert: {
        key: "credentials",
        providerOrder: ["brave", "serper", "serpapi"],
        dailyEnrichLimit: 50,
        alerts: {
          alertEmail: "",
          fromEmail: "Bigri Batta <onboarding@resend.dev>",
        },
      },
    },
    { upsert: true, new: true, lean: true },
  );
}

function normalizeProviderOrder(order) {
  const incoming = Array.isArray(order) ? order : [];
  const valid = incoming.filter((p) => SEARCH_PROVIDERS.includes(p));
  const deduped = [...new Set(valid)];
  for (const p of SEARCH_PROVIDERS) {
    if (!deduped.includes(p)) deduped.push(p);
  }
  return deduped;
}

async function getQuotaMetersForDoc(credDoc) {
  const todayUtc = getTodayUtcKey();
  const dailyLimit = Math.max(0, Number(credDoc?.dailyEnrichLimit ?? 50));
  const queries = SEARCH_PROVIDERS.map((provider) => ({
    provider,
    periodKey: getPeriodKey(provider),
  }));

  const usageDocs = await ApiQuotaUsage.find({ $or: queries }).lean();
  const usageMap = new Map(usageDocs.map((u) => [u.provider, u]));

  const providers = {};
  for (const provider of SEARCH_PROVIDERS) {
    const entry = credDoc?.providers?.[provider] || {};
    const usage = usageMap.get(provider);
    const limit = Math.max(
      0,
      Number(entry.periodLimit ?? DEFAULT_LIMITS[provider]),
    );
    const usedCount = Number(usage?.usedCount || 0);
    const dailyUsedCount =
      usage?.dailyDate === todayUtc ? Number(usage?.dailyUsedCount || 0) : 0;
    const configured = Boolean(entry.encryptedApiKey);
    const enabled = Boolean(entry.enabled) && configured;
    const periodRemaining =
      limit > 0 ? Math.max(0, limit - usedCount) : Number.MAX_SAFE_INTEGER;
    const dailyRemaining =
      dailyLimit > 0
        ? Math.max(0, dailyLimit - dailyUsedCount)
        : Number.MAX_SAFE_INTEGER;
    const disabled = Boolean(usage?.disabled);
    const remaining =
      enabled && !disabled
        ? Math.min(periodRemaining, dailyRemaining)
        : 0;

    providers[provider] = {
      provider,
      periodKey: getPeriodKey(provider),
      periodType: provider === "serper" ? "lifetime" : "monthly",
      configured,
      enabled,
      disabled,
      usedCount,
      limit,
      periodRemaining: limit > 0 ? Math.max(0, limit - usedCount) : null,
      dailyUsedCount,
      dailyLimit,
      remaining: remaining === Number.MAX_SAFE_INTEGER ? null : remaining,
      lastUsedAt: usage?.lastUsedAt || null,
      lastError: usage?.lastError || "",
      warningEmailSentAt: usage?.warningEmailSentAt || null,
      exhaustedEmailSentAt: usage?.exhaustedEmailSentAt || null,
    };
  }

  return {
    dailyLimit,
    providerOrder: normalizeProviderOrder(credDoc?.providerOrder),
    providers,
    websiteCrawlAlwaysAvailable: true,
  };
}

async function getMaskedCredentials() {
  const doc = await getCredentialsDoc();
  const quotas = await getQuotaMetersForDoc(doc);

  const providers = {};
  for (const name of CREDENTIAL_PROVIDERS) {
    const entry = doc.providers?.[name] || {};
    providers[name] = {
      enabled: Boolean(entry.enabled),
      hasKey: Boolean(entry.encryptedApiKey),
      keyMask: entry.keyMask || "",
      ...(SEARCH_PROVIDERS.includes(name)
        ? {
            periodLimit: Number(
              entry.periodLimit ?? DEFAULT_LIMITS[name] ?? 0,
            ),
            quota: quotas.providers[name],
          }
        : {}),
    };
  }

  return {
    providers,
    providerOrder: normalizeProviderOrder(doc.providerOrder),
    dailyEnrichLimit: Math.max(0, Number(doc.dailyEnrichLimit ?? 50)),
    alerts: {
      alertEmail: doc.alerts?.alertEmail || "",
      fromEmail:
        doc.alerts?.fromEmail || "Bigri Batta <onboarding@resend.dev>",
    },
    updatedAt: doc.updatedAt || null,
  };
}

async function updateCredentials({
  providers,
  providerOrder,
  dailyEnrichLimit,
  alerts,
  updatedBy,
}) {
  const current = await getCredentialsDoc();
  const update = {};
  if (updatedBy) update.updatedBy = updatedBy;

  if (providerOrder !== undefined) {
    update.providerOrder = normalizeProviderOrder(providerOrder);
  }

  if (dailyEnrichLimit !== undefined) {
    const num = Number(dailyEnrichLimit);
    if (Number.isNaN(num) || num < 0) {
      throw new ApiError(400, "Daily enrichment limit must be 0 or greater.");
    }
    update.dailyEnrichLimit = Math.floor(num);
  }

  if (alerts && typeof alerts === "object") {
    if (typeof alerts.alertEmail === "string") {
      const cleanEmail = alerts.alertEmail.trim().toLowerCase();
      if (cleanEmail && !cleanEmail.includes("@")) {
        throw new ApiError(400, "Invalid alert email address.");
      }
      update["alerts.alertEmail"] = cleanEmail;
    }
    if (typeof alerts.fromEmail === "string" && alerts.fromEmail.trim()) {
      update["alerts.fromEmail"] = alerts.fromEmail.trim();
    }
  }

  const resetSerperQuota = [];
  const limitSyncs = [];

  if (providers && typeof providers === "object") {
    for (const name of CREDENTIAL_PROVIDERS) {
      const incoming = providers[name];
      if (!incoming || typeof incoming !== "object") continue;

      const existingEntry = current.providers?.[name] || {};
      let hasKeyAfter = Boolean(existingEntry.encryptedApiKey);

      if (incoming.clearKey === true) {
        update[`providers.${name}.encryptedApiKey`] = "";
        update[`providers.${name}.keyMask`] = "";
        update[`providers.${name}.enabled`] = false;
        hasKeyAfter = false;
      } else if (typeof incoming.apiKey === "string" && incoming.apiKey.trim()) {
        const rawKey = incoming.apiKey.trim();
        update[`providers.${name}.encryptedApiKey`] = encryptSecret(rawKey);
        update[`providers.${name}.keyMask`] = maskSecret(rawKey);
        hasKeyAfter = true;
        if (incoming.enabled === undefined) {
          update[`providers.${name}.enabled`] = true;
        }
        if (name === "serper") {
          resetSerperQuota.push(
            ApiQuotaUsage.updateOne(
              { provider: "serper", periodKey: "lifetime" },
              {
                $set: {
                  disabled: false,
                  exhaustedEmailSentAt: null,
                  lastError: "",
                },
              },
            ),
          );
        }
      }

      if (typeof incoming.enabled === "boolean") {
        if (incoming.enabled && !hasKeyAfter) {
          throw new ApiError(
            400,
            `Add an API key for ${name} before enabling it.`,
          );
        }
        update[`providers.${name}.enabled`] = incoming.enabled;
        if (name === "serper" && incoming.enabled) {
          resetSerperQuota.push(
            ApiQuotaUsage.updateOne(
              { provider: "serper", periodKey: "lifetime" },
              { $set: { disabled: false, lastError: "" } },
            ),
          );
        }
      }

      if (
        SEARCH_PROVIDERS.includes(name) &&
        incoming.periodLimit !== undefined
      ) {
        const limitNum = Number(incoming.periodLimit);
        if (Number.isNaN(limitNum) || limitNum < 0) {
          throw new ApiError(400, `Invalid limit for ${name}.`);
        }
        const cleanLimit = Math.floor(limitNum);
        update[`providers.${name}.periodLimit`] = cleanLimit;
        limitSyncs.push(
          ApiQuotaUsage.updateOne(
            { provider: name, periodKey: getPeriodKey(name) },
            { $set: { limit: cleanLimit } },
          ),
        );
      }
    }
  }

  await ProviderCredentials.findOneAndUpdate(
    { key: "credentials" },
    { $set: update },
    { new: true },
  );

  if (resetSerperQuota.length > 0 || limitSyncs.length > 0) {
    await Promise.all([...resetSerperQuota, ...limitSyncs]);
  }

  return getMaskedCredentials();
}

async function getDecryptedProviderConfig() {
  const doc = await getCredentialsDoc();
  const providers = {};

  for (const name of CREDENTIAL_PROVIDERS) {
    const entry = doc.providers?.[name] || {};
    let apiKey = "";
    if (entry.encryptedApiKey) {
      try {
        apiKey = decryptSecret(entry.encryptedApiKey);
      } catch {
        apiKey = "";
      }
    }
    providers[name] = {
      enabled: Boolean(entry.enabled) && Boolean(apiKey),
      apiKey,
      periodLimit: Number(entry.periodLimit ?? DEFAULT_LIMITS[name] ?? 0),
    };
  }

  return {
    providers,
    providerOrder: normalizeProviderOrder(doc.providerOrder),
    dailyEnrichLimit: Math.max(0, Number(doc.dailyEnrichLimit ?? 50)),
    alerts: {
      alertEmail: doc.alerts?.alertEmail || "",
      fromEmail:
        doc.alerts?.fromEmail || "Bigri Batta <onboarding@resend.dev>",
    },
  };
}

module.exports = {
  DEFAULT_LIMITS,
  getTodayUtcKey,
  getPeriodKey,
  getCredentialsDoc,
  getQuotaMetersForDoc,
  getMaskedCredentials,
  updateCredentials,
  getDecryptedProviderConfig,
};
