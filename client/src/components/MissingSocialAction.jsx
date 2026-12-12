import { Check, Plus, Search, X } from "lucide-react";
import { useState } from "react";
import { buildGoogleSocialSearchUrl } from "../utils/whatsapp";

export default function MissingSocialAction({
  lead,
  platform,
  cleanNames,
  onCopyMessage,
  onSaveHandle,
  compact = false,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const isIg = platform === "instagram";
  const label = isIg ? "Find IG" : "Find FB";
  const placeholder = isIg ? "@handle or ig url" : "page or fb url";
  const btnTone = isIg
    ? "bg-pink-950/45 text-pink-300/90 hover:bg-pink-950/75"
    : "bg-blue-950/45 text-blue-300/90 hover:bg-blue-950/75";

  async function handleSave(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    setSaving(true);
    try {
      await onSaveHandle(lead._id, {
        socials: { [platform]: draft.trim() },
      });
      setDraft("");
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <form
        onSubmit={handleSave}
        className="inline-flex items-center gap-1 max-w-[185px]"
      >
        <input
          type="text"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          className="w-28 soft-inset rounded-lg px-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
        />
        <button
          type="submit"
          disabled={saving || !draft.trim()}
          className="p-1 rounded-lg bg-emerald-950/80 text-emerald-300 hover:bg-emerald-900/80 disabled:opacity-40"
          title="Save handle"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setEditing(false);
            setDraft("");
          }}
          className="p-1 rounded-lg bg-[#17122b] text-slate-400 hover:text-white"
          title="Cancel"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </form>
    );
  }

  const searchHref = buildGoogleSocialSearchUrl(lead, platform, cleanNames);

  return (
    <div className="inline-flex items-center gap-1">
      <a
        href={searchHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onCopyMessage(lead)}
        title={`Copy message & search Google for ${isIg ? "Instagram" : "Facebook"}`}
        className={`inline-flex items-center gap-1 text-xs ${
          compact ? "px-2 py-1 rounded-full" : "px-2 py-1 rounded-lg"
        } font-medium transition ${btnTone}`}
      >
        <Search className="w-3 h-3" />
        <span>{label}</span>
      </a>
      <button
        type="button"
        onClick={() => setEditing(true)}
        title={`Paste ${isIg ? "Instagram" : "Facebook"} handle`}
        className={`p-1 ${
          compact ? "rounded-full" : "rounded-lg"
        } bg-[#17122b] text-slate-400 hover:text-white transition`}
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
}
