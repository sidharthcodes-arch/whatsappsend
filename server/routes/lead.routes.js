const express = require("express");
const leadController = require("../controllers/lead.controller");
const { protect } = require("../middleware/auth.middleware");
const { requireWorkspace } = require("../middleware/workspace.middleware");

const router = express.Router();

router.use(protect, requireWorkspace);

router.get("/", leadController.listLeads);
router.get("/enrich-quota", leadController.getEnrichQuota);
router.post("/enrich-socials", leadController.enrichSocials);
router.post("/import", leadController.importLeads);
router.patch("/:id", leadController.updateLead);
router.post("/:id/outreach", leadController.logOutreach);
router.delete("/:id", leadController.deleteLead);
router.delete("/", leadController.bulkDeleteLeads);

module.exports = router;
