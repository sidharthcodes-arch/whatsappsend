const express = require("express");
const analyticsController = require("../controllers/analytics.controller");
const { protect } = require("../middleware/auth.middleware");
const { requireWorkspace } = require("../middleware/workspace.middleware");

const router = express.Router();

router.use(protect, requireWorkspace);

router.get("/overview", analyticsController.getOverview);

module.exports = router;
