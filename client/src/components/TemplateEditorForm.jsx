import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import TemplateTokenPills from "./TemplateTokenPills";

export default function TemplateEditorForm({
  initialTitle = "",
  initialStageTag = "General",
  initialBody = "",
  submitLabel = "Save Changes",
  savingLabel = "Saving...",
  showDefaultToggle = false,
  initialIsDefault = true,
  rows = 5,
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState(initialTitle);
  const [stageTag, setStageTag] = useState(initialStageTag || "General");
  const [body, setBody] = useState(initialBody);
  const [isDefault, setIsDefault] = useState(initialIsDefault);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const taRef = useRef(null);

  useEffect(() => {
    setTitle(initialTitle);
    setStageTag(initialStageTag || "General");
    setBody(initialBody);
    setIsDefault(initialIsDefault);
    setError("");
  }, [initialTitle, initialStageTag, initialBody, initialIsDefault]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError("Template title and message body are required.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        stageTag: stageTag.trim() || "General",
        body: body.trim(),
        ...(showDefaultToggle ? { isDefault } : {}),
      });
    } catch (err) {
      setError(err.message || "Failed to save template.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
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
            placeholder="e.g. Short Opener"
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
        rows={rows}
        required
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write your WhatsApp template..."
        className="w-full soft-inset rounded-xl p-3.5 text-sm sm:text-[15px] text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50 leading-relaxed resize-y"
      />

      {error && (
        <div className="text-xs text-rose-300 bg-rose-950/60 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {showDefaultToggle ? (
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="rounded border-slate-600 bg-[#130f26] text-violet-600 focus:ring-violet-500"
            />
            <span>Set as active default template</span>
          </label>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onCancel}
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
            <span>{saving ? savingLabel : submitLabel}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
