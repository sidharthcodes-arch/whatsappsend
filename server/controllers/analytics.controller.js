const analyticsService = require("../services/analytics.service");
const { asyncHandler } = require("../utils/asyncHandler");

const getOverview = asyncHandler(async (req, res) => {
  const overview = await analyticsService.getWorkspaceOverview(req.workspace);
  res.json(overview);
});

module.exports = { getOverview };
