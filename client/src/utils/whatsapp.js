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
  const encodedMsg = encodeURIComponent(
    personalizeTemplate(template, lead, cleanTitle),
  );
  const targetPhone = lead.waPhone || `91${lead.phone}`;

  if (launchMode === "app" || isMobileDevice()) {
    return `whatsapp://send?phone=${targetPhone}&text=${encodedMsg}`;
  }
  return `https://web.whatsapp.com/send?phone=${targetPhone}&text=${encodedMsg}`;
}
