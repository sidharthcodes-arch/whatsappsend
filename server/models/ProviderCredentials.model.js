const mongoose = require("mongoose");

const SEARCH_PROVIDERS = ["brave", "serper", "serpapi"];
const CREDENTIAL_PROVIDERS = ["brave", "serper", "serpapi", "resend"];

const credentialEntrySchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    encryptedApiKey: { type: String, default: "" },
    keyMask: { type: String, default: "" },
    periodLimit: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const providerCredentialsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "credentials",
    },
    providers: {
      brave: {
        type: credentialEntrySchema,
        default: () => ({ enabled: false, periodLimit: 900 }),
      },
      serper: {
        type: credentialEntrySchema,
        default: () => ({ enabled: false, periodLimit: 2400 }),
      },
      serpapi: {
        type: credentialEntrySchema,
        default: () => ({ enabled: false, periodLimit: 230 }),
      },
      resend: {
        type: credentialEntrySchema,
        default: () => ({ enabled: false, periodLimit: 0 }),
      },
    },
    providerOrder: {
      type: [String],
      default: () => ["brave", "serper", "serpapi"],
    },
    dailyEnrichLimit: {
      type: Number,
      default: 50,
      min: 0,
    },
    alerts: {
      alertEmail: { type: String, default: "", trim: true, lowercase: true },
      fromEmail: {
        type: String,
        default: "Bigri Batta <onboarding@resend.dev>",
        trim: true,
      },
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
  ProviderCredentials:
    mongoose.models.ProviderCredentials ||
    mongoose.model("ProviderCredentials", providerCredentialsSchema),
  SEARCH_PROVIDERS,
  CREDENTIAL_PROVIDERS,
};
