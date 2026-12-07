const { Lead } = require("../models/Lead.model");
const { OutreachLog } = require("../models/OutreachLog.model");

function startOfUtcDaysAgo(daysAgo) {
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - daysAgo,
    ),
  );
}

async function getWorkspaceOverview(workspace) {
  const workspaceId = workspace._id;
  const todayStart = startOfUtcDaysAgo(0);
  const sevenDaysAgo = startOfUtcDaysAgo(6);

  const [funnelAgg, areasAgg, categoriesAgg, todayLogsAgg, weeklyLogsAgg] =
    await Promise.all([
      Lead.aggregate([
        { $match: { workspaceId } },
        {
          $group: {
            _id: null,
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
            hasWebsite: {
              $sum: { $cond: [{ $ne: ["$socials.website", ""] }, 1, 0] },
            },
            hasInstagram: {
              $sum: { $cond: [{ $ne: ["$socials.instagram", ""] }, 1, 0] },
            },
            hasFacebook: {
              $sum: { $cond: [{ $ne: ["$socials.facebook", ""] }, 1, 0] },
            },
          },
        },
      ]),
      Lead.aggregate([
        { $match: { workspaceId } },
        {
          $group: {
            _id: { $ifNull: ["$area", "General"] },
            total: { $sum: 1 },
            pending: {
              $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
            },
            sent: { $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] } },
            replied: {
              $sum: { $cond: [{ $eq: ["$status", "replied"] }, 1, 0] },
            },
            won: { $sum: { $cond: [{ $eq: ["$status", "won"] }, 1, 0] } },
            lastUpdated: { $max: "$updatedAt" },
          },
        },
        { $sort: { lastUpdated: -1 } },
      ]),
      Lead.aggregate([
        { $match: { workspaceId, category: { $ne: "" } } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 25 },
      ]),
      OutreachLog.aggregate([
        { $match: { workspaceId, sentAt: { $gte: todayStart } } },
        { $group: { _id: "$channel", count: { $sum: 1 } } },
      ]),
      OutreachLog.aggregate([
        { $match: { workspaceId, sentAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$sentAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

  const f = funnelAgg[0] || {
    total: 0,
    pending: 0,
    sent: 0,
    replied: 0,
    demo: 0,
    won: 0,
    ignored: 0,
    hasWebsite: 0,
    hasInstagram: 0,
    hasFacebook: 0,
  };

  const byChannelToday = { whatsapp: 0, instagram: 0, facebook: 0, email: 0 };
  for (const row of todayLogsAgg) {
    byChannelToday[row._id] = row.count;
  }

  return {
    funnel: {
      total: f.total,
      pending: f.pending,
      sent: f.sent,
      replied: f.replied,
      demo: f.demo,
      won: f.won,
      ignored: f.ignored,
      contacted: f.total - f.pending,
    },
    channels: {
      hasWebsite: f.hasWebsite,
      noWebsite: f.total - f.hasWebsite,
      hasInstagram: f.hasInstagram,
      hasFacebook: f.hasFacebook,
    },
    dailyQuota: {
      whatsappUsed: byChannelToday.whatsapp,
      whatsappLimit: workspace.settings?.dailyWhatsAppLimit || 15,
      byChannelToday,
    },
    areas: areasAgg.map((a) => ({
      area: a._id,
      total: a.total,
      pending: a.pending,
      sent: a.sent,
      replied: a.replied,
      won: a.won,
      lastUpdated: a.lastUpdated,
    })),
    categories: categoriesAgg.map((c) => ({
      category: c._id,
      count: c.count,
    })),
    weeklyActivity: weeklyLogsAgg.map((d) => ({
      date: d._id,
      count: d.count,
    })),
  };
}

module.exports = { getWorkspaceOverview };
