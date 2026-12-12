const mongoose = require("mongoose");

const QUOTA_PROVIDERS = ["brave", "serper", "serpapi"];

const apiQuotaUsageSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: QUOTA_PROVIDERS,
      required: true,
    },
    periodKey: {
      type: String,
      required: true,
      trim: true,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    limit: {
      type: Number,
      required: true,
      min: 0,
    },
    dailyDate: {
      type: String,
      default: "",
    },
    dailyUsedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    warningEmailSentAt: {
      type: Date,
      default: null,
    },
    exhaustedEmailSentAt: {
      type: Date,
      default: null,
    },
    lastUsedAt: {
      type: Date,
      default: null,
    },
    lastError: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

apiQuotaUsageSchema.index({ provider: 1, periodKey: 1 }, { unique: true });

module.exports = {
  ApiQuotaUsage:
    mongoose.models.ApiQuotaUsage ||
    mongoose.model("ApiQuotaUsage", apiQuotaUsageSchema),
  QUOTA_PROVIDERS,
};
