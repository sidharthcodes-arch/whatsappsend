import { useEffect, useRef, useState } from "react";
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

function LeadRow({
  lead,
  index,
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
    <tr
      className={`hover:bg-violet-950/30 transition odd:bg-[#0d0a1b]/50 ${
        selected ? "bg-violet-950/40" : ""
      } ${isContacted ? "opacity-65" : ""}`}
    >
      <td className="py-3.5 pl-4 pr-1.5">
        <input
          type="checkbox"
          aria-label={`Select ${nameDraft}`}
          checked={selected}
          onChange={() => onToggleSelect(lead._id)}
          className="w-4 h-4 rounded accent-violet-500 cursor-pointer"
        />
      </td>

      <td className="py-3.5 px-3.5 text-slate-400 font-mono text-sm">
        {index + 1}
      </td>

      <td className="py-3.5 px-3.5">
        <input
          type="text"
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={() => {
            if (nameDraft.trim() && nameDraft.trim() !== lead.businessName) {
              onPatchLead(lead._id, { businessName: nameDraft.trim() });
            }
          }}
          className="soft-inset rounded-lg px-3 py-1.5 text-sm font-medium text-white w-full min-w-[170px] max-w-[230px] focus:outline-none focus:ring-2 focus:ring-violet-500/50"
        />
        <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-400">
          <span className="px-2 py-0.5 rounded-md bg-violet-950/80 text-violet-300 shadow-sm">
            {lead.area || "General"}
          </span>
          {lead.mapsUrl && (
            <a
              href={lead.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-violet-400 hover:underline"
            >
              Maps ↗
            </a>
          )}
        </div>
      </td>

      <td className="py-3.5 px-3.5">
        {lead.category ? (
          <span className="text-xs px-2.5 py-1 rounded-lg bg-[#17122b] text-violet-200 shadow-sm whitespace-nowrap">
            {lead.category}
          </span>
        ) : (
          <span className="text-slate-600 text-sm">—</span>
        )}
      </td>

      <td className="py-3.5 px-3.5 whitespace-nowrap text-sm">
        {metrics.rating || metrics.reviews ? (
          <>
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
          </>
        ) : (
          <span className="text-slate-600 text-sm">—</span>
        )}
      </td>

      <td className="py-3.5 px-3.5">
        {socials.website ? (
          <a
            href={socials.website}
            target="_blank"
            rel="noopener noreferrer"
            title={socials.website}
            className="text-sky-400 hover:underline text-sm truncate block max-w-[140px]"
          >
            {formatSocialLabel(socials.website, "website")}
          </a>
        ) : (
          <span className="text-xs px-2.5 py-1 rounded-lg bg-[#17122b] text-slate-400 shadow-sm whitespace-nowrap">
            No Website
          </span>
        )}
      </td>

      <td className="py-3.5 px-3.5 whitespace-nowrap">
        {socials.instagram ? (
          <a
            href={buildInstagramLaunchUrl(socials.instagram, igLaunchMode)}
            target="_blank"
            rel="noopener noreferrer"
            title={`Copy message, log IG outreach & open ${
              igLaunchMode === "dm" ? "Direct DM" : socials.instagram
            }`}
            onClick={() => {
              onCopyMessage({ ...lead, businessName: nameDraft });
              onLogOutreach(lead._id, "instagram");
            }}
            className="inline-flex items-center text-xs px-2.5 py-1 rounded-lg bg-pink-950/70 text-pink-300 hover:bg-pink-900/70 shadow-sm transition max-w-[150px] truncate"
          >
            {formatSocialLabel(socials.instagram, "instagram")}
          </a>
        ) : (
          <MissingSocialAction
            lead={{ ...lead, businessName: nameDraft }}
            platform="instagram"
            cleanNames={cleanNames}
            onCopyMessage={onCopyMessage}
            onSaveHandle={onPatchLead}
          />
        )}
      </td>

      <td className="py-3.5 px-3.5 whitespace-nowrap">
        {socials.facebook ? (
          <a
            href={socials.facebook}
            target="_blank"
            rel="noopener noreferrer"
            title={`Copy message, log FB outreach & open ${socials.facebook}`}
            onClick={() => {
              onCopyMessage({ ...lead, businessName: nameDraft });
              onLogOutreach(lead._id, "facebook");
            }}
            className="inline-flex items-center text-xs px-2.5 py-1 rounded-lg bg-blue-950/70 text-blue-300 hover:bg-blue-900/70 shadow-sm transition max-w-[150px] truncate"
          >
            {formatSocialLabel(socials.facebook, "facebook")}
          </a>
        ) : (
          <MissingSocialAction
            lead={{ ...lead, businessName: nameDraft }}
            platform="facebook"
            cleanNames={cleanNames}
            onCopyMessage={onCopyMessage}
            onSaveHandle={onPatchLead}
          />
        )}
      </td>

      <td className="py-3.5 px-3.5 font-mono text-slate-200 text-sm whitespace-nowrap">
        {lead.displayPhone || lead.phone ? (
          <span>{lead.displayPhone || lead.phone}</span>
        ) : (
          <span className="font-sans text-xs px-2.5 py-1 rounded-lg bg-[#17122b] text-slate-400 shadow-sm">
            No Phone
          </span>
        )}
      </td>

      <td className="py-3.5 px-3.5 space-y-1.5">
        <select
          value={lead.status}
          onChange={(e) => onPatchLead(lead._id, { status: e.target.value })}
          className={`text-xs px-2.5 py-1 rounded-lg font-medium shadow-sm focus:outline-none ${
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
        <input
          type="text"
          value={notesDraft}
          placeholder="Add note..."
          onChange={(e) => setNotesDraft(e.target.value)}
          onBlur={() => {
            if (notesDraft !== (lead.notes || "")) {
              onPatchLead(lead._id, { notes: notesDraft });
            }
          }}
          className="block w-full min-w-[130px] soft-inset rounded-lg px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
        />
      </td>

      <td className="py-3.5 px-3.5 text-right whitespace-nowrap space-x-1.5">
        <button
          type="button"
          onClick={() => onCopyMessage({ ...lead, businessName: nameDraft })}
          className="inline-flex items-center px-2.5 py-2 rounded-lg bg-[#17122b] hover:bg-[#231b40] text-slate-200 text-xs font-medium shadow-sm transition"
        >
          Copy
        </button>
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
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm transition ${
              isContacted
                ? "bg-[#1a1530] text-slate-300 hover:bg-[#251e42] shadow-sm"
                : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-950/70"
            }`}
          >
            <span>
              {isContacted ? `Send Again (${lead.sentCount || 1}x)` : "Send WhatsApp"}
            </span>
            <span>➔</span>
          </a>
        ) : (
          <span
            title="No WhatsApp mobile number — use Instagram or Facebook outreach"
            className="inline-flex items-center px-3 py-2 rounded-xl bg-[#130f24] text-slate-400 text-xs font-medium"
          >
            Social Only
          </span>
        )}
      </td>
    </tr>
  );
}

export default function LeadTable({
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
  const selectAllRef = useRef(null);
  const selectedInView = leads.filter((l) => selectedIds?.has(l._id)).length;
  const allSelected = leads.length > 0 && selectedInView === leads.length;
  const someSelected = selectedInView > 0 && selectedInView < leads.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  return (
    <div className="hidden md:block glass-card rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#0b0818] text-xs uppercase tracking-wider text-slate-400 shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              <th className="py-4 pl-4 pr-1.5 w-8">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  aria-label="Select all visible leads"
                  checked={allSelected}
                  disabled={leads.length === 0}
                  onChange={onToggleSelectAll}
                  className="w-4 h-4 rounded accent-violet-500 cursor-pointer disabled:opacity-40"
                />
              </th>
              <th className="py-4 px-3.5 w-10">#</th>
              <th className="py-4 px-3.5">Business &amp; Area</th>
              <th className="py-4 px-3.5">Type</th>
              <th className="py-4 px-3.5">Rating</th>
              <th className="py-4 px-3.5">Website</th>
              <th className="py-4 px-3.5">Instagram</th>
              <th className="py-4 px-3.5">Facebook</th>
              <th className="py-4 px-3.5">Mobile</th>
              <th className="py-4 px-3.5">CRM Status &amp; Notes</th>
              <th className="py-4 px-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {leads.length === 0 ? (
              <tr>
                <td
                  colSpan={11}
                  className="py-14 text-center text-slate-400 text-sm"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              leads.map((lead, idx) => (
                <LeadRow
                  key={lead._id}
                  lead={lead}
                  index={idx}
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
          </tbody>
        </table>
      </div>
    </div>
  );
}
