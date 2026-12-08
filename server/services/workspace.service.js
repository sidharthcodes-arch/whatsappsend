const { Workspace, WORKSPACE_ROLES } = require("../models/Workspace.model");
const { User } = require("../models/User.model");
const { ApiError } = require("../utils/asyncHandler");
const {
  createUniqueWorkspaceSlug,
  seedWorkspaceTemplates,
} = require("./auth.service");

async function listUserWorkspaces(user) {
  const query =
    user?.platformRole === "super_admin" ? {} : { "members.userId": user?._id || user };
  return Workspace.find(query).sort({ createdAt: 1 }).lean();
}

async function createWorkspace({ name, userId }) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new ApiError(400, "Workspace name is required.");

  const slug = createUniqueWorkspaceSlug(cleanName);
  const workspace = await Workspace.create({
    name: cleanName,
    slug,
    ownerId: userId,
    members: [{ userId, role: "owner" }],
  });

  await seedWorkspaceTemplates(workspace._id, userId);
  return workspace.toObject();
}

async function selectDefaultWorkspace(userId, workspaceId) {
  await User.findByIdAndUpdate(userId, {
    $set: { defaultWorkspaceId: workspaceId },
  });
}

async function updateWorkspace(workspaceId, { name, settings }) {
  const update = {};
  if (typeof name === "string" && name.trim()) {
    update.name = name.trim();
  }

  if (settings && typeof settings === "object") {
    if (settings.dailyWhatsAppLimit !== undefined) {
      update["settings.dailyWhatsAppLimit"] = Math.max(
        1,
        Math.min(500, Number(settings.dailyWhatsAppLimit) || 15),
      );
    }
    if (settings.cooldownSec !== undefined) {
      update["settings.cooldownSec"] = Math.max(
        5,
        Math.min(300, Number(settings.cooldownSec) || 35),
      );
    }
    if (settings.defaultMaxReviews !== undefined) {
      update["settings.defaultMaxReviews"] = Math.max(
        0,
        Number(settings.defaultMaxReviews) || 200,
      );
    }
  }

  return Workspace.findByIdAndUpdate(
    workspaceId,
    { $set: update },
    { new: true },
  ).lean();
}

async function listWorkspaceMembers(workspaceId) {
  const workspace = await Workspace.findById(workspaceId)
    .populate("members.userId", "name email")
    .lean();

  return (workspace.members || []).map((m) => ({
    userId: m.userId?._id || m.userId,
    name: m.userId?.name || "Unknown",
    email: m.userId?.email || "",
    role: m.role,
    joinedAt: m.joinedAt,
  }));
}

async function addWorkspaceMember(workspace, { email, role }) {
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase();
  const targetRole = WORKSPACE_ROLES.includes(role) ? role : "member";

  if (targetRole === "owner") {
    throw new ApiError(400, "Cannot assign owner role via invite.");
  }
  if (!cleanEmail) throw new ApiError(400, "Member email is required.");

  const targetUser = await User.findOne({ email: cleanEmail }).lean();
  if (!targetUser) {
    throw new ApiError(404, "No registered user found with that email.");
  }

  const alreadyMember = (workspace.members || []).some(
    (m) => String(m.userId) === String(targetUser._id),
  );
  if (alreadyMember) {
    throw new ApiError(409, "User is already a member of this workspace.");
  }

  return Workspace.findByIdAndUpdate(
    workspace._id,
    { $push: { members: { userId: targetUser._id, role: targetRole } } },
    { new: true },
  ).lean();
}

module.exports = {
  listUserWorkspaces,
  createWorkspace,
  selectDefaultWorkspace,
  updateWorkspace,
  listWorkspaceMembers,
  addWorkspaceMember,
};
