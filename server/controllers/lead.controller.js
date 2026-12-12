const leadService = require("../services/lead.service");
const socialEnrichService = require("../services/socialEnrich.service");
const { asyncHandler } = require("../utils/asyncHandler");

const listLeads = asyncHandler(async (req, res) => {
  const result = await leadService.listLeads(req.workspace._id, req.query);
  res.json(result);
});

const importLeads = asyncHandler(async (req, res) => {
  const result = await leadService.importLeads({
    workspaceId: req.workspace._id,
    userId: req.user._id,
    payload: req.body || {},
  });
  res.status(201).json(result);
});

const updateLead = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLead(
    req.workspace._id,
    req.params.id,
    req.body || {},
  );
  res.json({ lead });
});

const logOutreach = asyncHandler(async (req, res) => {
  const result = await leadService.logOutreach({
    workspace: req.workspace,
    userId: req.user._id,
    leadId: req.params.id,
    payload: req.body || {},
  });
  res.json(result);
});

const deleteLead = asyncHandler(async (req, res) => {
  await leadService.deleteLead(req.workspace._id, req.params.id);
  res.json({ ok: true });
});

const bulkDeleteLeads = asyncHandler(async (req, res) => {
  const deletedCount = await leadService.bulkDeleteLeads(
    req.workspace._id,
    req.query,
  );
  res.json({ ok: true, deletedCount });
});

const getEnrichQuota = asyncHandler(async (req, res) => {
  const quotas = await socialEnrichService.getEnrichQuotaStatus();
  res.json(quotas);
});

const enrichSocials = asyncHandler(async (req, res) => {
  const result = await socialEnrichService.enrichWorkspaceLeads({
    workspaceId: req.workspace._id,
    campaignId: req.body?.campaignId,
    leadIds: req.body?.leadIds,
    limit: req.body?.limit,
    force: Boolean(req.body?.force),
  });
  res.json(result);
});

module.exports = {
  listLeads,
  importLeads,
  updateLead,
  logOutreach,
  deleteLead,
  bulkDeleteLeads,
  getEnrichQuota,
  enrichSocials,
};
