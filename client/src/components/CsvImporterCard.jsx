import { FileText, UploadCloud, X } from "lucide-react";
import { useState } from "react";
import {
  autoDetectColumns,
  cleanBusinessName,
  parseCSV,
} from "../utils/csv";

export default function CsvImporterCard({
  onImportLeads,
  onlyMobile,
  onOnlyMobileChange,
  cleanNames,
  onCleanNamesChange,
  statsLabel,
  importBanner,
}) {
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
        phone: row[cols.phoneCol] || "",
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
        area: area.trim() || "General",
        campaignName: area.trim() || "General",
        onlyMobile,
        leads,
      });
      clearFile();
    } finally {
      setImporting(false);
    }
  }

  const colSelects = [
    ["nameCol", "Name Col", false],
    ["phoneCol", "Phone Col", false],
    ["categoryCol", "Category Col", true],
    ["websiteCol", "Website Col", true],
    ["ratingCol", "Rating Col", true],
    ["reviewsCol", "Reviews Col", true],
    ["addressCol", "Address Col", true],
    ["mapsUrlCol", "Maps URL Col", true],
  ];

  return (
    <div className="xl:col-span-5 glass-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="w-6 h-6 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
          1
        </span>
        <h2 className="text-xs sm:text-sm font-bold tracking-wide text-slate-100 uppercase">
          Upload CSV &amp; Map Columns
        </h2>
      </div>

      <div>
        <label className="block text-[11px] text-slate-400 mb-1">
          Area / Campaign Tag
        </label>
        <input
          type="text"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          placeholder="e.g. Siliguri - Cafes, Indiranagar..."
          className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
        />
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
        className={`border border-dashed rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2 transition ${
          dragging
            ? "border-violet-400 bg-violet-950/30"
            : "border-violet-700/60 hover:border-violet-500 bg-[#090714]/70"
        }`}
      >
        <UploadCloud className="w-7 h-7 text-violet-400" />
        <label className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold cursor-pointer transition shadow-lg shadow-violet-950/60">
          Choose File
          <input
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => loadFile(e.target.files?.[0])}
          />
        </label>
        <p className="text-[11px] text-slate-400">
          or drag and drop your CSV file here
        </p>
      </div>

      {fileName && cols && (
        <div className="flex flex-col gap-2.5 bg-[#090714] border border-violet-900/60 rounded-xl p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-violet-950/80 border border-violet-800/50 flex items-center justify-center text-violet-300 shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-white truncate">
                  {fileName}
                </div>
                <div className="text-[11px] text-slate-400">
                  {rows.length} rows ready to import
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={clearFile}
              className="w-7 h-7 rounded-full bg-[#17122b] hover:bg-rose-950/80 text-slate-400 hover:text-rose-300 flex items-center justify-center transition shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-violet-950/70">
            {colSelects.map(([key, label, allowNone]) => (
              <div key={key}>
                <label className="block text-[10px] text-slate-400 mb-0.5">
                  {label}
                </label>
                <select
                  value={cols[key]}
                  onChange={(e) =>
                    setCols({ ...cols, [key]: Number(e.target.value) })
                  }
                  className="w-full bg-[#130f26] border border-violet-900/60 rounded-lg px-2 py-1 text-[11px] text-white"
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
            className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition"
          >
            {importing ? "Importing..." : "Import New Leads (Skip Duplicates)"}
          </button>
        </div>
      )}

      <div className="space-y-2 pt-1">
        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={cleanNames}
            onChange={(e) => onCleanNamesChange(e.target.checked)}
            className="rounded bg-[#090714] border-violet-800 accent-violet-500"
          />
          Auto-clean long Google Maps titles (strip after &quot;-&quot; or &quot;|&quot;)
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyMobile}
            onChange={(e) => onOnlyMobileChange(e.target.checked)}
            className="rounded bg-[#090714] border-violet-800 accent-violet-500"
          />
          Keep only 10-digit Indian mobile numbers
        </label>
      </div>

      <div className="pt-2.5 border-t border-violet-950/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>{statsLabel}</span>
        {importBanner && (
          <span className="text-emerald-400 font-medium">{importBanner}</span>
        )}
      </div>
    </div>
  );
}
