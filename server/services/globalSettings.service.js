const { GlobalSettings } = require("../models/GlobalSettings.model");

async function getGlobalSettings() {
  const doc = await GlobalSettings.findOneAndUpdate(
    { key: "global" },
    {
      $setOnInsert: {
        key: "global",
        allowPublicSignup: true,
        maintenanceMode: false,
      },
    },
    { upsert: true, new: true, lean: true },
  );

  return {
    allowPublicSignup: doc.allowPublicSignup !== false,
    maintenanceMode: Boolean(doc.maintenanceMode),
    updatedAt: doc.updatedAt || null,
  };
}

async function updateGlobalSettings({
  allowPublicSignup,
  maintenanceMode,
  updatedBy,
}) {
  const update = {};
  if (typeof allowPublicSignup === "boolean") {
    update.allowPublicSignup = allowPublicSignup;
  }
  if (typeof maintenanceMode === "boolean") {
    update.maintenanceMode = maintenanceMode;
  }
  if (updatedBy) {
    update.updatedBy = updatedBy;
  }

  const doc = await GlobalSettings.findOneAndUpdate(
    { key: "global" },
    {
      $set: update,
      $setOnInsert: { key: "global" },
    },
    { upsert: true, new: true, lean: true },
  );

  return {
    allowPublicSignup: doc.allowPublicSignup !== false,
    maintenanceMode: Boolean(doc.maintenanceMode),
    updatedAt: doc.updatedAt || null,
  };
}

module.exports = {
  getGlobalSettings,
  updateGlobalSettings,
};
