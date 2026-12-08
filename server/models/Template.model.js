const mongoose = require("mongoose");

const templateSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Template title is required"],
      trim: true,
      maxlength: 100,
    },
    body: {
      type: String,
      required: [true, "Template body is required"],
    },
    stageTag: {
      type: String,
      default: "General",
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

templateSchema.index({ workspaceId: 1, isDefault: 1 });

module.exports = {
  Template:
    mongoose.models.Template || mongoose.model("Template", templateSchema),
};
