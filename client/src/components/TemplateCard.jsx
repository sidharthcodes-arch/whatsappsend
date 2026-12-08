import { useRef } from "react";
import TemplateTokenPills from "./TemplateTokenPills";

export default function TemplateCard({
  template,
  onChange,
  onSaveTemplate,
}) {
  const taRef = useRef(null);

  return (
    <div className="xl:col-span-7 glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-md shadow-violet-950/60">
              2
            </span>
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-100">
              Message Template
            </h2>
          </div>
          <button
            type="button"
            onClick={onSaveTemplate}
            className="text-xs sm:text-sm text-violet-300 hover:text-violet-200 font-medium hover:underline shrink-0"
          >
            + Save Template
          </button>
        </div>

        <TemplateTokenPills
          textareaRef={taRef}
          value={template}
          onChange={onChange}
        />
      </div>

      <textarea
        ref={taRef}
        rows={7}
        value={template}
        onChange={(e) => onChange(e.target.value)}
        className="w-full flex-1 soft-inset rounded-xl p-4 text-sm sm:text-[15px] text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50 leading-relaxed resize-y"
      />

      <div className="text-xs text-slate-400">
        Tip: Short 1–2 line openers get more replies and reduce WhatsApp spam
        reports.
      </div>
    </div>
  );
}
