import { Check, Copy, Lock, Pencil, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import TemplateEditorForm from "./TemplateEditorForm";

export default function TemplateCard({
  templates,
  activeTemplate,
  fallbackTemplate,
  onSelectDefault,
  onUpdateTemplate,
  onCreateTemplate,
  onCopyTemplate,
}) {
  const [mode, setMode] = useState("view"); // "view" | "edit" | "create"
  const [selecting, setSelecting] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  const displayedBody = activeTemplate?.body || fallbackTemplate;

  useEffect(() => {
    return () => clearTimeout(copyTimerRef.current);
  }, []);

  async function handleDropdownChange(e) {
    const nextId = e.target.value;
    if (!nextId || nextId === activeTemplate?._id) return;
    setSelecting(true);
    try {
      await onSelectDefault(nextId);
    } finally {
      setSelecting(false);
    }
  }

  async function handleCopyClick() {
    const ok = await onCopyTemplate?.(displayedBody);
    if (!ok) return;
    setCopied(true);
    clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="xl:col-span-7 glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-md shadow-violet-950/60">
              2
            </span>
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-100">
              Message Template
            </h2>
            {activeTemplate?.stageTag && mode === "view" && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-950 text-violet-300">
                {activeTemplate.stageTag}
              </span>
            )}
          </div>

          {mode === "view" && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyClick}
                className={`inline-flex items-center gap-1.5 text-xs sm:text-sm px-3 py-1.5 rounded-xl font-medium transition ${
                  copied
                    ? "bg-emerald-950/80 text-emerald-300"
                    : "bg-[#191430] hover:bg-[#241d44] text-slate-200"
                }`}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("edit")}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm px-3 py-1.5 rounded-xl bg-[#191430] hover:bg-[#241d44] text-slate-200 font-medium transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{activeTemplate ? "Edit" : "Edit & Save"}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("create")}
                className="inline-flex items-center gap-1 text-xs sm:text-sm px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/35 text-violet-200 font-medium transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save New</span>
              </button>
            </div>
          )}
        </div>

        {mode === "view" && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <label
              htmlFor="outreach-template-select"
              className="text-xs text-slate-400 shrink-0"
            >
              Active Template:
            </label>
            <select
              id="outreach-template-select"
              value={activeTemplate?._id || ""}
              disabled={templates.length === 0 || selecting}
              onChange={handleDropdownChange}
              className="w-full sm:flex-1 soft-inset rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 disabled:opacity-60"
            >
              {templates.length === 0 ? (
                <option value="">
                  Starter Template (click Edit &amp; Save to store in DB)
                </option>
              ) : (
                templates.map((tpl) => (
                  <option key={tpl._id} value={tpl._id} className="bg-[#120d26]">
                    {tpl.title}
                    {tpl.stageTag ? ` (${tpl.stageTag})` : ""}
                    {tpl.isDefault ? " ★" : ""}
                  </option>
                ))
              )}
            </select>
          </div>
        )}
      </div>

      {mode === "edit" && (
        <TemplateEditorForm
          initialTitle={activeTemplate?.title || "Primary Outreach"}
          initialStageTag={activeTemplate?.stageTag || "Opener"}
          initialBody={displayedBody}
          submitLabel={activeTemplate ? "Save Changes" : "Save as Default"}
          rows={6}
          onSubmit={async (payload) => {
            if (activeTemplate) {
              await onUpdateTemplate(activeTemplate._id, payload);
            } else {
              await onCreateTemplate({ ...payload, isDefault: true });
            }
            setMode("view");
          }}
          onCancel={() => setMode("view")}
        />
      )}

      {mode === "create" && (
        <TemplateEditorForm
          initialTitle=""
          initialStageTag="Custom"
          initialBody={displayedBody}
          submitLabel="Save New Template"
          showDefaultToggle
          initialIsDefault
          rows={6}
          onSubmit={async (payload) => {
            await onCreateTemplate(payload);
            setMode("view");
          }}
          onCancel={() => setMode("view")}
        />
      )}

      {mode === "view" && (
        <>
          <div className="flex-1 soft-inset rounded-xl p-4 text-sm sm:text-[15px] text-slate-100 leading-relaxed whitespace-pre-wrap min-h-[140px]">
            {displayedBody}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                Synced with DB default — click <strong>Edit</strong> to change
                and save.
              </span>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
