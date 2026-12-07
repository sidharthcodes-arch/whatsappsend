const mongoose = require("mongoose");

const CAMPAIGN_STATUSES = ["active", "paused", "completed"];

const campaignSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Campaign name is required"],
      trim: true,
      maxlength: 120,
    },
    area: {
      type: String,
      default: "General",
      trim: true,
      index: true,
    },
    niche: {
      type: String,
      default: "",
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: "active",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

campaignSchema.index({ workspaceId: 1, name: 1 }, { unique: true });

module.exports = {
  Campaign:
    mongoose.models.Campaign || mongoose.model("Campaign", campaignSchema),
  CAMPAIGN_STATUSES,
};
