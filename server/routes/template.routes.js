const express = require("express");
const templateController = require("../controllers/template.controller");
const { protect } = require("../middleware/auth.middleware");
const { requireWorkspace } = require("../middleware/workspace.middleware");

const router = express.Router();

router.use(protect, requireWorkspace);

router.get("/", templateController.listTemplates);
router.post("/", templateController.createTemplate);
router.patch("/:id", templateController.updateTemplate);
router.patch("/:id/default", templateController.setDefaultTemplate);
router.delete("/:id", templateController.deleteTemplate);

module.exports = router;
