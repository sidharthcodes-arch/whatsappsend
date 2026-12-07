const { User } = require("../models/User.model");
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

  req.user = user;
  next();
});

module.exports = { protect };
