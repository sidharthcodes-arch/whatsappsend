export function parseCSV(text) {
  const cleanText = String(text || "").replace(/^\uFEFF/, "");
  const rows = [];
  let currentRow = [];
  let currentVal = "";
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      currentRow.push(currentVal.trim());
      currentVal = "";
    } else if ((char === "\r" || char === "\n") && !inQuotes) {
      if (char === "\r" && nextChar === "\n") i++;
      currentRow.push(currentVal.trim());
      if (currentRow.some((cell) => cell !== "")) rows.push(currentRow);
      currentRow = [];
      currentVal = "";
    } else {
      currentVal += char;
    }
  }
  if (currentVal || currentRow.length > 0) {
    currentRow.push(currentVal.trim());
    if (currentRow.some((cell) => cell !== "")) rows.push(currentRow);
  }
  return rows;
}

export function normalizeExternalUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return "";
}

export function classifyWebsiteField(rawUrl) {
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

export function formatSocialLabel(url, platform) {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    if (platform === "instagram") {
      const skip = new Set(["p", "reel", "reels", "stories", "explore"]);
      if (parts.length > 0 && !skip.has(parts[0].toLowerCase())) {
        return `@${parts[0].replace(/^@/, "")}`;
      }
      return "Instagram";
    }
    if (platform === "facebook") {
      if (parts.length > 0 && parts[0].toLowerCase() !== "profile.php") {
        return parts[0];
      }
      return "Facebook Page";
    }
    return u.hostname.replace(/^www\./i, "");
  } catch {
    return url;
  }
}

export function cleanBusinessName(name, stripSuffix = true) {
  if (!name) return "";
  const cleaned = String(name)
    .replace(/[\s·•|–-]*\bvisited\s+link\b[\s·•|–-]*/gi, " ")
    .trim();
  if (!stripSuffix) return cleaned;
  return cleaned.split(/\s+[-|–•:]\s+/)[0].trim();
}

export function extractIndianMobile(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  const match = digits.match(/(?:^(?:91)?0?)?([6-9]\d{9})$/);
  return match ? match[1] : null;
}

export function parseReviewCount(val) {
  const digits = String(val || "").replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : null;
}

export function autoDetectColumns(headers) {
  const mapping = {
    nameCol: 0,
    phoneCol: 0,
    categoryCol: -1,
    websiteCol: -1,
    ratingCol: -1,
    reviewsCol: -1,
    addressCol: -1,
    mapsUrlCol: -1,
    extraIgCol: -1,
    extraFbCol: -1,
  };

  headers.forEach((h, idx) => {
    const lower = String(h || "").toLowerCase().trim();
    if (
      lower.includes("title") ||
      lower.includes("name") ||
      lower.includes("business")
    ) {
      mapping.nameCol = idx;
    }
    if (
      lower.includes("phone") ||
      lower.includes("mobile") ||
      lower.includes("tel") ||
      lower.includes("number")
    ) {
      mapping.phoneCol = idx;
    }
    if (lower.includes("category") || lower.includes("type")) {
      mapping.categoryCol = idx;
    }
    if (lower.includes("website") || lower === "site") {
      mapping.websiteCol = idx;
    }
    if (lower.includes("rating") || lower.includes("stars")) {
      mapping.ratingCol = idx;
    }
    if (lower.includes("review")) {
      mapping.reviewsCol = idx;
    }
    if (lower.includes("address") || lower.includes("location")) {
      mapping.addressCol = idx;
    }
    if (lower.includes("maps") || lower.includes("url")) {
      mapping.mapsUrlCol = idx;
    }
    if (lower.includes("instagram") || lower === "ig") {
      mapping.extraIgCol = idx;
    }
    if (lower.includes("facebook") || lower === "fb") {
      mapping.extraFbCol = idx;
    }
  });

  return mapping;
}
