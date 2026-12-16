import {
  classifyWebsiteField,
  extractIndianMobile,
  normalizeExternalUrl,
  parseReviewCount,
} from "../utils/csv";

const TOKEN_KEY = "bb_saas_token";
const WORKSPACE_KEY = "bb_saas_workspace_id";
const PREVIEW_STORAGE_KEY = "bb_saas_preview_data_v1";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getStoredWorkspaceId() {
  return localStorage.getItem(WORKSPACE_KEY) || "";
}

export function setStoredWorkspaceId(id) {
  if (id) localStorage.setItem(WORKSPACE_KEY, id);
  else localStorage.removeItem(WORKSPACE_KEY);
}

export const API_BASE = String(import.meta.env.VITE_API_URL || "").replace(
  /\/+$/,
  "",
);

export function buildApiUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${cleanPath}`;
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const workspaceId = getStoredWorkspaceId();

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (workspaceId && !headers["x-workspace-id"]) {
    headers["x-workspace-id"] = workspaceId;
  }

  const res = await fetch(buildApiUrl(path), { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// --- Local Preview Store (used only when user enters Preview Mode before connecting MongoDB) ---
function createDefaultPreviewState() {
  const wsId = "preview-ws-1";
  const campId = "preview-camp-1";
  return {
    user: {
      _id: "preview-user-1",
      name: "Siddharth",
      email: "siddharth@bigri-batta.com",
      defaultWorkspaceId: wsId,
    },
    workspaces: [
      {
        _id: wsId,
        name: "Bigri Batta",
        slug: "bigri-batta-preview",
        settings: {
          dailyWhatsAppLimit: 15,
          cooldownSec: 35,
          defaultMaxReviews: 200,
        },
        members: [{ userId: "preview-user-1", role: "owner" }],
      },
    ],
    campaigns: [
      {
        _id: campId,
        workspaceId: wsId,
        name: "Siliguri - Cafes (Sample)",
        area: "Siliguri",
        niche: "Cafe",
        status: "active",
      },
    ],
    leads: [
      {
        _id: "lead-sample-1",
        workspaceId: wsId,
        campaignId: { _id: campId, name: "Siliguri - Cafes (Sample)", area: "Siliguri" },
        phone: "7001779462",
        waPhone: "917001779462",
        displayPhone: "+91 7001779462",
        businessName: "Yang'z Café",
        category: "Cafe",
        area: "Siliguri",
        socials: {
          website: "",
          instagram: "https://www.instagram.com/yangzcafe/",
          facebook: "",
        },
        metrics: { rating: "4.8", reviews: "66", reviewCount: 66 },
        address: "Chettin Gaan, Sailbari complex, Siliguri",
        mapsUrl: "https://www.google.com/maps/place/Yangz+Cafe",
        status: "sent",
        notes: "Sent opener",
        sentCount: 1,
        lastChannel: "whatsapp",
        lastContactedAt: new Date().toISOString(),
        nextFollowupAt: new Date(Date.now() + 3 * 86400000).toISOString(),
        createdAt: new Date().toISOString(),
      },
      {
        _id: "lead-sample-2",
        workspaceId: wsId,
        campaignId: { _id: campId, name: "Siliguri - Cafes (Sample)", area: "Siliguri" },
        phone: "9239282986",
        waPhone: "919239282986",
        displayPhone: "+91 9239282986",
        businessName: "THE CAFE",
        category: "Cafe",
        area: "Siliguri",
        socials: {
          website: "https://thehimalayanexp.com/",
          instagram: "",
          facebook: "https://www.facebook.com/thecafesiliguriofficial/",
        },
        metrics: { rating: "4.8", reviews: "152", reviewCount: 152 },
        address: "2nd floor, Sailbari complex, Siliguri",
        mapsUrl: "https://www.google.com/maps/place/THE+CAFE",
        status: "pending",
        notes: "",
        sentCount: 0,
        lastChannel: "",
        lastContactedAt: null,
        nextFollowupAt: null,
        createdAt: new Date().toISOString(),
      },
    ],
    templates: [
      {
        _id: "tpl-sample-1",
        workspaceId: wsId,
        title: "Short Conversation Opener",
        stageTag: "Opener",
        isDefault: true,
        body: "Hi {name} team! Quick question — how are you currently handling customer inquiries and daily bookings at {name}?",
      },
      {
        _id: "tpl-sample-2",
        workspaceId: wsId,
        title: "No-Website / Social-Only Follow-Up",
        stageTag: "Follow-up",
        body: "Hi {name} team! I noticed your {category} listing ({rating}★, {reviews} reviews) doesn't have a standalone website yet. Happy to share a quick 30-second preview if you're open to it.",
      },
    ],
    logs: [{ workspaceId: wsId, channel: "whatsapp", sentAt: new Date().toISOString() }],
  };
}

export function loadPreviewState() {
  try {
    const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore parse error
  }
  const fresh = createDefaultPreviewState();
  savePreviewState(fresh);
  return fresh;
}

export function savePreviewState(state) {
  localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(state));
}

function buildPreviewNoPhoneKey(item, area) {
  const urlMatch = String(item.mapsUrl || "").match(/\/maps\/place\/([^/?#]+)/i);
  if (urlMatch && urlMatch[1]) {
    return `place:${urlMatch[1].toLowerCase().slice(0, 120)}`;
  }
  const slug = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return `name:${slug(item.businessName) || "business"}|${slug(area) || "general"}|${slug(item.address).slice(0, 48)}`;
}

export function importLeadsInPreview(state, workspaceId, payload) {
  const area = String(payload.area || "General").trim() || "General";
  const campName = String(payload.campaignName || area).trim() || "General";
  const allowNoPhone = payload.allowNoPhone !== false;
  let campaign = payload.campaignId
    ? state.campaigns.find(
        (c) => c.workspaceId === workspaceId && c._id === payload.campaignId,
      )
    : null;
  if (!campaign) {
    campaign = state.campaigns.find(
      (c) => c.workspaceId === workspaceId && c.name === campName,
    );
  }
  if (!campaign) {
    campaign = {
      _id: `camp-${Date.now()}`,
      workspaceId,
      name: campName,
      area,
      niche: payload.niche || "",
      status: "active",
    };
    state.campaigns.unshift(campaign);
  }

  const existingPhones = new Set(
    state.leads
      .filter((l) => l.workspaceId === workspaceId && l.phone)
      .map((l) => l.phone),
  );
  const existingKeys = new Set(
    state.leads
      .filter((l) => l.workspaceId === workspaceId && l.dedupKey)
      .map((l) => l.dedupKey),
  );
  let insertedCount = 0;
  let duplicateCount = 0;
  let skippedInvalid = 0;

  for (const item of payload.leads || []) {
    const businessName = String(item.businessName || "").trim();
    const rawPhone = String(item.phone || "").trim();
    const mobile = extractIndianMobile(rawPhone);
    const digits = rawPhone.replace(/\D/g, "");
    const usablePhone = mobile || (!payload.onlyMobile ? digits : "");

    if (!usablePhone && (!allowNoPhone || !businessName)) {
      skippedInvalid++;
      continue;
    }

    let phone = null;
    let dedupKey = null;
    let waPhone = "";
    let displayPhone = "";

    if (usablePhone) {
      if (existingPhones.has(usablePhone)) {
        duplicateCount++;
        continue;
      }
      existingPhones.add(usablePhone);
      phone = usablePhone;
      waPhone = mobile ? `91${mobile}` : digits.length === 10 ? `91${digits}` : digits;
      displayPhone = mobile ? `+91 ${mobile}` : rawPhone;
    } else {
      dedupKey = buildPreviewNoPhoneKey(item, area);
      if (existingKeys.has(dedupKey)) {
        duplicateCount++;
        continue;
      }
      existingKeys.add(dedupKey);
      displayPhone = rawPhone;
    }

    const separated = classifyWebsiteField(item.website);
    const instagram =
      normalizeExternalUrl(item.instagram) || separated.instagram;
    const facebook = normalizeExternalUrl(item.facebook) || separated.facebook;
    const reviewsStr = String(item.reviews || "").trim();

    state.leads.unshift({
      _id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      workspaceId,
      campaignId: { _id: campaign._id, name: campaign.name, area: campaign.area },
      phone,
      dedupKey,
      waPhone,
      displayPhone,
      businessName: businessName || "Business",
      category: String(item.category || "").trim(),
      area,
      socials: { website: separated.website, instagram, facebook },
      metrics: {
        rating: String(item.rating || "").trim(),
        reviews: reviewsStr,
        reviewCount: parseReviewCount(reviewsStr),
      },
      address: String(item.address || "").trim(),
      mapsUrl: String(item.mapsUrl || "").trim(),
      status: "pending",
      notes: "",
      sentCount: 0,
      lastChannel: "",
      lastContactedAt: null,
      nextFollowupAt: null,
      createdAt: new Date().toISOString(),
    });
    insertedCount++;
  }

  savePreviewState(state);
  return { ok: true, campaign, insertedCount, duplicateCount, skippedInvalid };
}
