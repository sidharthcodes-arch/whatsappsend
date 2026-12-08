const mongoose = require("mongoose");

const globalSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "global",
    },
    allowPublicSignup: {
      type: Boolean,
      default: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

module.exports = {
  GlobalSettings:
    mongoose.models.GlobalSettings ||
    mongoose.model("GlobalSettings", globalSettingsSchema),
};
