const workspaceService = require("../services/workspace.service");
const { asyncHandler } = require("../utils/asyncHandler");

const listWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await workspaceService.listUserWorkspaces(req.user._id);
  res.json({ workspaces });
});

const createWorkspace = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.createWorkspace({
    name: req.body?.name,
    userId: req.user._id,
  });
  res.status(201).json({ workspace });
});

const selectDefaultWorkspace = asyncHandler(async (req, res) => {
  await workspaceService.selectDefaultWorkspace(
    req.user._id,
    req.workspace._id,
  );
  res.json({ ok: true, workspace: req.workspace });
});

const updateWorkspace = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.updateWorkspace(
    req.workspace._id,
    req.body || {},
  );
  res.json({ workspace });
});

const listMembers = asyncHandler(async (req, res) => {
  const members = await workspaceService.listWorkspaceMembers(
    req.workspace._id,
  );
  res.json({ members });
});

const addMember = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.addWorkspaceMember(
    req.workspace,
    req.body || {},
  );
  res.status(201).json({ workspace });
});

module.exports = {
  listWorkspaces,
  createWorkspace,
  selectDefaultWorkspace,
  updateWorkspace,
  listMembers,
  addMember,
};
