const dns = require("dns").promises;
const net = require("net");
const mongoose = require("mongoose");
const { Lead } = require("../models/Lead.model");
const { ApiQuotaUsage } = require("../models/ApiQuotaUsage.model");
const { ApiError } = require("../utils/asyncHandler");
const {
  cleanMapsBusinessName,
  extractSocialsFromHtml,
  normalizeSocialProfileUrl,
} = require("../utils/socialUrls");
const {
  getTodayUtcKey,
  getPeriodKey,
  getCredentialsDoc,
  getQuotaMetersForDoc,
  getDecryptedProviderConfig,
} = require("./providerCredentials.service");
const {
  sendSerperExhaustedAlert,
  sendWarningAlertIfNeeded,
} = require("./email.service");

const MAX_HTML_BYTES = 1024 * 1024;
const WEBSITE_TIMEOUT_MS = 5000;
const SEARCH_TIMEOUT_MS = 8000;
const MAX_BATCH_LIMIT = 10;
const BATCH_CONCURRENCY = 3;

function isPrivateOrReservedIpv4(ip) {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedIp(rawIp) {
  const ip = String(rawIp || "").trim().toLowerCase();
  if (!ip) return true;

  if (net.isIPv4(ip)) {
    return isPrivateOrReservedIpv4(ip);
  }
  if (net.isIPv6(ip)) {
    if (ip === "::" || ip === "::1") return true;
    if (ip.startsWith("::ffff:")) {
      return isPrivateOrReservedIpv4(ip.slice(7));
    }
    if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
    if (
      ip.startsWith("fe8") ||
      ip.startsWith("fe9") ||
      ip.startsWith("fea") ||
      ip.startsWith("feb")
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Blocked non-HTTP protocol");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Blocked local hostname");
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error("Blocked private IP");
    }
    return parsed.toString();
  }

  const records = await dns.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error("DNS resolution failed");
  }
  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error("Blocked private DNS target");
    }
  }
  return parsed.toString();
}

async function readResponseUpToLimit(response, maxBytes) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      chunks.push(value.subarray(0, Math.max(0, value.byteLength - (total - maxBytes))));
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
}

async function extractSocialsFromWebsite(websiteUrl) {
  if (!websiteUrl) return { instagram: "", facebook: "" };
  let currentUrl = websiteUrl;

  for (let hop = 0; hop <= 2; hop++) {
    let safeUrl;
    try {
      safeUrl = await assertSafePublicUrl(currentUrl);
    } catch {
      return { instagram: "", facebook: "" };
    }

    try {
      const resp = await fetch(safeUrl, {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent": "BigriBattaBot/1.0 (+https://whatsappsend-beta.vercel.app)",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(WEBSITE_TIMEOUT_MS),
      });

      if (resp.status >= 300 && resp.status < 400) {
        const location = resp.headers.get("location");
        if (!location) return { instagram: "", facebook: "" };
        currentUrl = new URL(location, safeUrl).toString();
        continue;
      }

      if (!resp.ok) return { instagram: "", facebook: "" };

      const contentType = String(resp.headers.get("content-type") || "").toLowerCase();
      if (
        contentType &&
        !contentType.includes("text/html") &&
        !contentType.includes("application/xhtml")
      ) {
        return { instagram: "", facebook: "" };
      }

      const html = await readResponseUpToLimit(resp, MAX_HTML_BYTES);
      return extractSocialsFromHtml(html);
    } catch {
      return { instagram: "", facebook: "" };
    }
  }

  return { instagram: "", facebook: "" };
}

async function reserveQuotaUnit({
  provider,
  periodLimit,
  dailyLimit,
  alertsCollector,
}) {
  const periodKey = getPeriodKey(provider);
  const todayUtc = getTodayUtcKey();

  await ApiQuotaUsage.findOneAndUpdate(
    { provider, periodKey },
    {
      $setOnInsert: {
        provider,
        periodKey,
        usedCount: 0,
        limit: periodLimit,
        dailyDate: todayUtc,
        dailyUsedCount: 0,
        disabled: false,
      },
    },
    { upsert: true, new: true },
  );

  // Reset daily counter at UTC day boundary
  await ApiQuotaUsage.updateOne(
    { provider, periodKey, dailyDate: { $ne: todayUtc } },
    { $set: { dailyDate: todayUtc, dailyUsedCount: 0 } },
  );

  const filter = {
    provider,
    periodKey,
    disabled: { $ne: true },
  };
  if (periodLimit > 0) {
    filter.usedCount = { $lt: periodLimit };
  }
  if (dailyLimit > 0) {
    filter.dailyUsedCount = { $lt: dailyLimit };
  }

  const reserved = await ApiQuotaUsage.findOneAndUpdate(
    filter,
    {
      $inc: { usedCount: 1, dailyUsedCount: 1 },
      $set: { lastUsedAt: new Date(), limit: periodLimit },
    },
    { new: true },
  ).lean();

  if (!reserved) {
    if (provider === "serper" && periodLimit > 0) {
      const cur = await ApiQuotaUsage.findOne({ provider, periodKey }).lean();
      if (cur && !cur.disabled && cur.usedCount >= periodLimit) {
        await ApiQuotaUsage.updateOne(
          { provider, periodKey },
          {
            $set: {
              disabled: true,
              lastError: "Lifetime safety limit reached",
            },
          },
        );
        const sent = await sendSerperExhaustedAlert({
          usedCount: cur.usedCount,
          limit: periodLimit,
          reason: "Lifetime safety cap reached",
        });
        alertsCollector.push({
          provider: "serper",
          type: "exhausted",
          emailSent: sent,
          message: `Serper lifetime cap reached (${cur.usedCount}/${periodLimit}) and auto-disabled.`,
        });
      }
    }
    return null;
  }

  sendWarningAlertIfNeeded({
    provider,
    periodKey,
    usedCount: reserved.usedCount,
    limit: periodLimit,
  }).catch(() => {});

  return reserved;
}

function extractSocialsFromUrls(urls) {
  let instagram = "";
  let facebook = "";
  for (const url of urls) {
    if (!instagram) {
      const ig = normalizeSocialProfileUrl(url, "instagram");
      if (ig) instagram = ig;
    }
    if (!facebook) {
      const fb = normalizeSocialProfileUrl(url, "facebook");
      if (fb) facebook = fb;
    }
    if (instagram && facebook) break;
  }
  return { instagram, facebook };
}

function buildSearchQuery(lead, needIg, needFb) {
  const cleanName =
    cleanMapsBusinessName(lead.businessName) || String(lead.businessName || "").trim();
  const area =
    lead.area && lead.area !== "General" ? ` ${String(lead.area).trim()}` : "";

  if (needIg && needFb) {
    return `(site:instagram.com OR site:facebook.com) "${cleanName}"${area}`;
  }
  if (needIg) {
    return `site:instagram.com "${cleanName}"${area}`;
  }
  return `site:facebook.com "${cleanName}"${area}`;
}

async function queryBrave(query, apiKey) {
  const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=8`;
  const resp = await fetch(url, {
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": apiKey,
    },
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data?.message || `Brave HTTP ${resp.status}`);
    err.status = resp.status;
    throw err;
  }
  const urls = (data?.web?.results || []).map((r) => r.url).filter(Boolean);
  return extractSocialsFromUrls(urls);
}

async function querySerper(query, apiKey) {
  const resp = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ q: query, gl: "in", num: 8 }),
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data?.message || `Serper HTTP ${resp.status}`);
    err.status = resp.status;
    throw err;
  }
  const urls = (data?.organic || []).map((r) => r.link).filter(Boolean);
  return extractSocialsFromUrls(urls);
}

async function querySerpapi(query, apiKey) {
  const url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&gl=in&num=8&api_key=${encodeURIComponent(apiKey)}`;
  const resp = await fetch(url, {
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || data?.error) {
    const err = new Error(data?.error || `SerpApi HTTP ${resp.status}`);
    err.status = resp.status;
    throw err;
  }
  const urls = (data?.organic_results || []).map((r) => r.link).filter(Boolean);
  return extractSocialsFromUrls(urls);
}

const PROVIDER_ADAPTERS = {
  brave: queryBrave,
  serper: querySerper,
  serpapi: querySerpapi,
};

async function runWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;

  async function runner() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= items.length) break;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => runner(),
  );
  await Promise.all(workers);
  return results;
}

async function enrichSingleLead(lead, config, alertsCollector) {
  const existingIg = lead.socials?.instagram || "";
  const existingFb = lead.socials?.facebook || "";
  let foundIg = existingIg;
  let foundFb = existingFb;
  let igSource = lead.socialsSources?.instagram || "";
  let fbSource = lead.socialsSources?.facebook || "";

  // Tier 1: Unlimited $0 Website HTML Crawl
  if ((!foundIg || !foundFb) && lead.socials?.website) {
    const fromSite = await extractSocialsFromWebsite(lead.socials.website);
    if (!foundIg && fromSite.instagram) {
      foundIg = fromSite.instagram;
      igSource = "website";
    }
    if (!foundFb && fromSite.facebook) {
      foundFb = fromSite.facebook;
      fbSource = "website";
    }
  }

  // Tier 2-4: Configured Search API Waterfall
  if (!foundIg || !foundFb) {
    for (const provider of config.providerOrder) {
      if (foundIg && foundFb) break;
      const pConfig = config.providers?.[provider];
      if (!pConfig?.enabled || !pConfig?.apiKey) continue;

      const reserved = await reserveQuotaUnit({
        provider,
        periodLimit: pConfig.periodLimit,
        dailyLimit: config.dailyEnrichLimit,
        alertsCollector,
      });
      if (!reserved) continue;

      const query = buildSearchQuery(lead, !foundIg, !foundFb);
      const adapter = PROVIDER_ADAPTERS[provider];
      if (!adapter) continue;

      try {
        const res = await adapter(query, pConfig.apiKey);
        if (!foundIg && res.instagram) {
          foundIg = res.instagram;
          igSource = provider;
        }
        if (!foundFb && res.facebook) {
          foundFb = res.facebook;
          fbSource = provider;
        }
      } catch (err) {
        const periodKey = getPeriodKey(provider);
        const msg = String(err.message || "Search error");
        const isSerperOutOfCredits =
          provider === "serper" &&
          ([402, 403, 429].includes(err.status) ||
            /credit|quota|limit|exhausted|unauthorized/i.test(msg));

        await ApiQuotaUsage.updateOne(
          { provider, periodKey },
          {
            $set: {
              lastError: msg,
              ...(isSerperOutOfCredits ? { disabled: true } : {}),
            },
          },
        );

        if (isSerperOutOfCredits) {
          const emailSent = await sendSerperExhaustedAlert({
            usedCount: reserved.usedCount,
            limit: pConfig.periodLimit,
            reason: msg,
          });
          alertsCollector.push({
            provider: "serper",
            type: "exhausted",
            emailSent,
            message: `Serper returned ${msg} and was auto-disabled.`,
          });
        }
      }
    }
  }

  const changedIg = foundIg !== existingIg;
  const changedFb = foundFb !== existingFb;
  const updated = changedIg || changedFb;

  const updateFields = {
    socialsCheckedAt: new Date(),
  };
  if (changedIg) {
    updateFields["socials.instagram"] = foundIg;
    updateFields["socialsSources.instagram"] = igSource;
  }
  if (changedFb) {
    updateFields["socials.facebook"] = foundFb;
    updateFields["socialsSources.facebook"] = fbSource;
  }

  await Lead.updateOne({ _id: lead._id }, { $set: updateFields });

  return {
    leadId: lead._id,
    businessName: lead.businessName,
    updated,
    foundNewIg: changedIg,
    foundNewFb: changedFb,
    instagram: foundIg,
    facebook: foundFb,
    sources: {
      instagram: igSource,
      facebook: fbSource,
    },
  };
}

async function enrichWorkspaceLeads({
  workspaceId,
  campaignId,
  leadIds,
  limit = MAX_BATCH_LIMIT,
  force = false,
}) {
  const batchLimit = Math.min(
    MAX_BATCH_LIMIT,
    Math.max(1, parseInt(limit, 10) || MAX_BATCH_LIMIT),
  );

  const filter = {
    workspaceId,
    $or: [{ "socials.instagram": "" }, { "socials.facebook": "" }],
  };

  if (campaignId) {
    if (!mongoose.isValidObjectId(campaignId)) {
      throw new ApiError(400, "Invalid campaignId.");
    }
    filter.campaignId = new mongoose.Types.ObjectId(campaignId);
  }

  if (Array.isArray(leadIds) && leadIds.length > 0) {
    const validIds = leadIds
      .filter((id) => mongoose.isValidObjectId(id))
      .map((id) => new mongoose.Types.ObjectId(id));
    if (validIds.length === 0) {
      throw new ApiError(400, "No valid leadIds provided.");
    }
    filter._id = { $in: validIds };
  }

  if (!force) {
    filter.socialsCheckedAt = null;
  }

  const [leads, config] = await Promise.all([
    Lead.find(filter).sort({ createdAt: -1 }).limit(batchLimit).lean(),
    getDecryptedProviderConfig(),
  ]);

  const alertsCollector = [];
  const results = await runWithConcurrency(
    leads,
    BATCH_CONCURRENCY,
    (lead) => enrichSingleLead(lead, config, alertsCollector),
  );

  const remainingUnchecked = await Lead.countDocuments({
    ...filter,
    ...(force ? {} : { socialsCheckedAt: null }),
  });

  const quotas = await getEnrichQuotaStatus();
  const updatedCount = results.filter((r) => r.updated).length;

  return {
    checkedCount: results.length,
    updatedCount,
    remainingUnchecked,
    results,
    quotas,
    alerts: alertsCollector,
  };
}

async function getEnrichQuotaStatus() {
  const credDoc = await getCredentialsDoc();
  return getQuotaMetersForDoc(credDoc);
}

module.exports = {
  assertSafePublicUrl,
  isPrivateOrReservedIp,
  extractSocialsFromWebsite,
  reserveQuotaUnit,
  enrichWorkspaceLeads,
  getEnrichQuotaStatus,
};
