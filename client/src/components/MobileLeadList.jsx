import { ChevronRight, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { cleanBusinessName, formatSocialLabel } from "../utils/csv";
import {
  buildInstagramLaunchUrl,
  buildWhatsAppUrl,
  isMobileDevice,
} from "../utils/whatsapp";
import MissingSocialAction from "./MissingSocialAction";

const STATUS_STYLES = {
  pending: "bg-[#17122b] text-slate-200",
  sent: "bg-emerald-950/90 text-emerald-300",
  replied: "bg-sky-950/90 text-sky-300",
  demo: "bg-violet-950/90 text-violet-300",
  won: "bg-amber-950/90 text-amber-300",
  ignored: "bg-slate-900 text-slate-400",
};

function MobileLeadCard({
  lead,
  selected,
  onToggleSelect,
  template,
  launchMode,
  igLaunchMode,
  cleanNames,
  quotaInfo,
  onPatchLead,
  onLogOutreach,
  onCopyMessage,
}) {
  const [expanded, setExpanded] = useState(false);
  const [nameDraft, setNameDraft] = useState(
    cleanBusinessName(lead.businessName, cleanNames),
  );
  const [notesDraft, setNotesDraft] = useState(lead.notes || "");

  useEffect(() => {
    setNameDraft(cleanBusinessName(lead.businessName, cleanNames));
  }, [lead.businessName, cleanNames]);

  useEffect(() => {
    setNotesDraft(lead.notes || "");
  }, [lead.notes]);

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
      className={`glass-card rounded-2xl p-4 space-y-3 transition ${
        selected ? "ring-1 ring-violet-500/70" : ""
      } ${isContacted ? "opacity-65" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="pt-1 shrink-0">
          <input
            type="checkbox"
            aria-label={`Select ${nameDraft}`}
            checked={selected}
            onChange={() => onToggleSelect(lead._id)}
            className="w-4 h-4 rounded accent-violet-500 cursor-pointer"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="text-base font-semibold text-white truncate">
              {nameDraft}
            </div>
            <span className="text-xs px-2 py-0.5 rounded-md bg-violet-950/80 text-violet-300 shrink-0 shadow-sm">
              {lead.area || "General"}
            </span>
          </div>
          <div className="text-xs text-slate-400 truncate mt-0.5">
            {lead.address || lead.displayPhone || lead.phone || "No phone · Social outreach"}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-sm shrink-0 pt-0.5 text-slate-300 hover:text-white"
        >
          {metrics.rating || metrics.reviews ? (
            <span>
              {metrics.rating && (
                <span className="text-amber-300 font-semibold">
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
            <span className="text-xs px-2.5 py-1 rounded-full bg-[#17122b] text-violet-200 shadow-sm">
              {lead.category}
            </span>
          )}
          <select
            value={lead.status}
            onChange={(e) => onPatchLead(lead._id, { status: e.target.value })}
            className={`text-xs px-2.5 py-1 rounded-full font-medium shadow-sm focus:outline-none ${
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
          {socials.instagram ? (
            <a
              href={buildInstagramLaunchUrl(socials.instagram, igLaunchMode)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onCopyMessage({ ...lead, businessName: nameDraft });
                onLogOutreach(lead._id, "instagram");
              }}
              className="text-xs px-2.5 py-1 rounded-full bg-pink-950/70 text-pink-300 shadow-sm"
            >
              IG
            </a>
          ) : (
            <MissingSocialAction
              lead={{ ...lead, businessName: nameDraft }}
              platform="instagram"
              cleanNames={cleanNames}
              onCopyMessage={onCopyMessage}
              onSaveHandle={onPatchLead}
              compact
            />
          )}
          {socials.facebook ? (
            <a
              href={socials.facebook}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onCopyMessage({ ...lead, businessName: nameDraft });
                onLogOutreach(lead._id, "facebook");
              }}
              className="text-xs px-2.5 py-1 rounded-full bg-blue-950/70 text-blue-300 shadow-sm"
            >
              FB
            </a>
          ) : (
            <MissingSocialAction
              lead={{ ...lead, businessName: nameDraft }}
              platform="facebook"
              cleanNames={cleanNames}
              onCopyMessage={onCopyMessage}
              onSaveHandle={onPatchLead}
              compact
            />
          )}
        </div>

        {waHref ? (
          <a
            href={waHref}
            {...targetAttr}
            onClick={(e) => {
              if (quotaInfo?.reached) {
                const ok = window.confirm(
                  `Daily WhatsApp safety limit reached (${quotaInfo.used}/${quotaInfo.limit} sent today). Sending more risks a ban. Continue anyway?`,
                );
                if (!ok) {
                  e.preventDefault();
                  return;
                }
              } else if (isContacted) {
                const ok = window.confirm(
                  `Already marked "${lead.status}" (sent ${lead.sentCount || 1}x). Send another message to ${nameDraft}?`,
                );
                if (!ok) {
                  e.preventDefault();
                  return;
                }
              }
              onLogOutreach(lead._id, "whatsapp");
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold text-sm transition shrink-0 ${
              isContacted
                ? "bg-[#1a1530] text-slate-200 shadow-sm"
                : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-950/70"
            }`}
          >
            <Send className="w-4 h-4" />
            <span>
              {isContacted ? `Send Again (${lead.sentCount || 1}x)` : "Send WhatsApp"}
            </span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onCopyMessage({ ...lead, businessName: nameDraft })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#17122b] text-slate-200 font-semibold text-xs shrink-0 shadow-sm"
          >
            Copy Msg (IG/FB)
          </button>
        )}
      </div>

      {expanded && (
        <div className="pt-3 space-y-3 text-sm">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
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
              className="w-full soft-inset rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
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
              className="w-full soft-inset rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="soft-tile rounded-lg p-2.5">
              <span className="text-slate-500 block">Phone</span>
              <span className="font-mono text-slate-200">
                {lead.displayPhone || lead.phone || "No Phone"}
              </span>
            </div>
            <div className="soft-tile rounded-lg p-2.5">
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
              className="text-xs text-violet-300 hover:underline font-medium"
            >
              Copy Personalized Message
            </button>
            {lead.mapsUrl && (
              <a
                href={lead.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-violet-400 hover:underline font-medium"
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
  selectedIds,
  onToggleSelectLead,
  onToggleSelectAll,
  template,
  launchMode,
  igLaunchMode,
  cleanNames,
  quotaInfo,
  onPatchLead,
  onLogOutreach,
  onCopyMessage,
  emptyMessage,
}) {
  const selectedInView = leads.filter((l) => selectedIds?.has(l._id)).length;
  const allSelected = leads.length > 0 && selectedInView === leads.length;

  return (
    <div className="md:hidden space-y-3.5">
      {leads.length > 0 && (
        <div className="glass-card rounded-xl px-3.5 py-2 flex items-center justify-between text-xs text-slate-300">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={onToggleSelectAll}
              className="w-4 h-4 rounded accent-violet-500 cursor-pointer"
            />
            <span>Select all visible ({leads.length})</span>
          </label>
          {selectedInView > 0 && (
            <span className="text-violet-300 font-semibold">
              {selectedInView} selected
            </span>
          )}
        </div>
      )}
      {leads.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
          {emptyMessage}
        </div>
      ) : (
        leads.map((lead) => (
          <MobileLeadCard
            key={lead._id}
            lead={lead}
            selected={Boolean(selectedIds?.has(lead._id))}
            onToggleSelect={onToggleSelectLead}
            template={template}
            launchMode={launchMode}
            igLaunchMode={igLaunchMode}
            cleanNames={cleanNames}
            quotaInfo={quotaInfo}
            onPatchLead={onPatchLead}
            onLogOutreach={onLogOutreach}
            onCopyMessage={onCopyMessage}
          />
        ))
      )}
    </div>
  );
}
