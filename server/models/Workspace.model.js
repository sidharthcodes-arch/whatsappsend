const mongoose = require("mongoose");

const WORKSPACE_ROLES = ["owner", "admin", "member"];
const WORKSPACE_STATUSES = ["active", "suspended"];

const workspaceMemberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: WORKSPACE_ROLES,
      default: "member",
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Workspace name is required"],
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: WORKSPACE_STATUSES,
      default: "active",
      index: true,
    },
    members: {
      type: [workspaceMemberSchema],
      default: [],
    },
    settings: {
      dailyWhatsAppLimit: { type: Number, default: 15, min: 1, max: 500 },
      cooldownSec: { type: Number, default: 35, min: 5, max: 300 },
      defaultMaxReviews: { type: Number, default: 200, min: 0 },
    },
  },
  { timestamps: true },
);

workspaceSchema.index({ "members.userId": 1 });

module.exports = {
  Workspace:
    mongoose.models.Workspace || mongoose.model("Workspace", workspaceSchema),
  WORKSPACE_ROLES,
  WORKSPACE_STATUSES,
};
