const mongoose = require("mongoose");

const OUTREACH_CHANNELS = ["whatsapp", "instagram", "facebook", "email"];

const outreachLogSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
      index: true,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    channel: {
      type: String,
      enum: OUTREACH_CHANNELS,
      default: "whatsapp",
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Template",
      default: null,
    },
    note: {
      type: String,
      default: "",
      trim: true,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

outreachLogSchema.index({ workspaceId: 1, sentAt: -1 });
outreachLogSchema.index({ workspaceId: 1, channel: 1, sentAt: -1 });

module.exports = {
  OutreachLog:
    mongoose.models.OutreachLog ||
    mongoose.model("OutreachLog", outreachLogSchema),
  OUTREACH_CHANNELS,
};
