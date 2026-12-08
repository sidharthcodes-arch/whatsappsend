const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { User } = require("../models/User.model");
const { Workspace } = require("../models/Workspace.model");
const { Template } = require("../models/Template.model");
const { ApiError } = require("../utils/asyncHandler");
const { signAuthToken } = require("../utils/token");
const { slugify } = require("../utils/normalize");
const { isSuperAdminEmail } = require("../utils/superAdmin");
const { getGlobalSettings } = require("./globalSettings.service");

const DEFAULT_TEMPLATES = [
  {
    title: "Short Conversation Opener",
    stageTag: "Opener",
    body: "Hi {name} team! Quick question — how are you currently handling customer inquiries and daily bookings at {name}?",
  },
  {
    title: "No-Website / Social-Only Follow-Up",
    stageTag: "Follow-up",
    body: "Hi {name} team! I noticed your {category} profile on Google Maps ({rating}★, {reviews} reviews) doesn't have a standalone website yet. Happy to share a quick 30-second preview if you're exploring ways to get direct inquiries.",
  },
];

function sanitizeUser(userDoc) {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    platformRole: userDoc.platformRole || "user",
    isActive: userDoc.isActive !== false,
    defaultWorkspaceId: userDoc.defaultWorkspaceId,
    createdAt: userDoc.createdAt,
  };
}

async function syncSuperAdminRoleIfNeeded(userDoc) {
  if (!userDoc) return userDoc;
  if (
    isSuperAdminEmail(userDoc.email) &&
    (userDoc.platformRole !== "super_admin" || userDoc.isActive === false)
  ) {
    await User.findByIdAndUpdate(userDoc._id, {
      $set: { platformRole: "super_admin", isActive: true },
    });
    userDoc.platformRole = "super_admin";
    userDoc.isActive = true;
  }
  return userDoc;
}

async function fetchAccessibleWorkspaces(userDoc) {
  const query =
    userDoc.platformRole === "super_admin"
      ? {}
      : { "members.userId": userDoc._id };
  return Workspace.find(query).sort({ createdAt: 1 }).lean();
}

function createUniqueWorkspaceSlug(baseName) {
  const base = slugify(baseName) || "workspace";
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base}-${suffix}`;
}

async function seedWorkspaceTemplates(workspaceId, userId) {
  await Template.insertMany(
    DEFAULT_TEMPLATES.map((t) => ({
      ...t,
      workspaceId,
      createdBy: userId,
    })),
  );
}

async function registerUser({ name, email, password, workspaceName }) {
  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase();
  const rawPassword = String(password || "");
  const cleanWorkspaceName =
    String(workspaceName || "").trim() || `${cleanName}'s Workspace`;

  if (!cleanName) throw new ApiError(400, "Name is required.");
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new ApiError(400, "Valid email is required.");
  }
  if (rawPassword.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters.");
  }

  const isSuperAdminBootstrap = isSuperAdminEmail(cleanEmail);
  const globalSettings = await getGlobalSettings();

  if (!isSuperAdminBootstrap && globalSettings.maintenanceMode) {
    throw new ApiError(
      503,
      "Platform is currently under maintenance. Please try again later.",
    );
  }
  if (!isSuperAdminBootstrap && !globalSettings.allowPublicSignup) {
    throw new ApiError(
      403,
      "Public signups are currently disabled by the administrator.",
    );
  }

  const existing = await User.findOne({ email: cleanEmail }).lean();
  if (existing) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);
  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    platformRole: isSuperAdminBootstrap ? "super_admin" : "user",
    isActive: true,
  });

  if (!isSuperAdminBootstrap) {
    const slug = createUniqueWorkspaceSlug(cleanWorkspaceName);
    const workspace = await Workspace.create({
      name: cleanWorkspaceName,
      slug,
      ownerId: user._id,
      members: [{ userId: user._id, role: "owner" }],
    });

    user.defaultWorkspaceId = workspace._id;
    await user.save();
    await seedWorkspaceTemplates(workspace._id, user._id);
  }

  const workspaces = await fetchAccessibleWorkspaces(user);

  return {
    token: signAuthToken(user._id),
    user: sanitizeUser(user),
    workspaces,
  };
}

async function loginUser({ email, password }) {
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase();
  const rawPassword = String(password || "");

  if (!cleanEmail || !rawPassword) {
    throw new ApiError(400, "Email and password are required.");
  }

  const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");
  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const valid = await bcrypt.compare(rawPassword, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, "Invalid email or password.");
  }

  await syncSuperAdminRoleIfNeeded(user);

  if (user.isActive === false) {
    throw new ApiError(
      403,
      "Your account has been deactivated. Please contact the administrator.",
    );
  }

  const globalSettings = await getGlobalSettings();
  if (globalSettings.maintenanceMode && user.platformRole !== "super_admin") {
    throw new ApiError(
      503,
      "Platform is currently under maintenance. Please try again later.",
    );
  }

  const workspaces = await fetchAccessibleWorkspaces(user);

  return {
    token: signAuthToken(user._id),
    user: sanitizeUser(user),
    workspaces,
  };
}

async function getCurrentUserProfile(user) {
  const workspaces = await fetchAccessibleWorkspaces(user);

  return {
    user: sanitizeUser(user),
    workspaces,
  };
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUserProfile,
  createUniqueWorkspaceSlug,
  seedWorkspaceTemplates,
  sanitizeUser,
  syncSuperAdminRoleIfNeeded,
};
