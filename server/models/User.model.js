const mongoose = require("mongoose");

const PLATFORM_ROLES = ["user", "super_admin"];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    platformRole: {
      type: String,
      enum: PLATFORM_ROLES,
      default: "user",
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    defaultWorkspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
    },
  },
  { timestamps: true },
);

module.exports = {
  User: mongoose.models.User || mongoose.model("User", userSchema),
  PLATFORM_ROLES,
};
