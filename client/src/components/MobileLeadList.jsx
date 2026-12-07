import { ChevronRight, Send } from "lucide-react";
import { useState } from "react";
import { cleanBusinessName, formatSocialLabel } from "../utils/csv";
import { buildWhatsAppUrl, isMobileDevice } from "../utils/whatsapp";

const STATUS_STYLES = {
  pending: "bg-[#17122b] text-slate-300 border-violet-900/60",
  sent: "bg-emerald-950/80 text-emerald-300 border-emerald-800/60",
  replied: "bg-sky-950/80 text-sky-300 border-sky-800/60",
  demo: "bg-violet-950/80 text-violet-300 border-violet-700/60",
  won: "bg-amber-950/80 text-amber-300 border-amber-700/60",
  ignored: "bg-slate-900 text-slate-500 border-slate-800",
};

function MobileLeadCard({
  lead,
  template,
  launchMode,
  cleanNames,
  onPatchLead,
  onSendWhatsApp,
  onCopyMessage,
}) {
  const [expanded, setExpanded] = useState(false);
  const [nameDraft, setNameDraft] = useState(
    cleanBusinessName(lead.businessName, cleanNames),
  );
  const [notesDraft, setNotesDraft] = useState(lead.notes || "");

  const isContacted = lead.status !== "pending";
  const socials = lead.socials || {};
  const metrics = lead.metrics || {};
  const waHref = buildWhatsAppUrl(
    template,
    { ...lead, businessName: nameDraft },
    launchMode,
    false,
  );
  const targetAttr =
    launchMode === "app" || isMobileDevice()
      ? {}
      : { target: "whatsapp_reused_tab" };

  return (
    <div
      className={`glass-card rounded-2xl p-3.5 space-y-3 transition ${
        isContacted ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="text-sm font-semibold text-white truncate">
              {nameDraft}
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-950/80 text-violet-300 border border-violet-900/50 shrink-0">
              {lead.area || "General"}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 truncate mt-0.5">
            {lead.address || lead.displayPhone || lead.phone}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-xs shrink-0 pt-0.5 text-slate-300 hover:text-white"
        >
          {metrics.rating || metrics.reviews ? (
            <span>
              {metrics.rating && (
                <span className="text-amber-300 font-medium">
                  ★ {metrics.rating}
                </span>
              )}
              {metrics.reviews && (
                <span className="text-slate-400 text-xs ml-1">
                  ({metrics.reviews})
                </span>
              )}
            </span>
          ) : null}
          <ChevronRight
            className={`w-4 h-4 text-slate-400 transition-transform ${
              expanded ? "rotate-90" : ""
            }`}
          />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {lead.category && (
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-[#17122b] text-violet-200 border border-violet-900/60">
              {lead.category}
            </span>
          )}
          <select
            value={lead.status}
            onChange={(e) => onPatchLead(lead._id, { status: e.target.value })}
            className={`text-[11px] px-2 py-1 rounded-full border font-medium focus:outline-none ${
              STATUS_STYLES[lead.status] || STATUS_STYLES.pending
            }`}
          >
            <option value="pending">Pending</option>
            <option value="sent">Sent ✓</option>
            <option value="replied">Replied</option>
            <option value="demo">Demo</option>
            <option value="won">Won ★</option>
            <option value="ignored">Ignored</option>
          </select>
          {socials.instagram && (
            <a
              href={socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onCopyMessage(lead)}
              className="text-[11px] px-2 py-1 rounded-full bg-pink-950/60 text-pink-300 border border-pink-800/50"
            >
              IG
            </a>
          )}
          {socials.facebook && (
            <a
              href={socials.facebook}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onCopyMessage(lead)}
              className="text-[11px] px-2 py-1 rounded-full bg-blue-950/60 text-blue-300 border border-blue-800/50"
            >
              FB
            </a>
          )}
        </div>

        <a
          href={waHref}
          {...targetAttr}
          onClick={(e) => {
            if (isContacted) {
              const ok = window.confirm(
                `Already marked "${lead.status}" (sent ${lead.sentCount || 1}x). Send another message to ${nameDraft}?`,
              );
              if (!ok) {
                e.preventDefault();
                return;
              }
            }
            onSendWhatsApp(lead._id);
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-semibold text-xs transition shrink-0 ${
            isContacted
              ? "bg-[#1a1530] text-slate-200 border border-violet-800/60"
              : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-950/60"
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>
            {isContacted ? `Send Again (${lead.sentCount || 1}x)` : "Send WhatsApp"}
          </span>
        </a>
      </div>

      {expanded && (
        <div className="pt-2.5 border-t border-violet-950/70 space-y-2.5 text-xs">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Edit Business Name
            </label>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => {
                if (nameDraft.trim() && nameDraft.trim() !== lead.businessName) {
                  onPatchLead(lead._id, { businessName: nameDraft.trim() });
                }
              }}
              className="w-full bg-[#090714] border border-violet-900/60 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Notes
            </label>
            <input
              type="text"
              value={notesDraft}
              placeholder="Notes..."
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={() => {
                if (notesDraft !== (lead.notes || "")) {
                  onPatchLead(lead._id, { notes: notesDraft });
                }
              }}
              className="w-full bg-[#090714] border border-violet-900/60 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-[#090714] rounded-lg p-2 border border-violet-950/70">
              <span className="text-slate-500 block">Phone</span>
              <span className="font-mono text-slate-200">
                {lead.displayPhone || lead.phone}
              </span>
            </div>
            <div className="bg-[#090714] rounded-lg p-2 border border-violet-950/70">
              <span className="text-slate-500 block">Website</span>
              {socials.website ? (
                <a
                  href={socials.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-400 hover:underline truncate block"
                >
                  {formatSocialLabel(socials.website, "website")}
                </a>
              ) : (
                <span className="text-slate-400">No Website</span>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onCopyMessage({ ...lead, businessName: nameDraft })}
              className="text-[11px] text-violet-300 hover:underline"
            >
              Copy Personalized Message
            </button>
            {lead.mapsUrl && (
              <a
                href={lead.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-violet-400 hover:underline"
              >
                Google Maps ↗
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MobileLeadList({
  leads,
  template,
  launchMode,
  cleanNames,
  onPatchLead,
  onSendWhatsApp,
  onCopyMessage,
  emptyMessage,
}) {
  return (
    <div className="md:hidden space-y-3">
      {leads.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          {emptyMessage}
        </div>
      ) : (
        leads.map((lead) => (
          <MobileLeadCard
            key={lead._id}
            lead={lead}
            template={template}
            launchMode={launchMode}
            cleanNames={cleanNames}
            onPatchLead={onPatchLead}
            onSendWhatsApp={onSendWhatsApp}
            onCopyMessage={onCopyMessage}
          />
        ))
      )}
    </div>
  );
}
