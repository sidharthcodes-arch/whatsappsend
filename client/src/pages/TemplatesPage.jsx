import { Check, Pencil, X } from "lucide-react";
import { useRef, useState } from "react";
import TemplateTokenPills from "../components/TemplateTokenPills";

function SavedTemplateCard({
  tpl,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onUseTemplate,
  onDeleteTemplate,
}) {
  const [title, setTitle] = useState(tpl.title || "");
  const [stageTag, setStageTag] = useState(tpl.stageTag || "General");
  const [body, setBody] = useState(tpl.body || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const taRef = useRef(null);

  function openEditor() {
    setTitle(tpl.title || "");
    setStageTag(tpl.stageTag || "General");
    setBody(tpl.body || "");
    setError("");
    onStartEdit(tpl._id);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError("Title and message body are required.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSaveEdit(tpl._id, {
        title: title.trim(),
        stageTag: stageTag.trim() || "General",
        body: body.trim(),
      });
      onCancelEdit();
    } catch (err) {
      setError(err.message || "Failed to update template.");
    } finally {
      setSaving(false);
    }
  }

  if (isEditing) {
    return (
      <form
        onSubmit={handleSubmit}
        className="soft-tile rounded-xl p-4 flex flex-col gap-3.5 ring-1 ring-violet-500/40"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">
              Template Title
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Tag / Stage
            </label>
            <input
              type="text"
              maxLength={40}
              value={stageTag}
              onChange={(e) => setStageTag(e.target.value)}
              placeholder="General"
              className="w-full soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
        </div>

        <TemplateTokenPills
          textareaRef={taRef}
          value={body}
          onChange={setBody}
        />

        <textarea
          ref={taRef}
          rows={5}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full soft-inset rounded-xl p-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50 leading-relaxed resize-y"
        />

        {error && (
          <div className="text-xs text-rose-300 bg-rose-950/60 px-3 py-2 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={saving}
            className="inline-flex items-center gap-1 text-sm px-3 py-2 rounded-xl bg-[#191430] hover:bg-[#231c42] text-slate-300 transition"
          >
            <X className="w-4 h-4" />
            <span>Cancel</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold shadow-md transition disabled:opacity-60"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="soft-tile rounded-xl p-4 flex flex-col justify-between gap-3.5">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="text-base font-semibold text-white">{tpl.title}</div>
          {tpl.stageTag && (
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-violet-950 text-violet-300 shadow-sm shrink-0">
              {tpl.stageTag}
            </span>
          )}
        </div>
        <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans max-h-40 overflow-y-auto leading-relaxed">
          {tpl.body}
        </pre>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 pt-2">
        <button
          type="button"
          onClick={() => onDeleteTemplate(tpl._id)}
          className="text-sm text-rose-400 hover:underline px-2 py-1"
        >
          Delete
        </button>
        <button
          type="button"
          onClick={openEditor}
          className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-xl bg-[#191430] hover:bg-[#241d44] text-slate-200 font-medium transition"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Edit</span>
        </button>
        <button
          type="button"
          onClick={() => onUseTemplate(tpl)}
          className="text-sm px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold shadow-md transition"
        >
          Use in Outreach
        </button>
      </div>
    </div>
  );
}

export default function TemplatesPage({
  templates,
  onSaveCurrent,
  onUpdateTemplate,
  onUseTemplate,
  onDeleteTemplate,
}) {
  const [editingId, setEditingId] = useState(null);

  return (
    <div className="glass-card rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Saved Message Templates
          </h3>
          <p className="text-xs sm:text-sm text-slate-400">
            Workspace templates supporting {"{name}"}, {"{category}"},{" "}
            {"{area}"}, {"{rating}"}, {"{reviews}"}, {"{website}"},{" "}
            {"{instagram}"}, {"{facebook}"}, and {"{address}"}.
          </p>
        </div>
        <button
          type="button"
          onClick={onSaveCurrent}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-950/60 transition"
        >
          + Save Current Outreach Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="text-sm text-slate-400 py-8">
          No templates saved in this workspace yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tpl) => (
            <SavedTemplateCard
              key={tpl._id}
              tpl={tpl}
              isEditing={editingId === tpl._id}
              onStartEdit={setEditingId}
              onCancelEdit={() => setEditingId(null)}
              onSaveEdit={onUpdateTemplate}
              onUseTemplate={onUseTemplate}
              onDeleteTemplate={onDeleteTemplate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
