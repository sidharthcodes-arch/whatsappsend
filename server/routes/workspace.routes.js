const express = require("express");
const workspaceController = require("../controllers/workspace.controller");
const { protect } = require("../middleware/auth.middleware");
const {
  requireWorkspace,
  requireWorkspaceAdmin,
} = require("../middleware/workspace.middleware");

const router = express.Router();

router.use(protect);

router.get("/", workspaceController.listWorkspaces);
router.post("/", workspaceController.createWorkspace);
router.post(
  "/:workspaceId/select",
  requireWorkspace,
  workspaceController.selectDefaultWorkspace,
);
router.patch(
  "/:workspaceId",
  requireWorkspace,
  requireWorkspaceAdmin,
  workspaceController.updateWorkspace,
);
router.get(
  "/:workspaceId/members",
  requireWorkspace,
  workspaceController.listMembers,
);
router.post(
  "/:workspaceId/members",
  requireWorkspace,
  requireWorkspaceAdmin,
  workspaceController.addMember,
);

module.exports = router;
