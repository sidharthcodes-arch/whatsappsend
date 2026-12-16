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
      default: null,
      trim: true,
    },
    dedupKey: {
      type: String,
      default: null,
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

// Partial unique indexes isolate duplicate checks per workspace while allowing multiple no-phone leads
leadSchema.index(
  { workspaceId: 1, phone: 1 },
  {
    unique: true,
    partialFilterExpression: { phone: { $type: "string" } },
  },
);
leadSchema.index(
  { workspaceId: 1, dedupKey: 1 },
  {
    unique: true,
    partialFilterExpression: { dedupKey: { $type: "string" } },
  },
);
leadSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });
leadSchema.index({ workspaceId: 1, socialsCheckedAt: 1 });

const Lead = mongoose.models.Lead || mongoose.model("Lead", leadSchema);

let ensureIndexesPromise = null;

/**
 * Migrates legacy non-partial workspaceId_1_phone_1 unique index once per process
 * so multiple no-phone leads (phone: null) can coexist in a workspace.
 */
async function ensureLeadIndexes() {
  if (ensureIndexesPromise) return ensureIndexesPromise;
  ensureIndexesPromise = (async () => {
    const indexes = await Lead.collection.indexes().catch(() => []);
    const legacyPhoneIdx = indexes.find(
      (idx) =>
        idx.name === "workspaceId_1_phone_1" && !idx.partialFilterExpression,
    );
    if (legacyPhoneIdx) {
      await Lead.updateMany({ phone: "" }, { $set: { phone: null } });
      await Lead.collection.dropIndex("workspaceId_1_phone_1");
    }
    await Lead.syncIndexes();
  })().catch((err) => {
    ensureIndexesPromise = null;
    throw err;
  });
  return ensureIndexesPromise;
}

module.exports = {
  Lead,
  LEAD_STATUSES,
  ensureLeadIndexes,
};
