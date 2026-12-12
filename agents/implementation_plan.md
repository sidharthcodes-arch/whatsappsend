# Social Handle Enrichment & Quota Alert System — Implementation Plan

This plan covers both the **product experience** and **technical architecture** for automatically discovering Instagram and Facebook handles for Google Maps leads in **Bigri Batta** using a 4-tier waterfall (**Website Crawler → Brave → Serper → SerpApi**) with hard daily and monthly/lifetime caps, email notifications when Serper hits its limit, and a \$0-forever manual Google search fallback.

---

## Part 1: Product Perspective

### 1. Problem & User Goal
Google Maps gives reliable business names and phone numbers, while Instagram and Facebook handles are often missing from Maps listings. Right now, [LeadTable.jsx](../client/src/components/LeadTable.jsx) and [MobileLeadList.jsx](../client/src/components/MobileLeadList.jsx) only render `—` when `socials.instagram` or `socials.facebook` is empty.

**Product goal:** Fill in real Instagram and Facebook profile URLs automatically wherever possible, keep monthly API spend strictly at **\$0**, notify you by email the moment one-time **Serper** credits are exhausted so you can disable or clear the key directly from **Super Admin → Credentials**, and always give a 1-click fallback when automated search cannot find a profile.

### 2. Core User Flows

#### Flow A: Batch Auto-Find on a Campaign or Lead List
1. User clicks **Auto-Find IG / FB** in the Outreach / Leads toolbar (filtered by selected campaign or all pending leads).
2. A compact progress bar runs batches of **10 leads at a time** (showing `"Scanning 20 / 60 leads · Found 14 IG, 8 FB"`), updating rows live as results return.
3. Leads that were already checked (`socialsCheckedAt` set) are skipped automatically unless the user explicitly checks **"Re-check previously scanned leads"**.

#### Flow B: 4-Step Enrichment & Exhaustion Fallback Flow
For each unchecked lead missing Instagram or Facebook:
1. **Website HTML Crawl (Unlimited, \$0 — Always Active):** If `lead.socials.website` exists, scan the homepage for `instagram.com/` and `facebook.com/` links **first** (0 search credits used). Even when every search API cap is exhausted, Website Crawl still runs.
2. **Brave Search API (1,000/mo free, app safety cap `900/mo`):** Queries `(site:instagram.com OR site:facebook.com) "<Business Name>" <Area>`. Resets automatically on the 1st of every month.
3. **Serper.dev (2,500 one-time free, app safety cap `2,400 lifetime`):** Runs Google search if Brave missed a local cafe/shop. Once it hits its limit, the backend emails you, auto-disables Serper in DB, and stops calling it cleanly.
4. **SerpApi (250/mo free, app safety cap `230/mo`):** Monthly-resetting Google fallback for local businesses when Brave and Serper are unavailable or missed.
5. **All-Limits-Used Fallback (Website Crawl + Direct `site:instagram.com` / `site:facebook.com` Links):** Once daily or monthly/lifetime caps across all search APIs are exhausted, automated enrichment gracefully finishes via Website Crawl alone while every remaining lead missing a handle gets direct **Find IG** / **Find FB** Google links (`site:instagram.com "<Business Name>" <Area>` and `site:facebook.com "<Business Name>" <Area>`).

*(Note: Provider order between Brave, Serper, and SerpApi is configurable at runtime in **Super Admin → Credentials**.)*

#### Flow C: Instant Manual Fallback + Quick Save (Unlimited, \$0)
- Any lead still missing Instagram or Facebook shows a **Find IG** / **Find FB** button instead of `—`.
- Clicking **Find IG** copies your active personalized template to clipboard and opens `https://www.google.com/search?q=site%3Ainstagram.com+"<Name>"+<Area>` in a new tab.
- A tiny inline **Save Handle** input (or pencil icon) in the row lets you paste the `@handle` or URL once (`PATCH /api/leads/:id`) so it persists in MongoDB.

#### Flow D: Profile vs. Direct DM Toggle
- Existing toggle pattern (like WhatsApp Web vs. App):
  - **Profile mode (`https://instagram.com/<handle>`):** Default — lets you click **Follow** first, then tap **Message** and paste.
  - **Direct DM mode (`https://ig.me/m/<handle>`):** Jumps directly into the DM thread to paste and send faster.

#### Flow E: Dedicated Usage Store, Caps, Super Admin Credentials & Serper Email Alert
- **Super Admin → Credentials Tab (DB-Only Management, No Provider Keys in `.env`):**
  - All third-party provider keys (`Brave`, `Serper`, `SerpApi`, `Resend`), provider priority order, daily pacing cap, monthly/lifetime caps, and alert email are configured **exclusively inside Super Admin Panel → Credentials** and persisted in MongoDB (encrypted at rest).
  - Keys are masked in the UI (`••••9f2a`) and can be added, rotated, disabled, or cleared anytime without editing `.env` or restarting/redeploying Heroku.
- **Dedicated Usage Store & Meters** (in MongoDB `ApiQuotaUsage`, managed in **Super Admin → Credentials** with compact status pills in the Workspace Auto-Find bar):
  - Tracks **both** a daily pacing cap (e.g. `50/day`) and period caps (`Brave: 900/mo`, `SerpApi: 230/mo`, `Serper: 2,400 lifetime`).
  - Turns **amber** at 80% usage and **red / Exhausted** at 100%, automatically falling back to Website Crawl + direct `site:` links.
- **Email Notification on Serper Limit:**
  - Triggered **once** when `serper` hits its lifetime safety cap (`2,400`) **or** when Serper returns HTTP `402` / `403` / `429` out-of-credits.
  - Email tells you exact usage count, confirms Serper has been auto-disabled in MongoDB so Brave/SerpApi continue working uninterrupted, and reminds you that you can clear the Serper key in **Super Admin → Credentials**.

---

## Part 2: Technical Perspective

### 1. Database Schema Changes (`server/models/`)

See [db_architecture.md](./db_architecture.md) for the complete database schema reference.

#### Update [Lead.model.js](../server/models/Lead.model.js)
Add tracking metadata so leads aren't re-queried redundantly and you can filter by enrichment source:
- `socialsCheckedAt: { type: Date, default: null }`
- `socialsSources: { instagram: { type: String, default: "" }, facebook: { type: String, default: "" } }` (values: `"csv" | "website" | "brave" | "serper" | "serpapi" | "manual"`)

#### New `ApiQuotaUsage.model.js`
Dedicated MongoDB collection storing exact request counts across the deployment so caps are enforced accurately across workspaces and restarts:
- `provider`: `"brave" | "serper" | "serpapi"`
- `periodKey`: `"YYYY-MM"` for `brave` & `serpapi` (auto-rolls over every month), and `"lifetime"` for `serper`
- `usedCount`: `Number` (default `0`, incremented atomically before/on request)
- `limit`: `Number` (`900` for Brave, `2400` for Serper, `230` for SerpApi; configured in **Super Admin → Credentials**)
- `dailyDate`: `String` (`"YYYY-MM-DD"`, resets daily counter automatically at UTC day boundary)
- `dailyUsedCount`: `Number` (requests used today for pacing)
- `disabled`: `Boolean` (auto-set to `true` when Serper exhausts its credits)
- `warningEmailSentAt`: `Date | null`
- `exhaustedEmailSentAt`: `Date | null`
- `lastUsedAt`: `Date | null`
- `lastError`: `String`
- Unique compound index `{ provider: 1, periodKey: 1 }`.

#### New `ProviderCredentials.model.js` (Super Admin Credentials Store)
Singleton deployment-wide document (`key: "credentials"`) managed strictly via `/api/admin/credentials` (`protect` + `requireSuperAdmin`):
- `providers`:
  - `brave`: `{ enabled, encryptedApiKey, keyMask, monthlyLimit (900) }`
  - `serper`: `{ enabled, encryptedApiKey, keyMask, lifetimeLimit (2400) }`
  - `serpapi`: `{ enabled, encryptedApiKey, keyMask, monthlyLimit (230) }`
  - `resend`: `{ enabled, encryptedApiKey, keyMask }`
- `providerOrder`: `[String]` (e.g. `["brave", "serper", "serpapi"]`)
- `dailyEnrichLimit`: `Number` (default `50`)
- `alerts`: `{ alertEmail, fromEmail }`
- `updatedBy`: `ObjectId` (ref `User`)

> **Encryption at rest:** API keys are encrypted with Node's built-in `crypto` (`aes-256-gcm`) using a single `CONFIG_ENCRYPTION_KEY` in `.env` before saving to MongoDB, masked on read (`••••9f2a`), and decrypted in memory only when making an outbound API call. No third-party provider API keys live in `.env`.

---

### 2. Backend Services (`server/services/`)

#### A. `socialEnrich.service.js`
1. **SSRF-Safe Website Extractor (`extractSocialsFromWebsite`):**
   - Validates `http:` / `https:` URLs and blocks loopback/private IP ranges (`127.0.0.1`, `10.x`, `192.168.x`, `169.254.x`, `::1`) before fetching.
   - Uses Node `fetch` with a `5000ms` timeout and max `1 MB` HTML read limit.
   - Extracts and normalizes `instagram.com/<handle>` and `facebook.com/<page>` links from `href="..."` attributes.
2. **Unified Search Query & Strict URL Normalizer:**
   - Cleans the Maps business name (stripping descriptors after `|`, `-`, `•`) and builds:
     `(site:instagram.com OR site:facebook.com) "<Clean Name>" <Area>`
   - Filters returned URLs strictly to profile roots:
     - **Instagram rejected paths:** `/p/`, `/reel/`, `/reels/`, `/stories/`, `/explore/`, `/tv/`, `/tags/`, `/accounts/`, `/share/`
     - **Facebook rejected paths:** `/posts/`, `/videos/`, `/reel/`, `/photos/`, `/events/`, `/groups/`, `/share/`, `/watch/`
   - Normalizes kept URLs to canonical profile URLs (`https://www.instagram.com/<handle>/`, `https://www.facebook.com/<page>/`).
3. **Provider Adapters + Atomic Quota Reservation:**
   - Before calling Brave / Serper / SerpApi, atomically reserve `1` unit in `ApiQuotaUsage` (checking both `usedCount < limit` and `dailyUsedCount < ENRICH_DAILY_LIMIT` for `dailyDate === todayUtc`, plus `disabled !== true`).
   - If reservation returns `null`, the provider is skipped immediately without making an external HTTP call.
   - If Serper returns an out-of-credit status (`400`/`402`/`403`/`429` with credit message), mark `disabled: true` on `serper/lifetime` and trigger `email.service.js`.
4. **Heroku Timeout Safety (`30s` H12 Limit):**
   - Endpoint enforces `limit <= 10` leads per request (`~2–5 seconds` per batch), with concurrency `3` inside the batch.

#### B. `email.service.js`
- Sends transactional alerts from Heroku over HTTPS (`POST https://api.resend.com/emails` using built-in `fetch`, zero extra npm dependencies, immune to cloud SMTP port blocks) or optional SMTP fallback if configured.
- Uses `findOneAndUpdate(..., { $set: { exhaustedEmailSentAt: new Date() } })` guarded by `exhaustedEmailSentAt: null` so **exactly one** alert email is sent when Serper reaches its cap—even under concurrent requests.

---

### 3. API Routes & Environment Config

#### Workspace Routes in [lead.routes.js](../server/routes/lead.routes.js)
- `POST /api/leads/enrich-socials`
  - Body: `{ campaignId?, leadIds?, limit = 10, force = false }`
  - Returns: `{ checkedCount, updatedCount, remainingUnchecked, results, quotas, alerts }`
- `GET /api/leads/enrich-quota`
  - Returns current `usedCount`, `limit`, `remaining`, `dailyUsedCount`, `dailyLimit`, `configured` (boolean from DB `ProviderCredentials`), and `disabled` for `brave`, `serper`, and `serpapi` (never exposes keys).
- Update `updateLead` (`PATCH /api/leads/:id`) in [lead.service.js](../server/services/lead.service.js) to allow saving/normalizing `socials.instagram` and `socials.facebook` (`socialsSources = "manual"`).

#### Super Admin Routes in [admin.routes.js](../server/routes/admin.routes.js) (`protect` + `requireSuperAdmin`)
- `GET /api/admin/credentials`
  - Returns masked provider keys (`hasKey`, `keyMask`), `enabled` flags, `providerOrder`, daily & period limits, alert email settings, and live `ApiQuotaUsage` meters.
- `PATCH /api/admin/credentials`
  - Encrypts and saves updated provider API keys (or clears a key when requested), toggles providers, updates `providerOrder`, daily/period limits, and `alerts`.
- `POST /api/admin/credentials/test-alert`
  - Sends a test alert email using the saved alert config to verify delivery.

#### Server Environment Config ([server/.env.example](../server/.env.example))
Only **one** encryption key is added to `.env` / Heroku Config Vars (all provider keys, limits, and alert emails are managed exclusively via **Super Admin → Credentials** in MongoDB):
```env
# Master key for encrypting Super Admin Credentials at rest in MongoDB (32-byte hex/base64)
CONFIG_ENCRYPTION_KEY=
```

---

### 4. Frontend Changes (`client/`)

1. **Super Admin → Credentials Tab ([Sidebar.jsx](../client/src/components/Sidebar.jsx), [MobileNav.jsx](../client/src/components/MobileNav.jsx), [App.jsx](../client/src/App.jsx), new `AdminCredentialsPage.jsx`):**
   - Add `admin_credentials` (**Credentials**) tab to the Super Admin sidebar & mobile nav (using `.admin-theme` cobalt/cyan/orchid palette).
   - Manage `Brave`, `Serper`, `SerpApi`, and `Resend` API keys (masked display + replace/clear), enable/disable switches, provider priority order, `dailyEnrichLimit`, per-provider period caps, `alertEmail` + `Test Alert` button, and live `ApiQuotaUsage` meters.
2. **[App.jsx](../client/src/App.jsx) (Workspace Panel):**
   - Add `igLaunchMode` (`"profile"` vs `"dm"`, persisted in `localStorage`) and `enrichQuotas` state loaded via `GET /api/leads/enrich-quota`.
   - Add `handleEnrichSocials({ campaignId, force, onProgress })` looping `POST /api/leads/enrich-socials` in batches of 10 until complete or aborted/quota-exhausted, refreshing leads and quotas live.
3. **New `SocialEnrichBar.jsx` (or inside [FiltersBar.jsx](../client/src/components/FiltersBar.jsx)):**
   - **Auto-Find IG / FB** button with progress counter (`Checking 10 / 40...`), stop/cancel button, and compact quota pills (`Brave 890 left · Serper 2,400 left · SerpApi 230 left`).
   - Displays a visible warning banner if any provider crosses 80% or disables at 100%.
4. **[LeadTable.jsx](../client/src/components/LeadTable.jsx) & [MobileLeadList.jsx](../client/src/components/MobileLeadList.jsx):**
   - When handle exists: opens `https://instagram.com/<handle>` or `https://ig.me/m/<handle>` (depending on `igLaunchMode`), copies personalized template, logs outreach.
   - When missing: renders **Find IG** / **Find FB** Google search link (`site:instagram.com "<name>" <area>`) with auto-copy + inline paste/save trigger (`PATCH /api/leads/:id`).

---

### 5. Verification Plan
- **Syntax & Build:** Run `node -c` on all new/modified server files and `npm run build --prefix whatsappsend/client`.
- **Unit / Scripted Logic Verification:** Verify AES-256-GCM credential encryption/masking round-trip, URL filtering (accepting profile URLs, rejecting `/reel/`, `/p/`, `/posts/`), SSRF private-IP rejection, atomic quota reservation blocking at daily and period limits, and one-time email trigger idempotency (`exhaustedEmailSentAt`).
- **Live End-to-End Test on Heroku + Vercel:**
  1. Add keys & alert email in **Super Admin → Credentials**, verify masked response on `GET /api/admin/credentials` and `GET /api/leads/enrich-quota` returns configured providers.
  2. Run a 5-lead batch with Website → Brave → Serper → SerpApi and verify `socials.instagram`, `socials.facebook`, `socialsSources`, and `socialsCheckedAt` persist in MongoDB.
  3. Test setting Serper's lifetime cap to `1` temporarily in **Super Admin → Credentials** on a test check to verify the limit alert email arrives and Serper flips to `disabled: true` automatically.

---

## Decisions & Remaining Open Choices

- **Credentials & Config Storage (`[DECIDED]`):** All third-party provider keys (`Brave`, `Serper`, `SerpApi`, `Resend`), limits, provider order, and alert email are stored **only in MongoDB** (encrypted with `CONFIG_ENCRYPTION_KEY`) and managed exclusively via the **Super Admin → Credentials** tab — not in `.env`.

Still open before implementing:
1. **Default Provider Priority Order:** Would you prefer **Brave (900/mo) → Serper (2,400 one-time) → SerpApi (230/mo)** (so you spend Brave's monthly credits first and burn Serper when Brave misses), **or** **Serper first** to use up the one-time credits right away? *(Editable anytime in **Super Admin → Credentials**.)*
2. **Default Daily Pacing Cap:** What daily cap feels right as the default (e.g. `50/day`, `100/day`, or unlimited up to the monthly caps)? *(Editable anytime in **Super Admin → Credentials**.)*
3. **Email Provider for the Serper Alert:** Is **Resend** (`resend.com`, free 100 emails/day, 1 API key, works cleanly on Heroku without SMTP port issues) good for you, or would you prefer Gmail SMTP with an App Password (`nodemailer`)?
