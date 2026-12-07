const { Template } = require("../models/Template.model");
const { ApiError } = require("../utils/asyncHandler");

async function listTemplates(workspaceId) {
  return Template.find({ workspaceId }).sort({ createdAt: -1 }).lean();
}

async function createTemplate({ workspaceId, userId, title, body, stageTag }) {
  const cleanTitle = String(title || "").trim();
  const cleanBody = String(body || "").trim();
  const cleanTag = String(stageTag || "General").trim();

  if (!cleanTitle || !cleanBody) {
    throw new ApiError(400, "Template title and body are required.");
  }

  const template = await Template.create({
    workspaceId,
    title: cleanTitle,
    body: cleanBody,
    stageTag: cleanTag,
    createdBy: userId,
  });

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

  const template = await Template.findOneAndUpdate(
    { _id: templateId, workspaceId },
    { $set: update },
    { new: true },
  ).lean();

  if (!template) throw new ApiError(404, "Template not found.");
  return template;
}

async function deleteTemplate(workspaceId, templateId) {
  const template = await Template.findOneAndDelete({
    _id: templateId,
    workspaceId,
  }).lean();
  if (!template) throw new ApiError(404, "Template not found.");
}

module.exports = {
  listTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
};
