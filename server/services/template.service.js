const { Template } = require("../models/Template.model");
const { ApiError } = require("../utils/asyncHandler");

async function markOnlyDefault(workspaceId, templateId) {
  await Template.updateMany(
    { workspaceId, _id: { $ne: templateId }, isDefault: true },
    { $set: { isDefault: false } },
  );
  return Template.findOneAndUpdate(
    { _id: templateId, workspaceId },
    { $set: { isDefault: true } },
    { new: true },
  ).lean();
}

async function listTemplates(workspaceId) {
  return Template.find({ workspaceId }).sort({ createdAt: -1 }).lean();
}

async function createTemplate({
  workspaceId,
  userId,
  title,
  body,
  stageTag,
  isDefault,
}) {
  const cleanTitle = String(title || "").trim();
  const cleanBody = String(body || "").trim();
  const cleanTag = String(stageTag || "General").trim() || "General";

  if (!cleanTitle || !cleanBody) {
    throw new ApiError(400, "Template title and body are required.");
  }

  const hasDefault = await Template.exists({ workspaceId, isDefault: true });
  const shouldSetDefault = isDefault === true || !hasDefault;

  const template = await Template.create({
    workspaceId,
    title: cleanTitle,
    body: cleanBody,
    stageTag: cleanTag,
    isDefault: shouldSetDefault,
    createdBy: userId,
  });

  if (shouldSetDefault) {
    await Template.updateMany(
      { workspaceId, _id: { $ne: template._id }, isDefault: true },
      { $set: { isDefault: false } },
    );
  }

  return template.toObject();
}

async function updateTemplate(workspaceId, templateId, payload) {
  const update = {};
  if (typeof payload?.title === "string" && payload.title.trim()) {
    update.title = payload.title.trim();
  }
  if (typeof payload?.body === "string" && payload.body.trim()) {
    update.body = payload.body.trim();
  }
  if (typeof payload?.stageTag === "string" && payload.stageTag.trim()) {
    update.stageTag = payload.stageTag.trim();
  }

  const existing = await Template.findOne({ _id: templateId, workspaceId }).lean();
  if (!existing) throw new ApiError(404, "Template not found.");

  if (Object.keys(update).length > 0) {
    await Template.updateOne({ _id: templateId, workspaceId }, { $set: update });
  }

  if (payload?.isDefault === true) {
    return markOnlyDefault(workspaceId, templateId);
  }

  return Template.findOne({ _id: templateId, workspaceId }).lean();
}

async function setDefaultTemplate(workspaceId, templateId) {
  const existing = await Template.findOne({ _id: templateId, workspaceId }).lean();
  if (!existing) throw new ApiError(404, "Template not found.");
  return markOnlyDefault(workspaceId, templateId);
}

async function deleteTemplate(workspaceId, templateId) {
  const template = await Template.findOneAndDelete({
    _id: templateId,
    workspaceId,
  }).lean();
  if (!template) throw new ApiError(404, "Template not found.");

  if (template.isDefault) {
    const fallback = await Template.findOne({ workspaceId })
      .sort({ createdAt: -1 })
      .select("_id")
      .lean();
    if (fallback) {
      await Template.updateOne(
        { _id: fallback._id, workspaceId },
        { $set: { isDefault: true } },
      );
    }
  }
}

module.exports = {
  listTemplates,
  createTemplate,
  updateTemplate,
  setDefaultTemplate,
  deleteTemplate,
};
