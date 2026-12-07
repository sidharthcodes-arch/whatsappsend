function normalizeExternalUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return "";
}

/**
 * Separates Instagram and Facebook profile URLs out of a scraped website field.
 */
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

function extractIndianMobile(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  const match = digits.match(/(?:^(?:91)?0?)?([6-9]\d{9})$/);
  return match ? match[1] : null;
}

function normalizePhoneRecord(rawPhone, onlyMobile = false) {
  const raw = String(rawPhone || "").trim();
  const indianMobile = extractIndianMobile(raw);
  if (onlyMobile && !indianMobile) return null;

  const fallbackDigits = raw.replace(/\D/g, "");
  if (indianMobile) {
    return {
      phone: indianMobile,
      waPhone: `91${indianMobile}`,
      displayPhone: `+91 ${indianMobile}`,
    };
  }
  if (!fallbackDigits) return null;

  return {
    phone: fallbackDigits,
    waPhone:
      fallbackDigits.length === 10 ? `91${fallbackDigits}` : fallbackDigits,
    displayPhone: raw || fallbackDigits,
  };
}

function parseReviewCount(val) {
  const digits = String(val || "").replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : null;
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

module.exports = {
  normalizeExternalUrl,
  classifyWebsiteField,
  extractIndianMobile,
  normalizePhoneRecord,
  parseReviewCount,
  slugify,
};
