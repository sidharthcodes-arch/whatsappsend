import { CheckCircle2, Pencil, Plus, Star } from "lucide-react";
import { useState } from "react";
import TemplateEditorForm from "../components/TemplateEditorForm";

function SavedTemplateCard({
  tpl,
  isActiveDefault,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onSetDefault,
  onUseTemplate,
  onDeleteTemplate,
}) {
  const [selecting, setSelecting] = useState(false);

  async function handleSetDefaultClick() {
    setSelecting(true);
    try {
      await onSetDefault(tpl._id);
    } finally {
      setSelecting(false);
    }
  }

  if (isEditing) {
    return (
      <div className="soft-tile rounded-xl p-4 ring-1 ring-violet-500/40">
        <TemplateEditorForm
          initialTitle={tpl.title || ""}
          initialStageTag={tpl.stageTag || "General"}
          initialBody={tpl.body || ""}
          submitLabel="Save Changes"
          rows={5}
          onSubmit={async (payload) => {
            await onSaveEdit(tpl._id, payload);
            onCancelEdit();
          }}
          onCancel={onCancelEdit}
        />
      </div>
    );
  }

  return (
    <div
      className={`soft-tile rounded-xl p-4 flex flex-col justify-between gap-3.5 ${
        isActiveDefault ? "ring-1 ring-emerald-500/45" : ""
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="text-base font-semibold text-white">{tpl.title}</div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isActiveDefault && (
              <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 font-medium shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Default</span>
              </span>
            )}
            {tpl.stageTag && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-violet-950 text-violet-300 shadow-sm">
                {tpl.stageTag}
              </span>
            )}
          </div>
        </div>
        <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans max-h-40 overflow-y-auto leading-relaxed">
          {tpl.body}
        </pre>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 pt-2">
        <button
          type="button"
          onClick={() => onDeleteTemplate(tpl._id)}
          className="text-sm text-rose-400 hover:underline px-2 py-1 mr-auto"
        >
          Delete
        </button>
        {!isActiveDefault && (
          <button
            type="button"
            disabled={selecting}
            onClick={handleSetDefaultClick}
            className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-300 font-medium transition disabled:opacity-60"
          >
            <Star className="w-3.5 h-3.5" />
            <span>{selecting ? "Setting..." : "Set as Default"}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onStartEdit(tpl._id)}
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
  activeTemplateId,
  defaultTemplateBody,
  onCreateTemplate,
  onUpdateTemplate,
  onSetDefaultTemplate,
  onUseTemplate,
  onDeleteTemplate,
}) {
  const [editingId, setEditingId] = useState(null);
  const [creating, setCreating] = useState(false);

  return (
    <div className="glass-card rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Saved Message Templates
          </h3>
          <p className="text-xs sm:text-sm text-slate-400">
            The template marked <strong>Default</strong> is saved in your
            database and synced across Outreach and all devices.
          </p>
        </div>
        {!creating && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setCreating(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-950/60 transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Template</span>
          </button>
        )}
      </div>

      {creating && (
        <div className="soft-tile rounded-xl p-4 ring-1 ring-violet-500/40">
          <TemplateEditorForm
            initialTitle=""
            initialStageTag="Custom"
            initialBody={defaultTemplateBody || ""}
            submitLabel="Create Template"
            showDefaultToggle
            initialIsDefault
            rows={5}
            onSubmit={async (payload) => {
              await onCreateTemplate(payload);
              setCreating(false);
            }}
            onCancel={() => setCreating(false)}
          />
        </div>
      )}

      {templates.length === 0 ? (
        <div className="text-sm text-slate-400 py-8">
          No templates saved in this workspace yet. Click{" "}
          <strong>New Template</strong> above to create your default outreach
          message.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tpl) => (
            <SavedTemplateCard
              key={tpl._id}
              tpl={tpl}
              isActiveDefault={Boolean(tpl.isDefault || tpl._id === activeTemplateId)}
              isEditing={editingId === tpl._id}
              onStartEdit={(id) => {
                setCreating(false);
                setEditingId(id);
              }}
              onCancelEdit={() => setEditingId(null)}
              onSaveEdit={onUpdateTemplate}
              onSetDefault={onSetDefaultTemplate}
              onUseTemplate={onUseTemplate}
              onDeleteTemplate={onDeleteTemplate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
