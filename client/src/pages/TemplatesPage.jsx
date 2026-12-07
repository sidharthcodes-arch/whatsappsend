export default function TemplatesPage({
  templates,
  onSaveCurrent,
  onUseTemplate,
  onDeleteTemplate,
}) {
  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">
            Saved Message Templates
          </h3>
          <p className="text-xs text-slate-400">
            Workspace templates supporting {"{name}"}, {"{category}"},{" "}
            {"{area}"}, {"{rating}"}, {"{reviews}"}, {"{website}"},{" "}
            {"{instagram}"}, and {"{facebook}"}.
          </p>
        </div>
        <button
          type="button"
          onClick={onSaveCurrent}
          className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition"
        >
          + Save Current Outreach Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="text-xs text-slate-400 py-6">
          No templates saved in this workspace yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tpl) => (
            <div
              key={tpl._id}
              className="bg-[#090714] border border-violet-900/50 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="text-sm font-semibold text-white">
                    {tpl.title}
                  </div>
                  {tpl.stageTag && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-950 text-violet-300 border border-violet-900/60">
                      {tpl.stageTag}
                    </span>
                  )}
                </div>
                <pre className="text-xs text-slate-400 whitespace-pre-wrap font-sans max-h-36 overflow-y-auto">
                  {tpl.body}
                </pre>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-950/60">
                <button
                  type="button"
                  onClick={() => onDeleteTemplate(tpl._id)}
                  className="text-xs text-rose-400 hover:underline px-2 py-1"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold transition"
                >
                  Use in Outreach
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
