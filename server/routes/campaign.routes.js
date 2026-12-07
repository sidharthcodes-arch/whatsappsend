const express = require("express");
const campaignController = require("../controllers/campaign.controller");
const { protect } = require("../middleware/auth.middleware");
const { requireWorkspace } = require("../middleware/workspace.middleware");

const router = express.Router();

router.use(protect, requireWorkspace);

router.get("/", campaignController.listCampaigns);
router.post("/", campaignController.createCampaign);
router.patch("/:id", campaignController.updateCampaign);
router.delete("/:id", campaignController.deleteCampaign);

module.exports = router;
