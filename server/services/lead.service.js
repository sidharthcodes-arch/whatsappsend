const mongoose = require("mongoose");
const { Lead, LEAD_STATUSES, ensureLeadIndexes } = require("../models/Lead.model");
const { Campaign } = require("../models/Campaign.model");
const {
  OutreachLog,
  OUTREACH_CHANNELS,
} = require("../models/OutreachLog.model");
const { ApiError } = require("../utils/asyncHandler");
const {
  buildNoPhoneDedupKey,
  classifyWebsiteField,
  normalizeExternalUrl,
  normalizePhoneRecord,
  parseReviewCount,
} = require("../utils/normalize");
const { normalizeSocialProfileUrl } = require("../utils/socialUrls");

function startOfTodayUtc() {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

async function listLeads(workspaceId, query) {
  const filter = { workspaceId };

  if (query.campaignId && mongoose.isValidObjectId(query.campaignId)) {
    filter.campaignId = new mongoose.Types.ObjectId(query.campaignId);
  }
  if (query.area) {
    filter.area = String(query.area).trim();
  }
  if (query.category) {
    filter.category = String(query.category).trim();
  }
  if (query.status && LEAD_STATUSES.includes(String(query.status).trim())) {
    filter.status = String(query.status).trim();
  }
  if (query.hideContacted === "true") {
    filter.status = "pending";
  }
  if (query.followupDue === "true") {
    filter.nextFollowupAt = { $ne: null, $lte: new Date() };
    filter.status = { $nin: ["won", "ignored"] };
  }

  const websiteFilter = String(query.websiteFilter || "");
  if (websiteFilter === "has_website") {
    filter["socials.website"] = { $ne: "" };
  } else if (websiteFilter === "no_website") {
    filter["socials.website"] = "";
  } else if (websiteFilter === "has_instagram") {
    filter["socials.instagram"] = { $ne: "" };
  } else if (websiteFilter === "has_facebook") {
    filter["socials.facebook"] = { $ne: "" };
  } else if (websiteFilter === "no_web_no_social") {
    filter["socials.website"] = "";
    filter["socials.instagram"] = "";
    filter["socials.facebook"] = "";
  } else if (websiteFilter === "has_phone") {
    filter.phone = { $type: "string", $ne: "" };
  } else if (websiteFilter === "no_phone") {
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [{ phone: null }, { phone: "" }, { phone: { $exists: false } }],
    });
  }

  if (query.maxReviews !== undefined && query.maxReviews !== "") {
    const maxRev = Number(query.maxReviews);
    if (!Number.isNaN(maxRev) && maxRev >= 0) {
      filter.$or = [
        { "metrics.reviewCount": null },
        { "metrics.reviewCount": { $lte: maxRev } },
      ];
    }
  }

  if (query.search) {
    const escaped = String(query.search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { businessName: regex },
        { category: regex },
        { area: regex },
        { address: regex },
        { displayPhone: regex },
        { notes: regex },
        { "socials.website": regex },
        { "socials.instagram": regex },
        { "socials.facebook": regex },
      ],
    });
  }

  const sortMap = {
    newest: { createdAt: -1 },
    reviews_asc: { "metrics.reviewCount": 1, createdAt: -1 },
    reviews_desc: { "metrics.reviewCount": -1, createdAt: -1 },
    rating_desc: { "metrics.rating": -1, createdAt: -1 },
    pending_first: { status: 1, createdAt: -1 },
  };
  const sort = sortMap[query.sort] || { createdAt: -1 };

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(query.limit, 10) || 200));
  const skip = (page - 1) * limit;

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("campaignId", "name area niche")
      .lean(),
    Lead.countDocuments(filter),
  ]);

  return {
    leads,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

async function importLeads({ workspaceId, userId, payload }) {
  const rawLeads = Array.isArray(payload?.leads) ? payload.leads : [];
  const onlyMobile = Boolean(payload?.onlyMobile);
  const allowNoPhone = payload?.allowNoPhone !== false;
  const area = String(payload?.area || "General").trim() || "General";
  const niche = String(payload?.niche || "").trim();

  if (rawLeads.length === 0) {
    throw new ApiError(400, "No leads provided for import.");
  }

  await ensureLeadIndexes();

  let campaign = null;
  if (payload?.campaignId) {
    if (!mongoose.isValidObjectId(payload.campaignId)) {
      throw new ApiError(400, "Invalid campaignId.");
    }
    campaign = await Campaign.findOne({
      _id: payload.campaignId,
      workspaceId,
    }).lean();
    if (!campaign) {
      throw new ApiError(404, "Campaign not found in this workspace.");
    }
  } else {
    const campaignName =
      String(payload?.campaignName || area).trim() || "General";
    campaign = await Campaign.findOneAndUpdate(
      { workspaceId, name: campaignName },
      {
        $setOnInsert: {
          workspaceId,
          name: campaignName,
          area,
          niche,
          createdBy: userId,
        },
      },
      { new: true, upsert: true },
    ).lean();
  }

  const batchPhoneMap = new Map();
  const batchNoPhoneMap = new Map();
  let skippedInvalid = 0;
  let skippedBatchDupes = 0;

  for (const item of rawLeads) {
    const businessName = String(item.businessName || item.name || "").trim();
    const phoneInfo = normalizePhoneRecord(
      item.phone || item.rawPhone,
      onlyMobile,
    );
    const hasUsablePhone = Boolean(phoneInfo && phoneInfo.phone);

    if (!hasUsablePhone && (!allowNoPhone || !businessName)) {
      skippedInvalid++;
      continue;
    }

    const separated = classifyWebsiteField(
      item.website || item.socials?.website,
    );
    const instagram =
      normalizeExternalUrl(item.instagram || item.socials?.instagram) ||
      separated.instagram;
    const facebook =
      normalizeExternalUrl(item.facebook || item.socials?.facebook) ||
      separated.facebook;
    const website = separated.website;

    const reviewsStr = String(
      item.reviews ?? item.metrics?.reviews ?? "",
    ).trim();
    const reviewCount =
      typeof item.reviewCount === "number"
        ? item.reviewCount
        : parseReviewCount(reviewsStr);

    const leadArea = String(item.area || campaign.area || area).trim() || area;
    const address = String(item.address || "").trim();
    const mapsUrl = String(item.mapsUrl || "").trim();

    if (hasUsablePhone) {
      if (batchPhoneMap.has(phoneInfo.phone)) {
        skippedBatchDupes++;
        continue;
      }
      batchPhoneMap.set(phoneInfo.phone, {
        workspaceId,
        campaignId: campaign._id,
        phone: phoneInfo.phone,
        dedupKey: null,
        waPhone: phoneInfo.waPhone,
        displayPhone: phoneInfo.displayPhone,
        businessName: businessName || "Business",
        category: String(item.category || "").trim(),
        area: leadArea,
        socials: { website, instagram, facebook },
        socialsSources: {
          instagram: instagram ? "csv" : "",
          facebook: facebook ? "csv" : "",
        },
        metrics: {
          rating: String(item.rating ?? item.metrics?.rating ?? "").trim(),
          reviews: reviewsStr,
          reviewCount,
        },
        address,
        mapsUrl,
        status: "pending",
        createdBy: userId,
      });
    } else {
      const dedupKey = buildNoPhoneDedupKey({
        mapsUrl,
        businessName,
        area: leadArea,
        address,
      });
      if (batchNoPhoneMap.has(dedupKey)) {
        skippedBatchDupes++;
        continue;
      }
      batchNoPhoneMap.set(dedupKey, {
        workspaceId,
        campaignId: campaign._id,
        phone: null,
        dedupKey,
        waPhone: "",
        displayPhone: phoneInfo?.displayPhone || "",
        businessName,
        category: String(item.category || "").trim(),
        area: leadArea,
        socials: { website, instagram, facebook },
        socialsSources: {
          instagram: instagram ? "csv" : "",
          facebook: facebook ? "csv" : "",
        },
        metrics: {
          rating: String(item.rating ?? item.metrics?.rating ?? "").trim(),
          reviews: reviewsStr,
          reviewCount,
        },
        address,
        mapsUrl,
        status: "pending",
        createdBy: userId,
      });
    }
  }

  const candidatePhones = Array.from(batchPhoneMap.keys());
  const candidateDedupKeys = Array.from(batchNoPhoneMap.keys());

  if (candidatePhones.length === 0 && candidateDedupKeys.length === 0) {
    return {
      ok: true,
      campaign,
      insertedCount: 0,
      duplicateCount: skippedBatchDupes,
      skippedInvalid,
      totalReceived: rawLeads.length,
    };
  }

  const [existingPhoneDocs, existingKeyDocs] = await Promise.all([
    candidatePhones.length > 0
      ? Lead.find(
          { workspaceId, phone: { $in: candidatePhones } },
          { phone: 1 },
        ).lean()
      : [],
    candidateDedupKeys.length > 0
      ? Lead.find(
          { workspaceId, dedupKey: { $in: candidateDedupKeys } },
          { dedupKey: 1 },
        ).lean()
      : [],
  ]);

  const existingPhoneSet = new Set(existingPhoneDocs.map((d) => d.phone));
  const existingKeySet = new Set(existingKeyDocs.map((d) => d.dedupKey));

  const toInsert = [];
  for (const [phone, doc] of batchPhoneMap.entries()) {
    if (!existingPhoneSet.has(phone)) {
      toInsert.push(doc);
    }
  }
  for (const [dedupKey, doc] of batchNoPhoneMap.entries()) {
    if (!existingKeySet.has(dedupKey)) {
      toInsert.push(doc);
    }
  }

  let insertedCount = 0;
  if (toInsert.length > 0) {
    try {
      const inserted = await Lead.insertMany(toInsert, { ordered: false });
      insertedCount = inserted.length;
    } catch (err) {
      if (err.insertedDocs) {
        insertedCount = err.insertedDocs.length;
      } else if (err.code !== 11000) {
        throw err;
      }
    }
  }

  const duplicateCount =
    existingPhoneSet.size +
    existingKeySet.size +
    skippedBatchDupes +
    (toInsert.length - insertedCount);

  return {
    ok: true,
    campaign,
    insertedCount,
    duplicateCount,
    skippedInvalid,
    totalReceived: rawLeads.length,
  };
}

async function updateLead(workspaceId, leadId, payload) {
  const update = {};
  if (typeof payload?.businessName === "string" && payload.businessName.trim()) {
    update.businessName = payload.businessName.trim();
  }
  if (typeof payload?.category === "string") {
    update.category = payload.category.trim();
  }
  if (typeof payload?.area === "string" && payload.area.trim()) {
    update.area = payload.area.trim();
  }
  if (typeof payload?.notes === "string") {
    update.notes = payload.notes;
  }
  if (payload?.socials && typeof payload.socials === "object") {
    if (payload.socials.instagram !== undefined) {
      const rawIg = String(payload.socials.instagram || "").trim();
      if (!rawIg) {
        update["socials.instagram"] = "";
        update["socialsSources.instagram"] = "";
      } else {
        const cleanIg = normalizeSocialProfileUrl(rawIg, "instagram");
        if (!cleanIg) {
          throw new ApiError(400, "Invalid Instagram handle or profile URL.");
        }
        update["socials.instagram"] = cleanIg;
        update["socialsSources.instagram"] = "manual";
      }
    }
    if (payload.socials.facebook !== undefined) {
      const rawFb = String(payload.socials.facebook || "").trim();
      if (!rawFb) {
        update["socials.facebook"] = "";
        update["socialsSources.facebook"] = "";
      } else {
        const cleanFb = normalizeSocialProfileUrl(rawFb, "facebook");
        if (!cleanFb) {
          throw new ApiError(400, "Invalid Facebook page handle or URL.");
        }
        update["socials.facebook"] = cleanFb;
        update["socialsSources.facebook"] = "manual";
      }
    }
  }
  if (
    typeof payload?.status === "string" &&
    LEAD_STATUSES.includes(payload.status)
  ) {
    update.status = payload.status;
  }
  if (payload?.nextFollowupAt !== undefined) {
    update.nextFollowupAt = payload.nextFollowupAt
      ? new Date(payload.nextFollowupAt)
      : null;
  }
  if (payload?.campaignId !== undefined) {
    if (payload.campaignId === null || payload.campaignId === "") {
      update.campaignId = null;
    } else if (mongoose.isValidObjectId(payload.campaignId)) {
      const campaign = await Campaign.findOne({
        _id: payload.campaignId,
        workspaceId,
      }).lean();
      if (!campaign) throw new ApiError(404, "Target campaign not found.");
      update.campaignId = campaign._id;
    }
  }

  const lead = await Lead.findOneAndUpdate(
    { _id: leadId, workspaceId },
    { $set: update },
    { new: true },
  ).lean();

  if (!lead) throw new ApiError(404, "Lead not found.");
  return lead;
}

async function logOutreach({ workspace, userId, leadId, payload }) {
  const workspaceId = workspace._id;
  const channel = OUTREACH_CHANNELS.includes(payload?.channel)
    ? payload.channel
    : "whatsapp";
  const templateId =
    payload?.templateId && mongoose.isValidObjectId(payload.templateId)
      ? payload.templateId
      : null;
  const note = String(payload?.note || "").trim();

  const lead = await Lead.findOne({ _id: leadId, workspaceId });
  if (!lead) throw new ApiError(404, "Lead not found.");

  const log = await OutreachLog.create({
    workspaceId,
    leadId: lead._id,
    campaignId: lead.campaignId,
    userId,
    channel,
    templateId,
    note,
    sentAt: new Date(),
  });

  if (lead.status === "pending") {
    lead.status = "sent";
  }
  lead.sentCount = (lead.sentCount || 0) + 1;
  lead.lastChannel = channel;
  lead.lastContactedAt = log.sentAt;
  if (!lead.nextFollowupAt) {
    lead.nextFollowupAt = new Date(
      log.sentAt.getTime() + 3 * 24 * 60 * 60 * 1000,
    );
  }
  await lead.save();

  const usedToday = await OutreachLog.countDocuments({
    workspaceId,
    channel: "whatsapp",
    sentAt: { $gte: startOfTodayUtc() },
  });

  return {
    lead: lead.toObject(),
    log: log.toObject(),
    dailyQuota: {
      used: usedToday,
      limit: workspace.settings?.dailyWhatsAppLimit || 15,
    },
  };
}

async function deleteLead(workspaceId, leadId) {
  const lead = await Lead.findOneAndDelete({ _id: leadId, workspaceId }).lean();
  if (!lead) throw new ApiError(404, "Lead not found.");

  await OutreachLog.deleteMany({ workspaceId, leadId: lead._id });
}

async function bulkDeleteLeads(workspaceId, query) {
  const filter = { workspaceId };
  if (query.campaignId && mongoose.isValidObjectId(query.campaignId)) {
    filter.campaignId = query.campaignId;
  } else if (query.area) {
    filter.area = String(query.area).trim();
  }

  const matchingIds = await Lead.find(filter, { _id: 1 }).lean();
  const result = await Lead.deleteMany(filter);
  if (matchingIds.length > 0) {
    await OutreachLog.deleteMany({
      workspaceId,
      leadId: { $in: matchingIds.map((l) => l._id) },
    });
  }

  return result.deletedCount;
}

module.exports = {
  listLeads,
  importLeads,
  updateLead,
  logOutreach,
  deleteLead,
  bulkDeleteLeads,
};
