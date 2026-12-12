const { ApiQuotaUsage } = require("../models/ApiQuotaUsage.model");
const { ApiError } = require("../utils/asyncHandler");
const { getDecryptedProviderConfig } = require("./providerCredentials.service");

async function sendResendEmail({ apiKey, from, to, subject, html, text }) {
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html, text }),
    signal: AbortSignal.timeout(8000),
  });

  const body = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = body?.message || body?.error || `HTTP ${resp.status}`;
    throw new Error(`Resend email failed: ${msg}`);
  }
  return body;
}

async function resolveAlertTransport() {
  const config = await getDecryptedProviderConfig();
  const resend = config.providers?.resend;
  const alertEmail = config.alerts?.alertEmail;
  const fromEmail =
    config.alerts?.fromEmail || "Bigri Batta <onboarding@resend.dev>";

  if (!resend?.enabled || !resend?.apiKey || !alertEmail) {
    return null;
  }
  return { apiKey: resend.apiKey, to: alertEmail, from: fromEmail };
}

async function sendSerperExhaustedAlert({ usedCount, limit, reason }) {
  const transport = await resolveAlertTransport();
  if (!transport) return false;

  // Claim once atomically so concurrent batch workers never double-send
  const claimed = await ApiQuotaUsage.findOneAndUpdate(
    {
      provider: "serper",
      periodKey: "lifetime",
      exhaustedEmailSentAt: null,
    },
    { $set: { exhaustedEmailSentAt: new Date() } },
    { new: true },
  );
  if (!claimed) return false;

  const subject = "[Bigri Batta] Serper lifetime quota exhausted & auto-disabled";
  const text = [
    "Bigri Batta Social Enrichment Alert",
    "",
    `Serper has reached its limit and has been auto-disabled in MongoDB.`,
    `Usage: ${usedCount} / ${limit}`,
    reason ? `Reason: ${reason}` : "",
    "",
    "Brave Search and SerpApi (plus unlimited Website HTML Crawl) continue working normally.",
    "You can remove or replace the Serper key anytime in Super Admin -> Credentials.",
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.6;color:#111827">
      <h2 style="margin:0 0 12px">Serper Credits Exhausted</h2>
      <p>Serper has reached its quota limit and was automatically disabled in MongoDB.</p>
      <ul>
        <li><strong>Usage:</strong> ${usedCount} / ${limit}</li>
        ${reason ? `<li><strong>Reason:</strong> ${reason}</li>` : ""}
      </ul>
      <p>Website Crawl, Brave Search, and SerpApi will continue operating normally. You can clear or rotate the Serper key in <strong>Super Admin &rarr; Credentials</strong>.</p>
    </div>
  `;

  try {
    await sendResendEmail({ ...transport, subject, text, html });
    return true;
  } catch (err) {
    console.warn("Failed to send Serper exhausted email:", err.message);
    return false;
  }
}

async function sendWarningAlertIfNeeded({
  provider,
  periodKey,
  usedCount,
  limit,
}) {
  if (!limit || limit <= 0) return false;
  if (usedCount < Math.floor(limit * 0.8)) return false;

  const transport = await resolveAlertTransport();
  if (!transport) return false;

  const claimed = await ApiQuotaUsage.findOneAndUpdate(
    {
      provider,
      periodKey,
      warningEmailSentAt: null,
    },
    { $set: { warningEmailSentAt: new Date() } },
    { new: true },
  );
  if (!claimed) return false;

  const pct = Math.round((usedCount / limit) * 100);
  const subject = `[Bigri Batta] ${provider.toUpperCase()} quota at ${pct}% (${usedCount}/${limit})`;
  const text = `${provider.toUpperCase()} (${periodKey}) has reached ${pct}% of its configured cap (${usedCount} / ${limit}).`;

  try {
    await sendResendEmail({
      ...transport,
      subject,
      text,
      html: `<p>${text}</p>`,
    });
    return true;
  } catch (err) {
    console.warn(`Failed to send ${provider} warning email:`, err.message);
    return false;
  }
}

async function sendTestAlertEmail() {
  const config = await getDecryptedProviderConfig();
  const resend = config.providers?.resend;
  const alertEmail = config.alerts?.alertEmail;
  const fromEmail =
    config.alerts?.fromEmail || "Bigri Batta <onboarding@resend.dev>";

  if (!resend?.enabled || !resend?.apiKey) {
    throw new ApiError(
      400,
      "Enable Resend and save a Resend API key before sending a test alert.",
    );
  }
  if (!alertEmail) {
    throw new ApiError(400, "Enter and save an Alert Email address first.");
  }

  await sendResendEmail({
    apiKey: resend.apiKey,
    from: fromEmail,
    to: alertEmail,
    subject: "[Bigri Batta] Test Quota Alert Email",
    text: "Your Bigri Batta Super Admin alert email configuration is working.",
    html: "<p>Your <strong>Bigri Batta</strong> Super Admin alert email configuration is working.</p>",
  });

  return { ok: true, sentTo: alertEmail };
}

module.exports = {
  sendResendEmail,
  sendSerperExhaustedAlert,
  sendWarningAlertIfNeeded,
  sendTestAlertEmail,
};
