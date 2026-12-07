const { Campaign, CAMPAIGN_STATUSES } = require("../models/Campaign.model");
const { Lead } = require("../models/Lead.model");
const { OutreachLog } = require("../models/OutreachLog.model");
const { ApiError } = require("../utils/asyncHandler");

async function listCampaignsWithStats(workspaceId) {
  const [campaigns, leadStats] = await Promise.all([
    Campaign.find({ workspaceId }).sort({ createdAt: -1 }).lean(),
    Lead.aggregate([
      { $match: { workspaceId } },
      {
        $group: {
          _id: "$campaignId",
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          sent: { $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] } },
          replied: {
            $sum: { $cond: [{ $eq: ["$status", "replied"] }, 1, 0] },
          },
          demo: { $sum: { $cond: [{ $eq: ["$status", "demo"] }, 1, 0] } },
          won: { $sum: { $cond: [{ $eq: ["$status", "won"] }, 1, 0] } },
          ignored: {
            $sum: { $cond: [{ $eq: ["$status", "ignored"] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const statsMap = new Map();
  for (const row of leadStats) {
    statsMap.set(String(row._id || "none"), row);
  }

  return campaigns.map((c) => {
    const s = statsMap.get(String(c._id)) || {
      total: 0,
      pending: 0,
      sent: 0,
      replied: 0,
      demo: 0,
      won: 0,
      ignored: 0,
    };
    return {
      ...c,
      stats: {
        total: s.total,
        pending: s.pending,
        sent: s.sent,
        replied: s.replied,
        demo: s.demo,
        won: s.won,
        ignored: s.ignored,
      },
    };
  });
}

async function createCampaign({ workspaceId, userId, name, area, niche, description }) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new ApiError(400, "Campaign name is required.");

  const campaign = await Campaign.create({
    workspaceId,
    name: cleanName,
    area: String(area || "General").trim() || "General",
    niche: String(niche || "").trim(),
    description: String(description || "").trim(),
    createdBy: userId,
  });

  return campaign.toObject();
}

async function updateCampaign(workspaceId, campaignId, payload) {
  const update = {};
  if (typeof payload?.name === "string" && payload.name.trim()) {
    update.name = payload.name.trim();
  }
  if (typeof payload?.area === "string" && payload.area.trim()) {
    update.area = payload.area.trim();
  }
  if (typeof payload?.niche === "string") {
    update.niche = payload.niche.trim();
  }
  if (typeof payload?.description === "string") {
    update.description = payload.description.trim();
  }
  if (
    typeof payload?.status === "string" &&
    CAMPAIGN_STATUSES.includes(payload.status)
  ) {
    update.status = payload.status;
  }

  const campaign = await Campaign.findOneAndUpdate(
    { _id: campaignId, workspaceId },
    { $set: update },
    { new: true },
  ).lean();

  if (!campaign) throw new ApiError(404, "Campaign not found.");
  return campaign;
}

async function deleteCampaign(workspaceId, campaignId, deleteLeads) {
  const campaign = await Campaign.findOneAndDelete({
    _id: campaignId,
    workspaceId,
  }).lean();

  if (!campaign) throw new ApiError(404, "Campaign not found.");

  if (deleteLeads) {
    const leadIds = await Lead.find(
      { workspaceId, campaignId: campaign._id },
      { _id: 1 },
    ).lean();
    await Lead.deleteMany({ workspaceId, campaignId: campaign._id });
    if (leadIds.length > 0) {
      await OutreachLog.deleteMany({
        workspaceId,
        leadId: { $in: leadIds.map((l) => l._id) },
      });
    }
  } else {
    await Lead.updateMany(
      { workspaceId, campaignId: campaign._id },
      { $set: { campaignId: null } },
    );
  }
}

module.exports = {
  listCampaignsWithStats,
  createCampaign,
  updateCampaign,
  deleteCampaign,
};
