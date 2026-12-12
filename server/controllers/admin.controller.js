const adminService = require("../services/admin.service");
const providerCredentialsService = require("../services/providerCredentials.service");
const emailService = require("../services/email.service");
const { asyncHandler } = require("../utils/asyncHandler");

const getOverview = asyncHandler(async (req, res) => {
  const overview = await adminService.getPlatformOverview();
  res.json(overview);
});

const listWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await adminService.listAllWorkspaces();
  res.json({ workspaces });
});

const updateWorkspace = asyncHandler(async (req, res) => {
  const workspace = await adminService.updateWorkspaceByAdmin(
    req.params.workspaceId,
    req.body || {},
  );
  res.json({ workspace });
});

const deleteWorkspace = asyncHandler(async (req, res) => {
  const result = await adminService.deleteWorkspaceByAdmin(
    req.params.workspaceId,
  );
  res.json(result);
});

const listUsers = asyncHandler(async (req, res) => {
  const users = await adminService.listAllUsers();
  res.json({ users });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserByAdmin(
    req.params.userId,
    req.user,
    req.body || {},
  );
  res.json({ user });
});

const deleteUser = asyncHandler(async (req, res) => {
  const result = await adminService.deleteUserByAdmin(
    req.params.userId,
    req.user,
  );
  res.json(result);
});

const getSettings = asyncHandler(async (req, res) => {
  const settings = await adminService.getGlobalSettings();
  res.json({ settings });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await adminService.updateGlobalSettings({
    allowPublicSignup: req.body?.allowPublicSignup,
    maintenanceMode: req.body?.maintenanceMode,
    updatedBy: req.user._id,
  });
  res.json({ settings });
});

const getCredentials = asyncHandler(async (req, res) => {
  const credentials = await providerCredentialsService.getMaskedCredentials();
  res.json({ credentials });
});

const updateCredentials = asyncHandler(async (req, res) => {
  const credentials = await providerCredentialsService.updateCredentials({
    providers: req.body?.providers,
    providerOrder: req.body?.providerOrder,
    dailyEnrichLimit: req.body?.dailyEnrichLimit,
    alerts: req.body?.alerts,
    updatedBy: req.user._id,
  });
  res.json({ credentials });
});

const sendTestAlert = asyncHandler(async (req, res) => {
  const result = await emailService.sendTestAlertEmail();
  res.json(result);
});

module.exports = {
  getOverview,
  listWorkspaces,
  updateWorkspace,
  deleteWorkspace,
  listUsers,
  updateUser,
  deleteUser,
  getSettings,
  updateSettings,
  getCredentials,
  updateCredentials,
  sendTestAlert,
};
