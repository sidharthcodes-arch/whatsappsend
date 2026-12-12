const { normalizeExternalUrl } = require("./normalize");

const IG_REJECTED_SEGMENTS = new Set([
  "p",
  "reel",
  "reels",
  "stories",
  "explore",
  "tv",
  "tags",
  "accounts",
  "share",
  "about",
  "legal",
  "developer",
  "directory",
]);

const FB_REJECTED_SEGMENTS = new Set([
  "posts",
  "videos",
  "reel",
  "photos",
  "events",
  "groups",
  "share",
  "watch",
  "sharer",
  "sharer.php",
  "login",
  "recover",
  "policies",
  "privacy",
  "help",
  "hashtag",
]);

function cleanMapsBusinessName(name) {
  return String(name || "")
    .replace(/[\s·•|–-]*\bvisited\s+link\b[\s·•|–-]*/gi, " ")
    .split(/\s+[-|–•:]\s+/)[0]
    .trim();
}

function normalizeSocialProfileUrl(rawInput, platform) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) return "";

  if (platform === "instagram" && !/[./:]/.test(trimmed.replace(/^@/, ""))) {
    const handle = trimmed.replace(/^@+/, "").trim();
    if (!handle || !/^[a-z0-9._]{1,40}$/i.test(handle)) return "";
    if (IG_REJECTED_SEGMENTS.has(handle.toLowerCase())) return "";
    return `https://www.instagram.com/${handle}/`;
  }

  if (platform === "facebook" && !/[./:]/.test(trimmed.replace(/^@/, ""))) {
    const page = trimmed.replace(/^@+/, "").trim();
    if (!page || !/^[a-z0-9._-]{1,80}$/i.test(page)) return "";
    if (FB_REJECTED_SEGMENTS.has(page.toLowerCase())) return "";
    return `https://www.facebook.com/${page}/`;
  }

  const normalized = normalizeExternalUrl(trimmed);
  if (!normalized) return "";

  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return "";
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length === 0) return "";

  const first = segments[0].toLowerCase();

  if (platform === "instagram") {
    if (host !== "instagram.com" && host !== "instagr.am") return "";
    if (segments.some((seg) => IG_REJECTED_SEGMENTS.has(seg.toLowerCase()))) {
      return "";
    }
    const handle = segments[0].replace(/^@+/, "");
    if (!handle || !/^[a-z0-9._]{1,40}$/i.test(handle)) return "";
    return `https://www.instagram.com/${handle}/`;
  }

  if (platform === "facebook") {
    if (host !== "facebook.com" && host !== "fb.com" && host !== "fb.me") {
      return "";
    }
    if (segments.some((seg) => FB_REJECTED_SEGMENTS.has(seg.toLowerCase()))) {
      return "";
    }
    if (first === "profile.php") {
      const id = parsed.searchParams.get("id");
      if (!id || !/^\d+$/.test(id)) return "";
      return `https://www.facebook.com/profile.php?id=${id}`;
    }
    if ((first === "pages" || first === "pg") && segments[1]) {
      const slug = segments[1];
      if (FB_REJECTED_SEGMENTS.has(slug.toLowerCase())) return "";
      return `https://www.facebook.com/${slug}/`;
    }
    const page = segments[0].replace(/^@+/, "");
    if (!page) return "";
    return `https://www.facebook.com/${page}/`;
  }

  return "";
}

function extractSocialsFromHtml(html) {
  const text = String(html || "");
  if (!text) return { instagram: "", facebook: "" };

  let instagram = "";
  let facebook = "";

  const urlRegex =
    /https?:\/\/(?:www\.|m\.)?(?:instagram\.com|instagr\.am|facebook\.com|fb\.com|fb\.me)\/[^\s"'<>()\\]+/gi;
  const matches = text.match(urlRegex) || [];

  for (const rawMatch of matches) {
    const cleaned = rawMatch.replace(/[),.;]+$/, "");
    if (!instagram) {
      const ig = normalizeSocialProfileUrl(cleaned, "instagram");
      if (ig) instagram = ig;
    }
    if (!facebook) {
      const fb = normalizeSocialProfileUrl(cleaned, "facebook");
      if (fb) facebook = fb;
    }
    if (instagram && facebook) break;
  }

  return { instagram, facebook };
}

module.exports = {
  IG_REJECTED_SEGMENTS,
  FB_REJECTED_SEGMENTS,
  cleanMapsBusinessName,
  normalizeSocialProfileUrl,
  extractSocialsFromHtml,
};
