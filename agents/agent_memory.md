# `agent_memory.md` — Bigri Batta Project Memory

> **Canonical Context File for AI Agents**
> Repository root: `whatsappsend/` (paired with sibling Chrome extension folder `../maps-csv/`).

---

## Instructions for Future Agents

Every AI agent working on this repository **must** follow these rules before and after acting:

1. **Read `agent_memory.md` completely** before starting any task (also check `agents/db_architecture.md` and `agents/implementation_plan.md` when working on database schemas or enrichment).
2. **Inspect the relevant source files directly** before proposing or making code edits; never assume file contents or symbol names from memory.
3. **Treat the current codebase as the source of truth** for what is implemented vs. planned. If documentation conflicts with code, report the discrepancy instead of guessing.
4. **Follow established architectural, UI/UX, and multi-tenant conventions** documented here.
5. **Check existing helpers, routes, and models** before introducing new dependencies, endpoints, or duplicate components.
6. **Avoid repeating previously rejected approaches** (e.g., do not build direct Google SERP scrapers on Heroku/VPS, do not use Google Custom Search JSON API, do not revert templates to client-only state).
7. **Update `agent_memory.md` after every meaningful change** (features, schema updates, architectural decisions, deployments, bug fixes, or resolved open questions).
8. **Never delete historical decisions or Change History entries** that explain why the system works the way it does.
9. **Ask for clarification** when product behavior, schema migrations, or external service choices are ambiguous.
10. **Never expose secrets, passwords, API keys, or tokens** in this file, commits, or code.

---

## 1. Project Overview

- **Project Name:** **Bigri Batta** (`bigri-batta-api` / `bigri-batta-client`) + **Google Maps CSV Lead Scraper** (`../maps-csv/`).
- **Purpose:** End-to-end local B2B lead generation and multi-channel outreach SaaS platform (focused on Indian local SMBs such as cafes, salons, and clinics).
- **Problem Being Solved:**
  1. Extracting structured business leads (including phones, websites, ratings, reviews) cleanly from Google Maps without duplicates.
  2. Tracking multi-workspace outreach across WhatsApp, Instagram, and Facebook with anti-ban pacing (daily limits, cooldown timers), CRM pipeline stages, follow-ups, analytics, and persistent message templates.
- **Target Users:** Solo agencies, local B2B freelancers, and small outreach teams running local lead-gen workflows from both desktop and mobile phones.
- **Core Objectives:**
  - Multi-tenant workspace isolation in MongoDB.
  - Reliable desktop + mobile browser outreach UX (`whatsapp://send` deep links on phones, `web.whatsapp.com` on desktop).
  - Zero-waste lead deduplication on CSV re-imports.
  - Zero-surprise free-tier cloud deployment and API usage.
- **Current Development Stage:** **Live MVP in Production** (split deployment: React SPA on Vercel, Express API on Heroku, MongoDB Atlas M0 database). Core CRM, multi-tenancy, campaign tracking, analytics, and DB-synced template selection/editing are live; automated Instagram/Facebook handle enrichment is designed and documented (`agents/implementation_plan.md`) but **not yet implemented**.

---

## 2. Technology Stack and Architecture

### Workspace Layout
- `whatsappsend/` *(Git repo `github.com:sidharthcodes-arch/whatsappsend.git`, branch `main`)*:
  - `client/` — Production React + Vite + Tailwind SPA.
  - `server/` — Production Node.js / Express MVC + Mongoose REST API.
  - `extension/` — Manifest V3 Chrome Extension (`manifest.json`, `shared.js`, `content.js`, `popup.html`, `popup.js`, `icons/icon.png`, `README.md`) tailored to scrape Google Maps and export 10-column Bigri-Batta-ready CSVs.
  - `agents/` — Project memory, planning & architecture docs (`agent_memory.md`, `db_architecture.md`, `implementation_plan.md`).

### Frontend (`client/`)
- **Framework:** React `^18.3.1`, Vite (`@vitejs/plugin-react ^4.3.4`), ES modules (`"type": "module"`).
- **Styling:** Tailwind CSS `^3.4.17` (`darkMode: "class"`), `autoprefixer ^10.4.20`, `postcss ^8.4.49`, custom dark glassmorphism utility classes in `client/src/index.css`.
- **Icons:** `lucide-react ^0.469.0`.
- **State & Auth:** React Context (`AuthContext.jsx`, `WorkspaceContext.jsx`) + `services/api.js` using `VITE_API_URL` (via `buildApiUrl(path)`) + `localStorage` (`token`, active `workspaceId`, and Local Preview fallback state).
- **Routing:** Dual-panel view-state navigation inside `App.jsx`: Workspace Panel (`dashboard`, `outreach`, `leads`, `campaigns`, `templates`, `analytics`, `settings`) and Super Admin Panel (`admin_dashboard`, `admin_workspaces`, `admin_users`, `admin_settings`), with `client/vercel.json` SPA rewrite (`/(.*)` → `/index.html`).

### Backend (`server/`)
- **Runtime & Framework:** Node.js + Express `^4.21.2` (CommonJS), `dotenv ^16.4.7`, `cors ^2.8.5`.
- **Architecture:** Express MVC (`routes/` → `controllers/` → `services/` → `models/`), centralized `asyncHandler` + `ApiError` error middleware.
- **Auth & Security:** `jsonwebtoken ^9.0.2` (JWT Bearer token), `bcryptjs ^2.4.3`, `protect` + `requireSuperAdmin` auth middleware, `requireWorkspace` / `requireWorkspaceAdmin` multi-tenant middleware (`x-workspace-id` header or user's `defaultWorkspaceId`).

### Database
- **MongoDB** via **Mongoose `^8.9.5`**, using cached connection pooling (`global.__bigriBattaMongo` in `server/config/db.js`, `maxPoolSize: 10`, `bufferCommands: false`).
- **Production DB:** MongoDB Atlas M0 free tier (`Bigri-batta-db`, AWS `ap-south-1`, database name `bigri_batta`).

### External Services & Deployment Environment
- **Frontend Hosting:** **Vercel** (`https://whatsappsend-beta.vercel.app`), Root Directory set to `client`, Framework Preset `Vite`, auto-deploys on push to `main`, reads build-time env var `VITE_API_URL`.
- **Backend Hosting:** **Heroku** app `bigri-batta-api` (Basic Dyno `~$7/month` covered by GitHub Student Pack `$13/month` platform credits), deploying `server/` subfolder via `https://github.com/timanovsky/subdir-heroku-buildpack.git` (`PROJECT_PATH=server`) + `heroku/nodejs`.
- **Client ↔ Server Communication:** Browser loads React static assets from Vercel and makes authenticated CORS `fetch` requests (`Authorization: Bearer ...`, `x-workspace-id: ...`) directly to Heroku (`VITE_API_URL`), allowed via Heroku `CLIENT_ORIGIN`. Locally, Vite (`vite.config.js` port `5173`) proxies `/api` to `http://localhost:5000`.

---

## 3. Features and Functionality

| Feature | How It Works | Status | Dependencies / Limitations |
|---|---|---|---|
| **Google Maps CSV Scraper** (`extension/`) | Chrome MV3 extension scrolls Google Maps listings (`Start Batch` for `N` leads, `∞ All` until end of list, or visual `Mark Range` Start/End markers), polls detail panels, strips `"Visited link"`, classifies Website/IG/FB links, and exports 10-column Bigri Batta CSV named from the search query | `[IMPLEMENTED]` | Desktop Chrome / Chromium browsers only |
| **Auth & Local Preview Mode** | JWT register/login (`/api/auth/register`, `/login`, `/me`); auto-creates default workspace; Preview mode stores demo data in `localStorage` | `[IMPLEMENTED]` | Preview mode data stays local to browser `localStorage` |
| **Multi-Tenant Workspaces** | Users own/join multiple workspaces (`owner`, `admin`, `member`); `x-workspace-id` isolates all CRM queries | `[IMPLEMENTED]` | Switching workspace updates `User.defaultWorkspaceId` via `/select` |
| **Campaigns Management** | Create/update/delete campaigns (`name`, `area`, `niche`, `status`) with per-campaign lead funnel stats | `[IMPLEMENTED]` | Campaign names must be unique per workspace |
| **CSV Lead Import & Dedup** | Parses CSV, classifies IG/FB links mixed into Website column, normalizes Indian mobile numbers, supports `allowNoPhone` (saving no-phone/social-only leads for Website/IG/FB outreach), and deduplicates by `phone` or `dedupKey` within batch & against MongoDB | `[IMPLEMENTED]` | Requires `businessName` when `allowNoPhone` is enabled; empty `phone` leads disable WhatsApp and use IG/FB |
| **Outreach & CRM Lead Table / Mobile Cards** | Filter by campaign, area, category, status, website/social presence, max reviews, search; edit name/notes/status inline; copy message; open WhatsApp (`web.whatsapp.com` vs `whatsapp://send`) or IG (`Profile` vs `Direct DM`) / FB; `Find IG` / `Find FB` Google search links + inline handle save when missing | `[IMPLEMENTED]` | `GET /api/leads` defaults to `limit=500` in `App.jsx` (`listLeads` supports pagination/filters) |
| **Anti-Ban Pacing & Quota Counter** | Tracks today's WhatsApp sends via `OutreachLog` against `dailyWhatsAppLimit` (`15`) and starts `cooldownSec` (`35s`) timer | `[IMPLEMENTED]` | Client prompts confirmation once daily limit reached |
| **DB-Synced Templates & Explicit Edit/Save** | `Template.isDefault` persisted in MongoDB; synced dropdown in Outreach (`TemplateCard.jsx`) + `Set as Default` / `Default` badge in `TemplatesPage.jsx`; view mode locked until clicking **Edit** → **Save Changes**; quick **Copy** button in Outreach | `[IMPLEMENTED]` | Commit `dcb3f85` + `78db66d` pushed to `main`; Heroku manual deploy needed for `/api/templates/:id/default` if auto-deploy not enabled |
| **Analytics & Dashboard** | Funnel counts, area breakdown, channel counts, daily sends, top categories, follow-up due tracking | `[IMPLEMENTED]` | Powered by `/api/analytics/overview` |
| **Mobile Responsive UI** | `MobileHeader` + `MobileBottomNav` (`lg:hidden`), `MobileLeadList` card layout (`md:hidden`), `whatsapp://send` native deep-links | `[IMPLEMENTED]` | Web app works on phones; Chrome scraper extension requires desktop Chrome |
| **Super Admin Control Plane (Two-Panel SaaS Shell)** | `User.platformRole` (`super_admin` via `SUPER_ADMIN_EMAILS` or admin promotion), TopBar/MobileHeader panel switcher (`Super Admin Panel` ↔ `Workspace Panel`), Super Admin defaults to Admin Dashboard, accesses all workspaces in Workspace Panel, and manages Dashboard, Workspaces (suspend/activate/delete/open), Users (edit/deactivate/delete with self-protection), Credentials (AES-256-GCM encrypted provider keys, priority order, daily/period caps, alert email, quota meters), and Global Settings (`allowPublicSignup`, `maintenanceMode`) | `[IMPLEMENTED]` | Requires `SUPER_ADMIN_EMAILS` and `CONFIG_ENCRYPTION_KEY` env vars & Heroku redeploy |
| **Automated IG/FB Enrichment + Quota Tracker + Serper Email Alert** | SSRF-safe Website HTML crawl ($0) + Brave / Serper / SerpApi waterfall with `ApiQuotaUsage` daily & period caps, one-time Resend exhaustion alert email, `SocialEnrichBar` 10-lead batching with **per-lead / Select All checkbox selection** (`Auto-Find Selected (N)`), Profile vs DM mode toggle, and `Find IG`/`Find FB` Google links + inline handle save | `[IMPLEMENTED]` | Verified via syntax, SSRF/URL/crypto unit checks, and `vite build`; live DB/API end-to-end test pending local/Heroku run |

---

## 4. UI/UX and Design Guidelines

Defined in `client/index.html`, `client/src/index.css`, and `client/tailwind.config.js`:

- **Theme & Palette:** Dark mode enforced (`<html lang="en" class="dark">`, `:root { color-scheme: dark; }`):
  - **Workspace Panel:** Page background `#070512`, inset `#0a0817` (`.soft-inset`), sidebar `#0c091a` (`.sidebar-glow`), tiles `#0c091c` (`.soft-tile`), primary brand accents `#7c3aed` → `#5b21b6` (`.nav-active`).
  - **Super Admin Panel (`.admin-theme`):** Deep midnight cobalt `#050915` canvas, `#080e1f` sidebar, `#0b1326` tiles, `#060b18` inset, and electric cyan → indigo → logo-orchid `.nav-active` (`#0284c7 → #4338ca → #a21caf`).
  - Status accents: emerald (Sent / Default / OK), sky (Replied), violet (Demo / Tags), amber (Won / Warnings / Ratings), rose (Errors / Delete), pink (Instagram badges), blue (Facebook badges).
- **Surface & Elevation Pattern:** **Shadow-first glassmorphism** (`.glass-card`, `.soft-tile`, `.soft-inset`) using subtle `rgba(255,255,255,0.03–0.05)` top inset highlights and soft dark drop shadows rather than harsh 1px borders.
- **Typography:** `"Inter", system-ui, -apple-system, sans-serif`, `15px` base font, `1.55` line-height.
- **Layout & Breakpoints:**
  - Desktop (`lg+`): Fixed left `Sidebar` + `TopBar` + full data views.
  - Mobile (`< lg` / `< md`): Sticky `MobileHeader` (`lg:hidden`), 5-tab `MobileBottomNav` (`lg:hidden`), and expandable `MobileLeadCard` list (`md:hidden` replacing desktop `LeadTable`).
- **Component & UX Conventions:**
  - Templates in Outreach (`TemplateCard.jsx`) and Saved Templates (`TemplatesPage.jsx`) are **locked/read-only by default**; edits require clicking **Edit** → modifying fields (`TemplateEditorForm.jsx` + `TemplateTokenPills.jsx`) → **Save Changes** so DB state and UI never silently diverge.
  - **Restriction:** Do not introduce light-mode themes, hard flat borders replacing `.glass-card` / `.soft-inset`, or unrequested layout redesigns.

---

## 5. Business Logic and Workflows

1. **Workspace Tenant Isolation:**
   - Every authenticated workspace call resolves `req.workspace` from `x-workspace-id` or `req.user.defaultWorkspaceId`. All database queries filter by `workspaceId`.
2. **Phone Normalization & Optional No-Phone Rule (`server/utils/normalize.js`):**
   - `extractIndianMobile()` strips non-digits and extracts 10-digit Indian mobile numbers starting with `[6-9]` (stripping optional leading `91` or `0`).
   - When `onlyMobile` is enabled, valid Indian mobiles store `phone` (`10` digits), `waPhone` (`91` + `10` digits), and `displayPhone` (`+91 XXXXXXXXXX`), while landlines become `{ phone: null, waPhone: "", displayPhone: raw, isNonMobile: true }`.
   - When `allowNoPhone` is enabled (default `true`), places without a mobile/phone still import with `phone: null`, `waPhone: ""`, and a workspace-unique `dedupKey` (canonical Maps URL slug or `name|area|address`) for IG/FB outreach.
3. **CSV Import & Duplicate Prevention (`server/services/lead.service.js`):**
   - `classifyWebsiteField()` moves Instagram/Facebook URLs accidentally scraped into the Maps `Website` column into `socials.instagram` / `socials.facebook`.
   - Runs `ensureLeadIndexes()` once per process to migrate legacy non-partial `workspaceId_1_phone_1` indexes if present.
   - Deduplicates inside the uploaded batch (`batchPhoneMap` keyed by `phone`, `batchNoPhoneMap` keyed by `dedupKey`) and queries `Lead.find(...)` before `Lead.insertMany(..., { ordered: false })`.
   - **Important Rule:** Deduplication is **workspace-wide**, not campaign-specific (partial unique `{ workspaceId: 1, phone: 1 }` and `{ workspaceId: 1, dedupKey: 1 }`), so importing the same business into a second campaign inside the same workspace skips it as a duplicate rather than contacting the same business twice.
4. **WhatsApp Launch & Safety Cooldown (`client/src/utils/whatsapp.js`, `App.jsx`):**
   - `isMobileDevice()` detects mobile user agents or narrow touch screens (`<= 768px`) and switches URLs from `https://web.whatsapp.com/send?...` to `whatsapp://send?...`.
   - Clicking Send logs outreach (`POST /api/leads/:id/outreach`), starts the workspace cooldown countdown, and prompts confirmation if daily limit is reached or lead was already contacted.
5. **DB-Synced Template Workflow:**
   - Creating the first template or calling `PATCH /api/templates/:id/default` atomically sets `isDefault: true` on that template and `false` on sibling templates in the workspace.
   - Deleting the default template promotes the newest remaining workspace template to `isDefault: true`.
   - Supported template placeholders: `{name}`, `{category}`, `{area}`, `{rating}`, `{reviews}`, `{website}`, `{instagram}`, `{facebook}`, `{address}`.
6. **Super Admin & Global Controls (`server/services/admin.service.js`, `globalSettings.service.js`):**
   - `SUPER_ADMIN_EMAILS` automatically promotes matching accounts to `platformRole: "super_admin"` on register/login/request and skips auto-creating a personal workspace at registration.
   - On login, `super_admin` defaults to **Super Admin Panel**; switching to **Workspace Panel** via the TopBar/MobileHeader dropdown grants access to switch across **all** workspaces on the platform (`requireWorkspace` bypasses `members` check for `super_admin`).
   - Super Admins cannot delete, deactivate, or demote themselves (and accounts listed in `SUPER_ADMIN_EMAILS` are also protected from demotion/deactivation/deletion).
   - `GlobalSettings.allowPublicSignup` gates `/api/auth/register` for non-super-admin accounts; `GlobalSettings.maintenanceMode` returns `503` for non-super-admin logins and protected API requests while leaving Super Admin login and `/api/admin/*` operational.

---

## 6. Database and Data Structure

Full field-by-field schema documentation lives in **[`agents/db_architecture.md`](./db_architecture.md)**. Summary of collections in `server/models/`:

- **`User` (`User.model.js`):** `name`, `email` (`unique`), `passwordHash` (`select: false`), `platformRole` (`user|super_admin`), `isActive`, `defaultWorkspaceId` (`ref: Workspace`).
- **`Workspace` (`Workspace.model.js`):** `name`, `slug` (`unique`), `ownerId` (`ref: User`), `status` (`active|suspended`), `members[]` (`userId`, `role`), `settings` (`dailyWhatsAppLimit`, `cooldownSec`, `defaultMaxReviews`).
- **`Campaign` (`Campaign.model.js`):** `workspaceId`, `name`, `area`, `niche`, `description`, `status` (`active|paused|completed`), `createdBy`. Compound unique index: `{ workspaceId: 1, name: 1 }`.
- **`Lead` (`Lead.model.js`):** `workspaceId`, `campaignId`, `phone` (`default: null`), `dedupKey` (`default: null`), `displayPhone`, `waPhone`, `businessName`, `category`, `area`, `socials.{website,instagram,facebook}`, `socialsCheckedAt`, `socialsSources.{instagram,facebook}`, `metrics.{rating,reviews,reviewCount}`, `address`, `mapsUrl`, `status` (`pending|sent|replied|demo|won|ignored`), `notes`, `sentCount`, `lastChannel`, `lastContactedAt`, `nextFollowupAt`, `createdBy`. Partial unique indexes: `{ workspaceId: 1, phone: 1 }` (`$type: "string"`) and `{ workspaceId: 1, dedupKey: 1 }` (`$type: "string"`), plus `{ workspaceId: 1, socialsCheckedAt: 1 }`.
- **`Template` (`Template.model.js`):** `workspaceId`, `title`, `body`, `stageTag`, `isDefault`, `createdBy`. Indexes: `{ workspaceId: 1 }`, `{ workspaceId: 1, isDefault: 1 }`.
- **`OutreachLog` (`OutreachLog.model.js`):** `workspaceId`, `leadId`, `campaignId`, `userId`, `channel` (`whatsapp|instagram|facebook|email`), `templateId`, `note`, `sentAt`.
- **`GlobalSettings` (`GlobalSettings.model.js`):** Singleton (`key: "global"`) storing `allowPublicSignup`, `maintenanceMode`, `updatedBy`.
- **`ApiQuotaUsage` (`ApiQuotaUsage.model.js`):** Deployment-global `{ provider, periodKey }` unique counter for `brave` (`YYYY-MM`), `serper` (`lifetime`), and `serpapi` (`YYYY-MM`) with daily pacing & alert flags.
- **`ProviderCredentials` (`ProviderCredentials.model.js`):** Singleton (`key: "credentials"`) storing AES-256-GCM encrypted API keys (`brave`, `serper`, `serpapi`, `resend`), `providerOrder`, `dailyEnrichLimit`, provider caps, and alert email settings managed solely via **Super Admin → Credentials** (requiring `CONFIG_ENCRYPTION_KEY` in `.env`).

**Migration Notes:** Existing templates created before `isDefault` was added default to `isDefault: false` (`App.jsx` gracefully falls back to `templates[0]` until one is marked default or newly created).

---

## 7. Development Environment

### Prerequisites & Local Setup
- **Node.js** + **npm**, plus local **MongoDB** (or MongoDB Atlas URI).
- **Backend (`whatsappsend/server/`):**
  ```powershell
  cd whatsappsend/server
  npm install
  # Copy .env.example to .env and fill MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN
  npm run dev      # node --watch server.js (port 5000)
  ```
- **Frontend (`whatsappsend/client/`):**
  ```powershell
  cd whatsappsend/client
  npm install
  # Optional .env: leave VITE_API_URL blank locally so Vite proxies /api -> localhost:5000
  npm run dev      # vite dev server (port 5173)
  npm run build    # production bundle verification (dist/)
  ```

### Required Environment Variables (Names Only — Never Commit Real Values)
- **Server (`server/.env.example`):** `PORT` (do not set on Heroku; injected automatically), `NODE_ENV`, `CLIENT_ORIGIN` (comma-separated frontend origins), `MONGODB_URI` (must include DB path `/bigri_batta` before `?`), `JWT_SECRET`, `JWT_EXPIRES_IN`, `SUPER_ADMIN_EMAILS` (comma-separated emails promoted to `super_admin`), `CONFIG_ENCRYPTION_KEY` (64-char hex or 32-byte key for encrypting `ProviderCredentials` in MongoDB).
- **Client (`client/.env.example`):** `VITE_API_URL` (blank locally; set to Heroku base URL without trailing slash on Vercel).

### Verification & Testing Procedures
- Backend syntax verification: `node -c <file>` on modified server modules; verify `/api/health` returns `{"ok":true,"service":"bigri-batta-api","dbConnected":true,"dbError":null}`.
- Frontend build check: `npm run build --prefix whatsappsend/client` (`vite build` exit code `0`).
- Automated test suite: **None present in repository yet** (`[GAP / TECHNICAL DEBT]`).

### Production Deployment Workflow
- **Vercel (`client/`):** Root Directory = `client`, Framework Preset = `Vite`, Env Var `VITE_API_URL=https://<heroku-app>.herokuapp.com`. Auto-deploys on push to `main`. Requires `client/vercel.json` SPA rewrites.
- **Heroku (`server/`):** Buildpacks in order: (1) `https://github.com/timanovsky/subdir-heroku-buildpack.git`, (2) `heroku/nodejs`. Config vars: `PROJECT_PATH=server`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `NODE_ENV=production`, `CLIENT_ORIGIN=https://whatsappsend-beta.vercel.app`. MongoDB Atlas IP Access List must include `0.0.0.0/0` because Heroku dyno IPs rotate. Deploy via **Deploy → Manual deploy (`main`)** (or enable Automatic Deploys).

---

## 8. Important Decisions and Their Reasoning

1. **Split Deployment (Vercel Frontend + Heroku Backend) instead of Single Vercel Serverless Hosting:**
   - **Reason:** User already owns Heroku (`$312` GitHub Student Pack credits = `$13/month × 24m`), Heroku Basic Dyno (`$7/mo`) eliminates cold starts and serverless execution/connection quirks, while Vercel serves the React SPA fast with free CI/CD.
2. **Heroku `subdir-heroku-buildpack` (`PROJECT_PATH=server`) without Local Heroku CLI:**
   - **Reason:** Avoids installing Heroku CLI on Windows and avoids deploying frontend `client/` files to the API dyno; works directly from Heroku Dashboard GitHub integration.
3. **Explicit `/bigri_batta` Database Name in Atlas URI:**
   - **Reason:** Without a database path after `.mongodb.net/`, MongoDB writes to `test`. Switching `MONGODB_URI` to `/bigri_batta` keeps application collections isolated from Atlas sample data (`sample_mflix`).
4. **DB-Persisted `Template.isDefault` + Locked View / Explicit Edit→Save UX:**
   - **Reason:** Hardcoded `DEFAULT_TEMPLATE` and surface-level React state broke cross-device persistence (desktop vs. mobile) and misled users into thinking Outreach edits saved to MongoDB. Locking Outreach & Templates behind **Edit → Save Changes** guarantees UI and DB always match.
5. **Social Handle Discovery Architecture (`Website Crawl → Brave → Serper → SerpApi → Direct site: Links`) instead of DIY Google Scraping / Dedicated VPS:**
   - **Rejected Approaches:**
     - **Direct Google SERP scraping from Heroku or a dedicated VPS:** All cloud/datacenter IP blocks trigger immediate anti-bot / reCAPTCHA gates on Google Search and Instagram login walls.
     - **Bulk automated Google SERP loops from user's laptop:** Pops reCAPTCHA on the user's home IP and doesn't work when operating from a mobile phone.
     - **Google Custom Search JSON API:** Closed to new customers and shutting down January 1, 2027.
   - **Chosen Approach:** Free unlimited Website HTML crawl first (and permanently active even after quotas run out) + free/hard-capped monthly search APIs (`Brave` 1,000/mo, `SerpApi` 250/mo) + `Serper` (2,500 one-time with automatic DB disable + single email alert so key can be removed cleanly) + unlimited 1-click Google `site:instagram.com` / `site:facebook.com` links (`Find IG` / `Find FB`) with inline save.

---

## 9. Current Progress

- **Completed:**
  - Full-stack Bigri Batta SaaS app (`server/` + `client/`) committed and pushed up to `78db66d`.
  - MongoDB Atlas `Bigri-batta-db`, Heroku `bigri-batta-api`, and Vercel `whatsappsend-beta.vercel.app` (with `Root Directory = client` & `Vite` preset) provisioned and verified (`/api/health` returned `dbConnected: true`).
  - Inline template editing (`13edc7f`), DB-synced default template selection + Outreach dropdown + locked Edit/Save flow (`dcb3f85`), and Outreach quick Copy button (`78db66d`).
  - Architecture & plan docs created in `agents/db_architecture.md`, `agents/implementation_plan.md`, and `agents/agent_memory.md` (committed at `36d9697`).
  - Super Admin v1 (two-panel top-navbar switcher, `.admin-theme` palette, `User.platformRole` + `isActive`, `Workspace.status`, `GlobalSettings`, `/api/admin/*`, and `AdminDashboardPage` / `AdminWorkspacesPage` / `AdminUsersPage` / `AdminSettingsPage`) implemented and verified with `node -c` + `vite build`.
  - **Super Admin → Credentials** (`ProviderCredentials.model.js`, AES-256-GCM encryption via `CONFIG_ENCRYPTION_KEY`, `AdminCredentialsPage.jsx`, `/api/admin/credentials`) and **Auto-Find IG / FB** (`ApiQuotaUsage.model.js`, `socialEnrich.service.js`, `email.service.js`, `SocialEnrichBar.jsx`, `MissingSocialAction.jsx`, Profile/DM toggle, inline handle save) implemented and verified (`node -c`, unit assertions for crypto/URLs/SSRF, `vite build`).
- **In Progress / Unverified in Production:**
  - Super Admin v1 + `CLIENT_ORIGIN` trim pushed to `main` (`9255994`); Super Admin → Credentials + Social Enrichment changes are uncommitted locally and require local + production end-to-end testing (`SUPER_ADMIN_EMAILS` and `CONFIG_ENCRYPTION_KEY` on Heroku + redeploy).
- **Known Limitations & Technical Debt:**
  - `server/vercel.json` remains in `server/` (unused for Heroku deploy).
  - `App.jsx` fetches `/api/leads?limit=500` hardcoded; workspaces exceeding 500 leads will need pagination UI.
  - No automated test suite (`jest` / `vitest`) exists yet.

---

## 10. Pending Tasks and Roadmap

### Immediate Tasks
1. Test **Super Admin → Credentials** and **Auto-Find IG / FB** locally (start `server` + `client`, paste API keys in Super Admin → Credentials, run Auto-Find on leads, test `Find IG`/`Find FB` + inline handle save).
2. Set `SUPER_ADMIN_EMAILS` and `CONFIG_ENCRYPTION_KEY` in Heroku Config Vars, then commit/push and deploy both Vercel (`client/`) and Heroku (`server/`).

### Short-Term Improvements
1. Minor cleanups: remove legacy root files (`whatsappsend/index.html`, `whatsappsend/scraper.js`, empty `whatsappsend/extension/`, `server/vercel.json`) and update MongoDB Atlas sample/test cleanup if desired.

### Long-Term / Unapproved Ideas *(Not Approved for Implementation Yet)*
- Connecting `../maps-csv/` Chrome extension directly to the Bigri Batta API (one-click push to campaign without manual CSV upload, or saving handles from open tabs).
- Adding server-side pagination UI for workspaces > 500 leads.
- Optional **Tavily** (`1,000/mo` free) or **Exa** (`$10/mo` free) adapter slots if monthly Brave/SerpApi volume isn't enough after Serper expires.
- Automated backend tests (`node --test` / Vitest).

---

## 11. Important Constraints and Things to Avoid

1. **Do NOT change existing MongoDB fields, schema constraints, or unique keys (`{ workspaceId: 1, phone: 1 }`)** without explicit approval and migration handling.
2. **Do NOT silently auto-save unconfirmed Outreach template text changes** — keep the explicit **Edit → Save Changes** workflow across both Outreach and Templates.
3. **Do NOT commit secrets** (`.env`, Atlas passwords, `JWT_SECRET`, `BRAVE_API_KEY`, `SERPER_API_KEY`, `SERPAPI_KEY`, `RESEND_API_KEY`). Keep `.gitignore` covering `.env`.
4. **Do NOT attempt to solve, bypass, or automate around CAPTCHAs / anti-bot gates** on Google Maps, Google Search, Instagram, or Brave Search.
5. **Respect Heroku's 30-second HTTP timeout (`H12`):** Batch long operations (e.g., max 10 leads per enrichment request) instead of looping hundreds of external HTTP requests inside one API call.
6. **Guard against SSRF** in any website-crawling service: allow only `http:`/`https:` and block private/loopback IP ranges before fetching user/scraped `website` URLs.
7. **Always run `node -c` and `npm run build --prefix whatsappsend/client`** after edits to verify syntax and bundle integrity before reporting completion or pushing.
8. **Avoid unnecessary refactoring or new npm packages** when built-in APIs (`fetch`, Mongoose atomic operators) suffice.

---

## 12. Change History

| Date | Commit / Ref | Summary & Why | Key Files / Scope | Compatibility / Migration Notes |
|---|---|---|---|---|
| 2026-11-04 | `fd56ad3` | Fixed WhatsApp Web opening issue when clicking send on mobile phones | Legacy web app (`index.html` / early extension) | Superseded by React `utils/whatsapp.js` |
| 2026-12-03 | `90295af` | Added rich Google Maps CSV columns, category/website filters, and template placeholders | Legacy UI + `../maps-csv/` | CSV column schema carried forward into React importer |
| 2026-12-05 | `f68ee80`, `e6d41e3` | Rebranded to Bigri Batta, separated IG/FB columns, max-reviews filter, responsive mobile UI & logo | Legacy UI + `logo.png` | Rebranding kept in SaaS app |
| 2026-12-07 | `41e2808` | Built full Express MVC + MongoDB backend and React + Vite + Tailwind multi-tenant SaaS frontend | `server/`, `client/` | Replaced standalone single-file workflow; local & Atlas ready |
| 2026-12-07 | `c2bdb1b` | Added Dashboard KPI panel, shadow-based dark glass UI, campaign import selector, and IG/FB outreach logging | `client/src/pages/DashboardPage.jsx`, `client/src/index.css` | UI design baseline |
| 2026-12-07 | `8a66fb4` | Added `VITE_API_URL` (`buildApiUrl`), `client/vercel.json` SPA rewrites, and `client/.env.example` for Vercel + Heroku split deployment | `client/src/services/api.js`, `client/src/context/AuthContext.jsx`, `client/vercel.json` | Requires `VITE_API_URL` on Vercel & `CLIENT_ORIGIN` on Heroku |
| 2026-12-08 | `13edc7f` | Added inline Edit/Save UI on saved template cards and extracted shared `TemplateTokenPills` | `client/src/pages/TemplatesPage.jsx`, `client/src/components/TemplateTokenPills.jsx`, `client/src/App.jsx` | Frontend-only |
| 2026-12-08 | `dcb3f85` | Added DB-level `Template.isDefault`, `PATCH /api/templates/:id/default`, Outreach template dropdown, shared `TemplateEditorForm`, and locked Edit→Save UX across both pages | `server/models/Template.model.js`, `server/services/template.service.js`, `server/controllers/template.controller.js`, `server/routes/template.routes.js`, `client/src/components/TemplateCard.jsx`, `TemplateEditorForm.jsx`, `TemplatesPage.jsx`, `App.jsx` | Existing templates default to `isDefault: false`; Heroku backend redeploy required |
| 2026-12-08 | `78db66d` | Added quick **Copy** button to Outreach `TemplateCard` and shared `copyToClipboard` helper | `client/src/components/TemplateCard.jsx`, `client/src/App.jsx` | Frontend-only |
| 2026-12-08 | `36d9697` | Moved `agent_memory.md` into `agents/` and committed `agents/db_architecture.md`, `agents/implementation_plan.md`, and `agents/agent_memory.md` | `whatsappsend/agents/` | Docs only |
| 2026-12-08 | `9255994` | Implemented Super Admin v1 two-panel SaaS shell (`Super Admin Panel` ↔ `Workspace Panel`), `.admin-theme` cobalt/cyan/orchid palette, `User.platformRole`/`isActive`, `Workspace.status`, `GlobalSettings`, `/api/admin/*`, 4 Super Admin pages, `.env` path resolution in `server.js`, and `x-workspace-id` race fix; trimmed `CLIENT_ORIGIN` | `server/models/`, `server/middleware/`, `server/services/`, `server/controllers/`, `server/routes/admin.routes.js`, `server/app.js`, `server/server.js`, `client/src/index.css`, `client/src/context/`, `client/src/components/`, `client/src/pages/admin/`, `client/src/App.jsx` | Existing users default to `platformRole: "user"`, `isActive: true`; existing workspaces default to `status: "active"`; requires `SUPER_ADMIN_EMAILS` env var |
| 2026-12-12 | *Docs updated* | Updated `implementation_plan.md`, `db_architecture.md`, and `agent_memory.md` to manage all enrichment/alert API keys & caps exclusively in DB via a new **Super Admin → Credentials** tab instead of `.env` | `whatsappsend/agents/implementation_plan.md`, `db_architecture.md`, `agent_memory.md` | Docs only; no code modified |
| 2026-12-12 | *Pending commit* | Implemented **Super Admin → Credentials** (`ProviderCredentials`, AES-256-GCM via `CONFIG_ENCRYPTION_KEY`, `AdminCredentialsPage`, `/api/admin/credentials`), **Auto-Find IG / FB** (`ApiQuotaUsage`, SSRF-safe website crawl + Brave/Serper/SerpApi waterfall, Resend limit alerts, `SocialEnrichBar`, per-lead & Select All checkboxes for **Auto-Find Selected**, `MissingSocialAction`, IG Profile/DM toggle, inline handle save), and `favicon.png` | `server/models/`, `server/utils/cryptoConfig.js`, `server/utils/socialUrls.js`, `server/services/`, `server/controllers/`, `server/routes/`, `client/public/favicon.png`, `client/index.html`, `client/src/pages/admin/AdminCredentialsPage.jsx`, `client/src/components/`, `client/src/utils/whatsapp.js`, `client/src/App.jsx` | Existing leads default to `socialsCheckedAt: null`; requires `CONFIG_ENCRYPTION_KEY` in `.env` / Heroku Config Vars |
| 2026-12-12 | `../maps-csv/` | Added **∞ Extract All** button, batched `saveLeads` (every 10 leads), `textContent` end-check, faster panel polling, and per-run incremental counting + scroll resume (`sessionAdded`, `lastScrollTop`) | `../maps-csv/popup.html`, `../maps-csv/popup.js`, `../maps-csv/content.js` | Extension-only (`maps-csv` is outside `whatsappsend` git repo); reload unpacked extension in `chrome://extensions` |
| 2026-12-16 | `754d84c` | Built dedicated Bigri Batta MV3 Chrome Extension inside `extension/` (10-column CSV schema, smart panel polling, auto-scroll batch/all/range modes, `Visited link` cleanup, Indian mobile & phone dedup, search-query filename auto-area, floating in-page widget) and removed legacy root `index.html`, `scraper.js`, `logo.png` | `extension/`, removed root `index.html`, `scraper.js`, `logo.png`, `agents/agent_memory.md` | Load `whatsappsend/extension/` unpacked in `chrome://extensions`; zero backend/client changes required |
| 2026-12-16 | *Pending commit* | Added full-stack **No-Phone / Social-Only Leads** support + live Google Maps click/timeout reliability fixes (`15s` Phase 1 wait, `260ms` scroll settle, strict card matching, `includeNoPhone`, partial unique MongoDB indexes with auto-migration `ensureLeadIndexes()`, `dedupKey`, `has_phone`/`no_phone` filters, WhatsApp link guards, and popup `View Skipped` diagnostics) | `extension/`, `server/models/Lead.model.js`, `server/utils/normalize.js`, `server/services/lead.service.js`, `client/src/`, `agents/db_architecture.md`, `agents/agent_memory.md` | Automatically migrates legacy `workspaceId_1_phone_1` index via `ensureLeadIndexes()` on import; reload extension & redeploy server/client |

---

## 13. Persistent Memory Maintenance Rules

`agent_memory.md` is an **actively maintained living document**, not a one-time summary. After every meaningful task (new feature, schema change, bug fix, config/deployment change, architectural decision, or completed roadmap item), the acting agent **must**:

1. Update the affected sections (`Features and Functionality`, `Database and Data Structure`, `Current Progress`, `Important Decisions`, etc.).
2. Move completed items from **Pending Tasks** to **Current Progress** and update status tags (`[PLANNED]` → `[IMPLEMENTED]`).
3. Update existing decisions in place if requirements change rather than leaving contradictory statements.
4. Append a concise row to **Section 12 (Change History)** with date, commit/ref, rationale, affected files, and compatibility notes.
5. Verify accuracy against the live codebase (`git status`, source files, build/test output) and mark anything not directly checked as `[UNVERIFIED]`.
6. **Skip updates** for trivial formatting tweaks or inconsequential wording edits.
