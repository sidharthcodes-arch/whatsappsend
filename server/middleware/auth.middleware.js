const { User } = require("../models/User.model");
const { getGlobalSettings } = require("../services/globalSettings.service");
const { syncSuperAdminRoleIfNeeded } = require("../services/auth.service");
const { ApiError, asyncHandler } = require("../utils/asyncHandler");
const { verifyAuthToken } = require("../utils/token");

/**
 * Verifies the Bearer JWT and attaches req.user.
 */
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required.");
  }

  const token = header.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Authentication token missing.");
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    throw new ApiError(401, "Invalid or expired token.");
  }

  const user = await User.findById(payload.sub).lean();
  if (!user) {
    throw new ApiError(401, "User account no longer exists.");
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

  req.user = user;
  next();
});

function requireSuperAdmin(req, res, next) {
  if (req.user?.platformRole !== "super_admin") {
    return next(new ApiError(403, "Super admin privileges required."));
  }
  return next();
}

module.exports = { protect, requireSuperAdmin };
