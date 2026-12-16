import { cleanBusinessName } from "./csv";

export function isMobileDevice() {
  return (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    ) ||
    (window.innerWidth <= 768 &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0))
  );
}

export function personalizeTemplate(template, lead, cleanTitle = true) {
  const name = cleanBusinessName(lead.businessName || "", cleanTitle);
  const socials = lead.socials || {};
  const metrics = lead.metrics || {};

  return String(template || "")
    .replace(/\{name\}/g, name)
    .replace(/\{category\}/g, lead.category || "business")
    .replace(/\{area\}/g, lead.area || "")
    .replace(/\{address\}/g, lead.address || "")
    .replace(/\{website\}/g, socials.website || "")
    .replace(/\{instagram\}/g, socials.instagram || "")
    .replace(/\{facebook\}/g, socials.facebook || "")
    .replace(/\{rating\}/g, metrics.rating || "")
    .replace(/\{reviews\}/g, metrics.reviews || "");
}

export function buildWhatsAppUrl(template, lead, launchMode = "web", cleanTitle = true) {
  const targetPhone = lead.waPhone || (lead.phone ? `91${lead.phone}` : "");
  if (!targetPhone) return "";

  const encodedMsg = encodeURIComponent(
    personalizeTemplate(template, lead, cleanTitle),
  );

  if (launchMode === "app" || isMobileDevice()) {
    return `whatsapp://send?phone=${targetPhone}&text=${encodedMsg}`;
  }
  return `https://web.whatsapp.com/send?phone=${targetPhone}&text=${encodedMsg}`;
}

export function buildInstagramLaunchUrl(url, igLaunchMode = "profile") {
  if (!url) return "";
  if (igLaunchMode !== "dm") return url;
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split("/").filter(Boolean);
    const handle = parts[0]?.replace(/^@+/, "");
    if (handle) {
      return `https://ig.me/m/${encodeURIComponent(handle)}`;
    }
  } catch {
    // fall back to original URL
  }
  return url;
}

export function buildGoogleSocialSearchUrl(lead, platform, cleanTitle = true) {
  const domain = platform === "facebook" ? "facebook.com" : "instagram.com";
  const name =
    cleanBusinessName(lead.businessName || "", cleanTitle) ||
    String(lead.businessName || "").trim();
  const area =
    lead.area && lead.area !== "General" ? ` ${String(lead.area).trim()}` : "";
  const query = `site:${domain} "${name}"${area}`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
