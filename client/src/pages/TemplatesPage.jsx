export default function TemplatesPage({
  templates,
  onSaveCurrent,
  onUseTemplate,
  onDeleteTemplate,
}) {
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
            {"{instagram}"}, and {"{facebook}"}.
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
            <div
              key={tpl._id}
              className="soft-tile rounded-xl p-4 flex flex-col justify-between gap-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="text-base font-semibold text-white">
                    {tpl.title}
                  </div>
                  {tpl.stageTag && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-violet-950 text-violet-300 shadow-sm">
                      {tpl.stageTag}
                    </span>
                  )}
                </div>
                <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans max-h-40 overflow-y-auto leading-relaxed">
                  {tpl.body}
                </pre>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onDeleteTemplate(tpl._id)}
                  className="text-sm text-rose-400 hover:underline px-2 py-1"
                >
                  Delete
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
          ))}
        </div>
      )}
    </div>
  );
}
