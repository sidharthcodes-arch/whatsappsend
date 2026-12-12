const mongoose = require("mongoose");

const LEAD_STATUSES = [
  "pending",
  "sent",
  "replied",
  "demo",
  "won",
  "ignored",
];

const leadSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
      default: null,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    displayPhone: { type: String, default: "", trim: true },
    waPhone: { type: String, default: "", trim: true },
    businessName: { type: String, required: true, trim: true },
    category: { type: String, default: "", trim: true, index: true },
    area: { type: String, default: "General", trim: true, index: true },
    socials: {
      website: { type: String, default: "", trim: true },
      instagram: { type: String, default: "", trim: true },
      facebook: { type: String, default: "", trim: true },
    },
    socialsCheckedAt: { type: Date, default: null },
    socialsSources: {
      instagram: { type: String, default: "" },
      facebook: { type: String, default: "" },
    },
    metrics: {
      rating: { type: String, default: "", trim: true },
      reviews: { type: String, default: "", trim: true },
      reviewCount: { type: Number, default: null },
    },
    address: { type: String, default: "", trim: true },
    mapsUrl: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: "pending",
      index: true,
    },
    notes: { type: String, default: "" },
    sentCount: { type: Number, default: 0 },
    lastChannel: { type: String, default: "" },
    lastContactedAt: { type: Date, default: null },
    nextFollowupAt: { type: Date, default: null },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

// Compound unique key isolates duplicate checks per workspace
leadSchema.index({ workspaceId: 1, phone: 1 }, { unique: true });
leadSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });
leadSchema.index({ workspaceId: 1, socialsCheckedAt: 1 });

module.exports = {
  Lead: mongoose.models.Lead || mongoose.model("Lead", leadSchema),
  LEAD_STATUSES,
};
