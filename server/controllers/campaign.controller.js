const campaignService = require("../services/campaign.service");
const { asyncHandler } = require("../utils/asyncHandler");

const listCampaigns = asyncHandler(async (req, res) => {
  const campaigns = await campaignService.listCampaignsWithStats(
    req.workspace._id,
  );
  res.json({ campaigns });
});

const createCampaign = asyncHandler(async (req, res) => {
  const campaign = await campaignService.createCampaign({
    workspaceId: req.workspace._id,
    userId: req.user._id,
    ...(req.body || {}),
  });
  res.status(201).json({ campaign });
});

const updateCampaign = asyncHandler(async (req, res) => {
  const campaign = await campaignService.updateCampaign(
    req.workspace._id,
    req.params.id,
    req.body || {},
  );
  res.json({ campaign });
});

const deleteCampaign = asyncHandler(async (req, res) => {
  await campaignService.deleteCampaign(
    req.workspace._id,
    req.params.id,
    req.query.deleteLeads === "true",
  );
  res.json({ ok: true });
});

module.exports = {
  listCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
};
