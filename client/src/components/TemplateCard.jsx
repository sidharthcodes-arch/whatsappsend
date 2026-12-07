import { useRef } from "react";

const TOKENS = [
  { token: "{name}", tone: "violet" },
  { token: "{category}", tone: "violet" },
  { token: "{area}", tone: "violet" },
  { token: "{rating}", tone: "violet" },
  { token: "{reviews}", tone: "violet" },
  { token: "{website}", tone: "violet" },
  { token: "{instagram}", tone: "pink" },
  { token: "{facebook}", tone: "blue" },
  { token: "{address}", tone: "violet" },
];

export default function TemplateCard({
  template,
  onChange,
  onSaveTemplate,
}) {
  const taRef = useRef(null);

  function insertToken(token) {
    const ta = taRef.current;
    if (!ta) {
      onChange(`${template}${token}`);
      return;
    }
    const start = ta.selectionStart ?? template.length;
    const end = ta.selectionEnd ?? template.length;
    const next = template.slice(0, start) + token + template.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + token.length, start + token.length);
    });
  }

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

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {TOKENS.map(({ token, tone }) => {
            const cls =
              tone === "pink"
                ? "hover:bg-pink-900/50 text-pink-300"
                : tone === "blue"
                  ? "hover:bg-blue-900/50 text-blue-300"
                  : "hover:bg-violet-800/60 text-violet-300";
            return (
              <button
                key={token}
                type="button"
                onClick={() => insertToken(token)}
                className={`bg-[#1b1536] px-2.5 py-1 rounded-lg font-mono shadow-sm transition ${cls}`}
              >
                {token}
              </button>
            );
          })}
        </div>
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
