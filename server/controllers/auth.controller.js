const authService = require("../services/auth.service");
const { getGlobalSettings } = require("../services/globalSettings.service");
const { asyncHandler } = require("../utils/asyncHandler");

const getPublicConfig = asyncHandler(async (req, res) => {
  const settings = await getGlobalSettings();
  res.json({
    allowPublicSignup: settings.allowPublicSignup,
    maintenanceMode: settings.maintenanceMode,
  });
});

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body || {});
  res.status(201).json(result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body || {});
  res.json(result);
});

const getMe = asyncHandler(async (req, res) => {
  const result = await authService.getCurrentUserProfile(req.user);
  res.json(result);
});

module.exports = { getPublicConfig, register, login, getMe };
