/**
 * Shared normalization & Bigri Batta CSV helpers used by both content.js and popup.js.
 */
(function (root) {
  const CSV_HEADERS = [
    "Title",
    "Phone",
    "Category",
    "Website",
    "Instagram",
    "Facebook",
    "Rating",
    "Reviews",
    "Address",
    "Maps URL",
  ];

  function cleanBusinessName(raw) {
    if (!raw) return "";
    return String(raw)
      .replace(/[\s·•|–-]*\bvisited\s+link\b[\s·•|–-]*/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function extractIndianMobile(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    const match = digits.match(/(?:^(?:91)?0?)?([6-9]\d{9})$/);
    return match ? match[1] : null;
  }

  function normalizeExternalUrl(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return "";
  }

  function classifyWebsiteField(rawUrl) {
    const url = normalizeExternalUrl(rawUrl);
    if (!url) return { website: "", instagram: "", facebook: "" };
    if (/(?:^|\/\/|\.)(instagram\.com|instagr\.am)\b/i.test(url)) {
      return { website: "", instagram: url, facebook: "" };
    }
    if (/(?:^|\/\/|\.)(facebook\.com|fb\.com|fb\.me)\b/i.test(url)) {
      return { website: "", instagram: "", facebook: url };
    }
    return { website: url, instagram: "", facebook: "" };
  }

  function escapeCsvCell(value) {
    const str = String(value ?? "").replace(/\r?\n/g, " ");
    return `"${str.replace(/"/g, '""')}"`;
  }

  function buildBigriBattaCsv(leads) {
    const rows = [CSV_HEADERS.map(escapeCsvCell).join(",")];
    for (const lead of leads || []) {
      rows.push(
        [
          lead.title || "",
          lead.phone || "",
          lead.category || "",
          lead.website || "",
          lead.instagram || "",
          lead.facebook || "",
          lead.rating || "",
          lead.reviews || "",
          lead.address || "",
          lead.mapsUrl || "",
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    }
    return "\uFEFF" + rows.join("\n");
  }

  function sanitizeFileBase(raw) {
    const cleaned = String(raw || "")
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned) return cleaned.slice(0, 80);
    const today = new Date().toISOString().slice(0, 10);
    return `bigri-batta-leads-${today}`;
  }

  function triggerCsvDownload(leads, fileBaseName) {
    if (!leads || leads.length === 0) return false;
    const csv = buildBigriBattaCsv(leads);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${sanitizeFileBase(fileBaseName)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  const api = {
    CSV_HEADERS,
    cleanBusinessName,
    extractIndianMobile,
    normalizeExternalUrl,
    classifyWebsiteField,
    escapeCsvCell,
    buildBigriBattaCsv,
    sanitizeFileBase,
    triggerCsvDownload,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.BBScraperShared = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
