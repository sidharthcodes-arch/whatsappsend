const mongoose = require("mongoose");
const { Workspace } = require("../models/Workspace.model");
const { ApiError, asyncHandler } = require("../utils/asyncHandler");

/**
 * Resolves the active workspace from x-workspace-id header (or user's default)
 * and verifies that the authenticated user is a member of that workspace
 * (or a platform super_admin viewing workspaces).
 */
const requireWorkspace = asyncHandler(async (req, res, next) => {
  const workspaceId =
    req.headers["x-workspace-id"] ||
    req.params.workspaceId ||
    req.query.workspaceId ||
    req.user?.defaultWorkspaceId;

  if (!workspaceId || !mongoose.isValidObjectId(workspaceId)) {
    throw new ApiError(400, "Valid workspace ID is required.");
  }

  const workspace = await Workspace.findById(workspaceId).lean();
  if (!workspace) {
    throw new ApiError(404, "Workspace not found.");
  }

  if (req.user?.platformRole === "super_admin") {
    req.workspace = workspace;
    req.workspaceRole = "owner";
    return next();
  }

  if (workspace.status === "suspended") {
    throw new ApiError(
      403,
      "This workspace has been suspended by an administrator.",
    );
  }

  const member = (workspace.members || []).find(
    (m) => String(m.userId) === String(req.user._id),
  );
  if (!member) {
    throw new ApiError(403, "You do not have access to this workspace.");
  }

  req.workspace = workspace;
  req.workspaceRole = member.role;
  next();
});

function requireWorkspaceAdmin(req, res, next) {
  if (req.workspaceRole !== "owner" && req.workspaceRole !== "admin") {
    return next(
      new ApiError(403, "Workspace owner or admin privileges required."),
    );
  }
  return next();
}

module.exports = { requireWorkspace, requireWorkspaceAdmin };
