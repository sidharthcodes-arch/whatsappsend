import { FileText, UploadCloud, X } from "lucide-react";
import { useState } from "react";
import {
  autoDetectColumns,
  cleanBusinessName,
  parseCSV,
} from "../utils/csv";

export default function CsvImporterCard({
  campaigns = [],
  onImportLeads,
  onlyMobile,
  onOnlyMobileChange,
  allowNoPhone,
  onAllowNoPhoneChange,
  cleanNames,
  onCleanNamesChange,
  statsLabel,
  importBanner,
}) {
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [area, setArea] = useState("General");
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState([]);
  const [cols, setCols] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);

  function loadFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const parsed = parseCSV(evt.target.result);
      if (parsed.length < 2) {
        alert("CSV seems empty or invalid.");
        return;
      }
      setFileName(file.name);
      setHeaders(parsed[0]);
      setRows(parsed.slice(1));
      setCols(autoDetectColumns(parsed[0]));

      if (!area.trim() || area.trim() === "General") {
        const guessed = file.name
          .replace(/\.csv$/i, "")
          .replace(/^google-maps-leads-\d{4}-\d{2}-\d{2}-\d+$/i, "");
        if (guessed) setArea(guessed);
      }
    };
    reader.readAsText(file);
  }

  function clearFile() {
    setFileName("");
    setHeaders([]);
    setRows([]);
    setCols(null);
  }

  async function handleImport() {
    if (!cols || rows.length === 0) return;
    setImporting(true);
    try {
      const leads = rows.map((row) => ({
        businessName: cleanBusinessName(row[cols.nameCol] || "Business", cleanNames),
        phone: cols.phoneCol >= 0 ? (row[cols.phoneCol] || "") : "",
        category: cols.categoryCol >= 0 ? (row[cols.categoryCol] || "").trim() : "",
        website: cols.websiteCol >= 0 ? (row[cols.websiteCol] || "").trim() : "",
        instagram: cols.extraIgCol >= 0 ? (row[cols.extraIgCol] || "").trim() : "",
        facebook: cols.extraFbCol >= 0 ? (row[cols.extraFbCol] || "").trim() : "",
        rating: cols.ratingCol >= 0 ? (row[cols.ratingCol] || "").trim() : "",
        reviews: cols.reviewsCol >= 0 ? (row[cols.reviewsCol] || "").trim() : "",
        address: cols.addressCol >= 0 ? (row[cols.addressCol] || "").trim() : "",
        mapsUrl: cols.mapsUrlCol >= 0 ? (row[cols.mapsUrlCol] || "").trim() : "",
        area: area.trim() || "General",
      }));
      await onImportLeads({
        ...(selectedCampaignId ? { campaignId: selectedCampaignId } : {}),
        area: area.trim() || "General",
        campaignName: area.trim() || "General",
        onlyMobile,
        allowNoPhone,
        leads,
      });
      clearFile();
    } finally {
      setImporting(false);
    }
  }

  const colSelects = [
    ["nameCol", "Name Col", false],
    ["phoneCol", "Phone Col", true],
    ["categoryCol", "Category Col", true],
    ["websiteCol", "Website Col", true],
    ["ratingCol", "Rating Col", true],
    ["reviewsCol", "Reviews Col", true],
    ["addressCol", "Address Col", true],
    ["mapsUrlCol", "Maps URL Col", true],
  ];

  return (
    <div className="xl:col-span-5 glass-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-md shadow-violet-950/60">
          1
        </span>
        <h2 className="text-sm font-bold tracking-wide text-slate-100 uppercase">
          Upload CSV &amp; Map Columns
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">
            Target Campaign
          </label>
          <select
            value={selectedCampaignId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedCampaignId(id);
              const found = campaigns.find((c) => c._id === id);
              if (found) {
                setArea(found.area || found.name || "General");
              }
            }}
            className="w-full soft-inset rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="" className="bg-[#0e0b1d]">
              + Create / Match by Area
            </option>
            {campaigns.map((c) => (
              <option key={c._id} value={c._id} className="bg-[#0e0b1d]">
                {c.name} ({c.area || "General"})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">
            Area / Campaign Tag
          </label>
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="e.g. Siliguri - Cafes..."
            className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          />
        </div>
      </div>

      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer?.files?.[0];
          if (f) loadFile(f);
        }}
        className={`rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2.5 transition ${
          dragging
            ? "bg-violet-950/40 shadow-[inset_0_0_24px_rgba(124,58,237,0.3)]"
            : "soft-inset hover:bg-[#0d0a1e]"
        }`}
      >
        <UploadCloud className="w-8 h-8 text-violet-400" />
        <label className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold cursor-pointer transition shadow-lg shadow-violet-950/60">
          Choose File
          <input
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => loadFile(e.target.files?.[0])}
          />
        </label>
        <p className="text-xs text-slate-400">
          or drag and drop your CSV file here
        </p>
      </div>

      {fileName && cols && (
        <div className="flex flex-col gap-3 soft-tile rounded-xl p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-violet-950/80 flex items-center justify-center text-violet-300 shrink-0 shadow-sm">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-white truncate">
                  {fileName}
                </div>
                <div className="text-xs text-slate-400">
                  {rows.length} rows ready to import
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={clearFile}
              className="w-8 h-8 rounded-full bg-[#17122b] hover:bg-rose-950/80 text-slate-400 hover:text-rose-300 flex items-center justify-center transition shrink-0 shadow-sm"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            {colSelects.map(([key, label, allowNone]) => (
              <div key={key}>
                <label className="block text-xs text-slate-400 mb-1">
                  {label}
                </label>
                <select
                  value={cols[key]}
                  onChange={(e) =>
                    setCols({ ...cols, [key]: Number(e.target.value) })
                  }
                  className="w-full bg-[#130f26] rounded-lg px-2.5 py-1.5 text-xs text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                >
                  {allowNone && <option value={-1}>— None —</option>}
                  {headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Column ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={importing}
            onClick={handleImport}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm shadow-md transition"
          >
            {importing ? "Importing..." : "Import New Leads (Skip Duplicates)"}
          </button>
        </div>
      )}

      <div className="space-y-2.5 pt-1">
        <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={cleanNames}
            onChange={(e) => onCleanNamesChange(e.target.checked)}
            className="w-4 h-4 rounded accent-violet-500"
          />
          Auto-clean long Google Maps titles (strip after &quot;-&quot; or &quot;|&quot;)
        </label>
        <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyMobile}
            onChange={(e) => onOnlyMobileChange(e.target.checked)}
            className="w-4 h-4 rounded accent-violet-500"
          />
          Keep only 10-digit Indian mobile numbers for WhatsApp
        </label>
        <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={allowNoPhone}
            onChange={(e) => onAllowNoPhoneChange(e.target.checked)}
            className="w-4 h-4 rounded accent-violet-500"
          />
          Include leads without phone (for Website / IG / FB outreach)
        </label>
      </div>

      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
        <span>{statsLabel}</span>
        {importBanner && (
          <span className="text-emerald-400 font-medium">{importBanner}</span>
        )}
      </div>
    </div>
  );
}
