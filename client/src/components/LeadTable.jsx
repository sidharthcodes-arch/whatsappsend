import { useEffect, useState } from "react";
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

function LeadRow({
  lead,
  index,
  template,
  launchMode,
  cleanNames,
  onPatchLead,
  onSendWhatsApp,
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
      className={`hover:bg-violet-950/25 transition ${isContacted ? "opacity-60" : ""}`}
    >
      <td className="py-3 px-3 text-slate-500 font-mono text-xs">{index + 1}</td>

      <td className="py-3 px-3">
        <input
          type="text"
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={() => {
            if (nameDraft.trim() && nameDraft.trim() !== lead.businessName) {
              onPatchLead(lead._id, { businessName: nameDraft.trim() });
            }
          }}
          className="bg-[#090714] border border-violet-950/80 rounded-lg px-2.5 py-1 text-sm text-white w-full min-w-[160px] max-w-[220px] focus:border-violet-500 focus:outline-none"
        />
        <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
          <span className="px-1.5 py-0.5 rounded bg-violet-950/70 text-violet-300 border border-violet-900/50">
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

      <td className="py-3 px-3">
        {lead.category ? (
          <span className="text-xs px-2 py-0.5 rounded-md bg-[#17122b] text-violet-200 border border-violet-900/50 whitespace-nowrap">
            {lead.category}
          </span>
        ) : (
          <span className="text-slate-600 text-xs">—</span>
        )}
      </td>

      <td className="py-3 px-3 whitespace-nowrap">
        {metrics.rating || metrics.reviews ? (
          <>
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
          </>
        ) : (
          <span className="text-slate-600 text-xs">—</span>
        )}
      </td>

      <td className="py-3 px-3">
        {socials.website ? (
          <a
            href={socials.website}
            target="_blank"
            rel="noopener noreferrer"
            title={socials.website}
            className="text-sky-400 hover:underline text-xs truncate block max-w-[130px]"
          >
            {formatSocialLabel(socials.website, "website")}
          </a>
        ) : (
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#17122b] text-slate-400 border border-violet-950/80 whitespace-nowrap">
            No Website
          </span>
        )}
      </td>

      <td className="py-3 px-3 whitespace-nowrap">
        {socials.instagram ? (
          <a
            href={socials.instagram}
            target="_blank"
            rel="noopener noreferrer"
            title={socials.instagram}
            className="inline-flex items-center text-xs px-2 py-0.5 rounded-md bg-pink-950/60 text-pink-300 border border-pink-800/50 hover:bg-pink-900/60 transition max-w-[140px] truncate"
          >
            {formatSocialLabel(socials.instagram, "instagram")}
          </a>
        ) : (
          <span className="text-slate-600 text-xs">—</span>
        )}
      </td>

      <td className="py-3 px-3 whitespace-nowrap">
        {socials.facebook ? (
          <a
            href={socials.facebook}
            target="_blank"
            rel="noopener noreferrer"
            title={socials.facebook}
            className="inline-flex items-center text-xs px-2 py-0.5 rounded-md bg-blue-950/60 text-blue-300 border border-blue-800/50 hover:bg-blue-900/60 transition max-w-[140px] truncate"
          >
            {formatSocialLabel(socials.facebook, "facebook")}
          </a>
        ) : (
          <span className="text-slate-600 text-xs">—</span>
        )}
      </td>

      <td className="py-3 px-3 font-mono text-slate-300 text-xs whitespace-nowrap">
        {lead.displayPhone || lead.phone}
      </td>

      <td className="py-3 px-3 space-y-1">
        <select
          value={lead.status}
          onChange={(e) => onPatchLead(lead._id, { status: e.target.value })}
          className={`text-xs px-2 py-1 rounded-lg border font-medium focus:outline-none ${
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
          className="block w-full min-w-[120px] bg-[#090714] border border-violet-950/60 rounded px-2 py-0.5 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-violet-500"
        />
      </td>

      <td className="py-3 px-3 text-right whitespace-nowrap space-x-1">
        <button
          type="button"
          onClick={() => onCopyMessage({ ...lead, businessName: nameDraft })}
          className="inline-flex items-center px-2 py-1.5 rounded-lg bg-[#17122b] hover:bg-[#231b40] border border-violet-900/60 text-slate-300 text-xs transition"
        >
          Copy
        </button>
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
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs transition ${
            isContacted
              ? "bg-[#1a1530] text-slate-300 hover:bg-[#251e42] border border-violet-900/50"
              : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500 shadow-md shadow-violet-950/60"
          }`}
        >
          <span>
            {isContacted ? `Send Again (${lead.sentCount || 1}x)` : "Send WhatsApp"}
          </span>
          <span>➔</span>
        </a>
      </td>
    </tr>
  );
}

export default function LeadTable({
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
    <div className="hidden md:block glass-card rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-violet-950/80 bg-[#0b0818] text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-3.5 px-3 w-10">#</th>
              <th className="py-3.5 px-3">Business &amp; Area</th>
              <th className="py-3.5 px-3">Type</th>
              <th className="py-3.5 px-3">Rating</th>
              <th className="py-3.5 px-3">Website</th>
              <th className="py-3.5 px-3">Instagram</th>
              <th className="py-3.5 px-3">Facebook</th>
              <th className="py-3.5 px-3">Mobile</th>
              <th className="py-3.5 px-3">CRM Status &amp; Notes</th>
              <th className="py-3.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-violet-950/60 text-sm">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-slate-400">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              leads.map((lead, idx) => (
                <LeadRow
                  key={lead._id}
                  lead={lead}
                  index={idx}
                  template={template}
                  launchMode={launchMode}
                  cleanNames={cleanNames}
                  onPatchLead={onPatchLead}
                  onSendWhatsApp={onSendWhatsApp}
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
