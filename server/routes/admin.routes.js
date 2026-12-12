const express = require("express");
const adminController = require("../controllers/admin.controller");
const { protect, requireSuperAdmin } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(protect, requireSuperAdmin);

router.get("/overview", adminController.getOverview);

router.get("/workspaces", adminController.listWorkspaces);
router.patch("/workspaces/:workspaceId", adminController.updateWorkspace);
router.delete("/workspaces/:workspaceId", adminController.deleteWorkspace);

router.get("/users", adminController.listUsers);
router.patch("/users/:userId", adminController.updateUser);
router.delete("/users/:userId", adminController.deleteUser);

router.get("/settings", adminController.getSettings);
router.patch("/settings", adminController.updateSettings);

router.get("/credentials", adminController.getCredentials);
router.patch("/credentials", adminController.updateCredentials);
router.post("/credentials/test-alert", adminController.sendTestAlert);

module.exports = router;
