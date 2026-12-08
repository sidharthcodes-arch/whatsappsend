const templateService = require("../services/template.service");
const { asyncHandler } = require("../utils/asyncHandler");

const listTemplates = asyncHandler(async (req, res) => {
  const templates = await templateService.listTemplates(req.workspace._id);
  res.json({ templates });
});

const createTemplate = asyncHandler(async (req, res) => {
  const template = await templateService.createTemplate({
    workspaceId: req.workspace._id,
    userId: req.user._id,
    ...(req.body || {}),
  });
  res.status(201).json({ template });
});

const updateTemplate = asyncHandler(async (req, res) => {
  const template = await templateService.updateTemplate(
    req.workspace._id,
    req.params.id,
    req.body || {},
  );
  res.json({ template });
});

const setDefaultTemplate = asyncHandler(async (req, res) => {
  const template = await templateService.setDefaultTemplate(
    req.workspace._id,
    req.params.id,
  );
  res.json({ template });
});

const deleteTemplate = asyncHandler(async (req, res) => {
  await templateService.deleteTemplate(req.workspace._id, req.params.id);
  res.json({ ok: true });
});

module.exports = {
  listTemplates,
  createTemplate,
  updateTemplate,
  setDefaultTemplate,
  deleteTemplate,
};
