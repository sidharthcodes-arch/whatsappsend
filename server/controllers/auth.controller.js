const authService = require("../services/auth.service");
const { asyncHandler } = require("../utils/asyncHandler");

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

module.exports = { register, login, getMe };
