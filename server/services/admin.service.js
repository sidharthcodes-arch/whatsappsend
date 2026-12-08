const mongoose = require("mongoose");
const { User, PLATFORM_ROLES } = require("../models/User.model");
const {
  Workspace,
  WORKSPACE_STATUSES,
} = require("../models/Workspace.model");
const { Campaign } = require("../models/Campaign.model");
const { Lead } = require("../models/Lead.model");
const { Template } = require("../models/Template.model");
const { OutreachLog } = require("../models/OutreachLog.model");
const { ApiError } = require("../utils/asyncHandler");
const { isSuperAdminEmail } = require("../utils/superAdmin");
const { sanitizeUser } = require("./auth.service");
const {
  getGlobalSettings,
  updateGlobalSettings,
} = require("./globalSettings.service");

function assertObjectId(id, label = "ID") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
}

async function deleteWorkspaceCascade(workspaceId) {
  await Promise.all([
    Lead.deleteMany({ workspaceId }),
    Campaign.deleteMany({ workspaceId }),
    Template.deleteMany({ workspaceId }),
    OutreachLog.deleteMany({ workspaceId }),
    User.updateMany(
      { defaultWorkspaceId: workspaceId },
      { $set: { defaultWorkspaceId: null } },
    ),
  ]);
  const deleted = await Workspace.findByIdAndDelete(workspaceId).lean();
  if (!deleted) {
    throw new ApiError(404, "Workspace not found.");
  }
  return deleted;
}

async function aggregateWorkspaceCounts(workspaceIds) {
  const match =
    Array.isArray(workspaceIds) && workspaceIds.length > 0
      ? { $match: { workspaceId: { $in: workspaceIds } } }
      : null;

  const buildPipeline = () => [
    ...(match ? [match] : []),
    { $group: { _id: "$workspaceId", count: { $sum: 1 } } },
  ];

  const [leadCounts, campaignCounts, outreachCounts] = await Promise.all([
    Lead.aggregate(buildPipeline()),
    Campaign.aggregate(buildPipeline()),
    OutreachLog.aggregate(buildPipeline()),
  ]);

  const toMap = (rows) =>
    new Map(rows.map((r) => [String(r._id), Number(r.count) || 0]));

  return {
    leadsMap: toMap(leadCounts),
    campaignsMap: toMap(campaignCounts),
    outreachMap: toMap(outreachCounts),
  };
}

function formatWorkspaceSummary(ws, counts) {
  const id = String(ws._id);
  const owner =
    ws.ownerId && typeof ws.ownerId === "object"
      ? {
          _id: ws.ownerId._id,
          name: ws.ownerId.name || "Unknown",
          email: ws.ownerId.email || "",
        }
      : null;

  return {
    _id: ws._id,
    name: ws.name,
    slug: ws.slug,
    status: ws.status || "active",
    owner,
    memberCount: (ws.members || []).length,
    leadCount: counts.leadsMap.get(id) || 0,
    campaignCount: counts.campaignsMap.get(id) || 0,
    outreachCount: counts.outreachMap.get(id) || 0,
    settings: ws.settings || {},
    createdAt: ws.createdAt,
    updatedAt: ws.updatedAt,
  };
}

async function getPlatformOverview() {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const [
    totalUsers,
    activeUsers,
    superAdminCount,
    totalWorkspaces,
    activeWorkspaces,
    suspendedWorkspaces,
    totalLeads,
    totalCampaigns,
    totalOutreachAllTime,
    outreachToday,
    recentWorkspacesRaw,
    recentUsersRaw,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: { $ne: false } }),
    User.countDocuments({ platformRole: "super_admin" }),
    Workspace.countDocuments(),
    Workspace.countDocuments({ status: { $ne: "suspended" } }),
    Workspace.countDocuments({ status: "suspended" }),
    Lead.countDocuments(),
    Campaign.countDocuments(),
    OutreachLog.countDocuments(),
    OutreachLog.countDocuments({ sentAt: { $gte: todayStart } }),
    Workspace.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("ownerId", "name email")
      .lean(),
    User.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const recentWsIds = recentWorkspacesRaw.map((w) => w._id);
  const counts = recentWsIds.length
    ? await aggregateWorkspaceCounts(recentWsIds)
    : { leadsMap: new Map(), campaignsMap: new Map(), outreachMap: new Map() };

  return {
    stats: {
      totalUsers,
      activeUsers,
      inactiveUsers: Math.max(0, totalUsers - activeUsers),
      superAdminCount,
      totalWorkspaces,
      activeWorkspaces,
      suspendedWorkspaces,
      totalLeads,
      totalCampaigns,
      totalOutreachAllTime,
      outreachToday,
    },
    recentWorkspaces: recentWorkspacesRaw.map((ws) =>
      formatWorkspaceSummary(ws, counts),
    ),
    recentUsers: recentUsersRaw.map(sanitizeUser),
  };
}

async function listAllWorkspaces() {
  const [workspaces, counts] = await Promise.all([
    Workspace.find()
      .sort({ createdAt: -1 })
      .populate("ownerId", "name email")
      .lean(),
    aggregateWorkspaceCounts(),
  ]);

  return workspaces.map((ws) => formatWorkspaceSummary(ws, counts));
}

async function updateWorkspaceByAdmin(workspaceId, { status, name }) {
  assertObjectId(workspaceId, "workspace ID");
  const update = {};

  if (status !== undefined) {
    if (!WORKSPACE_STATUSES.includes(status)) {
      throw new ApiError(400, "Invalid workspace status.");
    }
    update.status = status;
  }

  if (typeof name === "string" && name.trim()) {
    update.name = name.trim();
  }

  if (Object.keys(update).length === 0) {
    throw new ApiError(400, "No valid workspace fields provided to update.");
  }

  const updated = await Workspace.findByIdAndUpdate(
    workspaceId,
    { $set: update },
    { new: true },
  )
    .populate("ownerId", "name email")
    .lean();

  if (!updated) {
    throw new ApiError(404, "Workspace not found.");
  }

  const counts = await aggregateWorkspaceCounts([updated._id]);
  return formatWorkspaceSummary(updated, counts);
}

async function deleteWorkspaceByAdmin(workspaceId) {
  assertObjectId(workspaceId, "workspace ID");
  await deleteWorkspaceCascade(workspaceId);
  return { deletedWorkspaceId: workspaceId };
}

async function listAllUsers() {
  const [users, workspaces] = await Promise.all([
    User.find().sort({ createdAt: -1 }).lean(),
    Workspace.find().select("ownerId members.userId").lean(),
  ]);

  const ownedMap = new Map();
  const memberMap = new Map();
  for (const ws of workspaces) {
    const ownerKey = String(ws.ownerId);
    ownedMap.set(ownerKey, (ownedMap.get(ownerKey) || 0) + 1);
    for (const m of ws.members || []) {
      const mKey = String(m.userId);
      memberMap.set(mKey, (memberMap.get(mKey) || 0) + 1);
    }
  }

  return users.map((u) => {
    const id = String(u._id);
    return {
      ...sanitizeUser(u),
      ownedWorkspaceCount: ownedMap.get(id) || 0,
      memberWorkspaceCount: memberMap.get(id) || 0,
      isProtectedBootstrap: isSuperAdminEmail(u.email),
    };
  });
}

async function updateUserByAdmin(targetUserId, actorUser, payload) {
  assertObjectId(targetUserId, "user ID");
  const targetUser = await User.findById(targetUserId);
  if (!targetUser) {
    throw new ApiError(404, "User not found.");
  }

  const isSelf = String(targetUser._id) === String(actorUser._id);
  const { name, email, platformRole, isActive } = payload || {};

  if (isSelf) {
    if (platformRole !== undefined && platformRole !== "super_admin") {
      throw new ApiError(400, "You cannot demote your own Super Admin account.");
    }
    if (isActive === false) {
      throw new ApiError(400, "You cannot deactivate your own account.");
    }
  }

  if (isSuperAdminEmail(targetUser.email)) {
    if (platformRole !== undefined && platformRole !== "super_admin") {
      throw new ApiError(
        400,
        "Cannot demote an account protected by SUPER_ADMIN_EMAILS.",
      );
    }
    if (isActive === false) {
      throw new ApiError(
        400,
        "Cannot deactivate an account protected by SUPER_ADMIN_EMAILS.",
      );
    }
  }

  if (typeof name === "string") {
    const cleanName = name.trim();
    if (!cleanName) throw new ApiError(400, "Name cannot be empty.");
    targetUser.name = cleanName;
  }

  if (typeof email === "string") {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      throw new ApiError(400, "Valid email is required.");
    }
    if (cleanEmail !== targetUser.email) {
      if (isSelf && isSuperAdminEmail(targetUser.email)) {
        throw new ApiError(
          400,
          "Cannot change email of an account configured in SUPER_ADMIN_EMAILS.",
        );
      }
      const duplicate = await User.findOne({
        email: cleanEmail,
        _id: { $ne: targetUser._id },
      }).lean();
      if (duplicate) {
        throw new ApiError(409, "Another user already uses this email.");
      }
      targetUser.email = cleanEmail;
    }
  }

  if (platformRole !== undefined) {
    if (!PLATFORM_ROLES.includes(platformRole)) {
      throw new ApiError(400, "Invalid platform role.");
    }
    targetUser.platformRole = platformRole;
  }

  if (typeof isActive === "boolean") {
    targetUser.isActive = isActive;
  }

  await targetUser.save();

  const [ownedWorkspaceCount, memberWorkspaceCount] = await Promise.all([
    Workspace.countDocuments({ ownerId: targetUser._id }),
    Workspace.countDocuments({ "members.userId": targetUser._id }),
  ]);

  return {
    ...sanitizeUser(targetUser),
    ownedWorkspaceCount,
    memberWorkspaceCount,
    isProtectedBootstrap: isSuperAdminEmail(targetUser.email),
  };
}

async function deleteUserByAdmin(targetUserId, actorUser) {
  assertObjectId(targetUserId, "user ID");
  if (String(targetUserId) === String(actorUser._id)) {
    throw new ApiError(400, "You cannot delete your own account.");
  }

  const targetUser = await User.findById(targetUserId).lean();
  if (!targetUser) {
    throw new ApiError(404, "User not found.");
  }

  if (isSuperAdminEmail(targetUser.email)) {
    throw new ApiError(
      400,
      "Cannot delete an account protected by SUPER_ADMIN_EMAILS.",
    );
  }

  const ownedWorkspaces = await Workspace.find({ ownerId: targetUserId })
    .select("_id")
    .lean();

  for (const ws of ownedWorkspaces) {
    await deleteWorkspaceCascade(ws._id);
  }

  await Workspace.updateMany(
    { "members.userId": targetUserId },
    { $pull: { members: { userId: targetUserId } } },
  );

  await User.findByIdAndDelete(targetUserId);

  return {
    deletedUserId: targetUserId,
    deletedWorkspacesCount: ownedWorkspaces.length,
  };
}

module.exports = {
  getPlatformOverview,
  listAllWorkspaces,
  updateWorkspaceByAdmin,
  deleteWorkspaceByAdmin,
  listAllUsers,
  updateUserByAdmin,
  deleteUserByAdmin,
  getGlobalSettings,
  updateGlobalSettings,
};
