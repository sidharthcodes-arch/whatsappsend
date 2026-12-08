const TEMPLATE_TOKENS = [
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

export default function TemplateTokenPills({ textareaRef, value, onChange }) {
  function insertToken(token) {
    const ta = textareaRef?.current;
    const current = String(value || "");
    if (!ta) {
      onChange(`${current}${token}`);
      return;
    }
    const start = ta.selectionStart ?? current.length;
    const end = ta.selectionEnd ?? current.length;
    const next = current.slice(0, start) + token + current.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {TEMPLATE_TOKENS.map(({ token, tone }) => {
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
  );
}
