# Bigri Batta — MongoDB Database Architecture

This document describes the live MongoDB / Mongoose data model in `server/models/` along with the planned additions for social handle enrichment and API quota tracking.

---

## 1. Multi-Tenancy & Isolation Design

- Every tenant-owned collection (`Campaign`, `Lead`, `Template`, `OutreachLog`) carries a required, indexed `workspaceId` (`ObjectId` → `Workspace`).
- Queries and mutations are scoped by `req.workspace._id` via `requireWorkspace` middleware (`server/middleware/workspace.middleware.js`).
- A single `User` can belong to or own multiple `Workspace` documents; switching workspaces updates `User.defaultWorkspaceId`.
- The planned `ApiQuotaUsage` collection is **deployment-global** (not workspace-scoped) because external search API keys (`BRAVE_API_KEY`, `SERPER_API_KEY`, `SERPAPI_KEY`) and their rate/billing limits apply across the whole server deployment.

---

## 2. Entity-Relationship Overview

```mermaid
erDiagram
  USER ||--o{ WORKSPACE : "owns / joins (members.userId)"
  USER ||--o| WORKSPACE : "defaultWorkspaceId"
  WORKSPACE ||--o{ CAMPAIGN : "has"
  WORKSPACE ||--o{ LEAD : "isolates"
  WORKSPACE ||--o{ TEMPLATE : "owns"
  WORKSPACE ||--o{ OUTREACHLOG : "logs"
  CAMPAIGN ||--o{ LEAD : "groups (campaignId)"
  CAMPAIGN ||--o{ OUTREACHLOG : "optional ref"
  LEAD ||--o{ OUTREACHLOG : "tracks (leadId)"
  TEMPLATE ||--o{ OUTREACHLOG : "optional ref (templateId)"
  USER ||--o{ OUTREACHLOG : "sent by (userId)"
```

---

## 3. Live Collections (`server/models/`)

### 3.1 `User` (`server/models/User.model.js`)
| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `name` | `String` | required, trim, max `100` | Display name |
| `email` | `String` | required, unique, lowercase, trim | Indexed |
| `passwordHash` | `String` | required, `select: false` | Excluded from queries unless explicitly selected |
| `platformRole` | `String` | enum `["user", "super_admin"]`, default `"user"`, indexed | Platform-level role (`SUPER_ADMIN_EMAILS` bootstrap supported) |
| `isActive` | `Boolean` | default `true` | Account status; deactivated users cannot log in or call APIs |
| `defaultWorkspaceId` | `ObjectId` | ref `Workspace`, default `null` | Last active workspace |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit timestamps |

**Indexes:** `{ email: 1 }` (`unique: true`).

---

### 3.2 `Workspace` (`server/models/Workspace.model.js`)
| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Tenant boundary key |
| `name` | `String` | required, trim, max `80` | Workspace title |
| `slug` | `String` | required, unique, trim, lowercase | URL-safe identifier |
| `ownerId` | `ObjectId` | ref `User`, required, indexed | Creator/owner |
| `status` | `String` | enum `["active", "suspended"]`, default `"active"`, indexed | Suspended workspaces are blocked for regular members |
| `members` | `[Subdoc]` | default `[]`, `_id: false` | `{ userId (ref User), role ("owner" \| "admin" \| "member"), joinedAt }` |
| `settings.dailyWhatsAppLimit` | `Number` | default `15`, min `1`, max `500` | Daily WhatsApp anti-ban threshold |
| `settings.cooldownSec` | `Number` | default `35`, min `5`, max `300` | Cooldown timer between WhatsApp sends |
| `settings.defaultMaxReviews` | `Number` | default `200`, min `0` | Default review-count filter |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ slug: 1 }` (`unique: true`)
- `{ ownerId: 1 }`
- `{ "members.userId": 1 }`

---

### 3.3 `Campaign` (`server/models/Campaign.model.js`)
| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | |
| `workspaceId` | `ObjectId` | ref `Workspace`, required, indexed | Tenant isolation |
| `name` | `String` | required, trim, max `120` | e.g. `"Siliguri - Cafes"` |
| `area` | `String` | default `"General"`, trim, indexed | City / locality |
| `niche` | `String` | default `""`, trim | Business niche |
| `description` | `String` | default `""`, trim | Optional description |
| `status` | `String` | enum `["active", "paused", "completed"]`, default `"active"` | Campaign lifecycle |
| `createdBy` | `ObjectId` | ref `User`, required | Author |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ workspaceId: 1, name: 1 }` (`unique: true` — prevents duplicate campaign names inside a workspace)
- `{ area: 1 }`

---

### 3.4 `Lead` (`server/models/Lead.model.js`)
| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | |
| `workspaceId` | `ObjectId` | ref `Workspace`, required, indexed | Tenant isolation |
| `campaignId` | `ObjectId` | ref `Campaign`, default `null`, indexed | Optional campaign bucket |
| `phone` | `String` | default `null`, trim | Normalized deduplication phone (optional for social-only leads) |
| `dedupKey` | `String` | default `null`, trim | Canonical Maps URL / name+area+address key for no-phone deduplication |
| `displayPhone` | `String` | default `""`, trim | Formatted phone for UI |
| `waPhone` | `String` | default `""`, trim | E.164/WhatsApp target digits |
| `businessName` | `String` | required, trim | Business name from Maps/CSV |
| `category` | `String` | default `""`, trim, indexed | Maps category |
| `area` | `String` | default `"General"`, trim, indexed | Locality / city |
| `socials.website` | `String` | default `""`, trim | Normalized website URL |
| `socials.instagram` | `String` | default `""`, trim | Instagram profile URL |
| `socials.facebook` | `String` | default `""`, trim | Facebook page URL |
| `metrics.rating` | `String` | default `""`, trim | Star rating text |
| `metrics.reviews` | `String` | default `""`, trim | Formatted review count |
| `metrics.reviewCount` | `Number` | default `null` | Numeric review count for filtering |
| `address` | `String` | default `""`, trim | Full street address |
| `mapsUrl` | `String` | default `""`, trim | Google Maps place URL |
| `status` | `String` | enum `["pending", "sent", "replied", "demo", "won", "ignored"]`, default `"pending"`, indexed | CRM stage |
| `notes` | `String` | default `""` | User CRM notes |
| `sentCount` | `Number` | default `0` | Total outreach count |
| `lastChannel` | `String` | default `""` | Most recent channel |
| `lastContactedAt` | `Date` | default `null` | Last outreach timestamp |
| `nextFollowupAt` | `Date` | default `null` | Scheduled follow-up date |
| `createdBy` | `ObjectId` | ref `User`, default `null` | Importer user |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ workspaceId: 1, phone: 1 }` (`unique: true`, `partialFilterExpression: { phone: { $type: "string" } }` — guarantees zero duplicate phone records per workspace while allowing multiple no-phone leads; auto-migrated via `ensureLeadIndexes()`)
- `{ workspaceId: 1, dedupKey: 1 }` (`unique: true`, `partialFilterExpression: { dedupKey: { $type: "string" } }` — deduplicates no-phone leads across CSV re-imports)
- `{ workspaceId: 1, status: 1, createdAt: -1 }`
- `{ campaignId: 1 }`, `{ category: 1 }`, `{ area: 1 }`

---

### 3.5 `Template` (`server/models/Template.model.js`)
| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | |
| `workspaceId` | `ObjectId` | ref `Workspace`, required, indexed | Tenant isolation |
| `title` | `String` | required, trim, max `100` | Template name |
| `body` | `String` | required | Supports `{name}`, `{category}`, `{area}`, `{rating}`, `{reviews}`, `{website}`, `{instagram}`, `{facebook}`, `{address}` |
| `stageTag` | `String` | default `"General"`, trim | e.g. `"Opener"`, `"Follow-up"` |
| `isDefault` | `Boolean` | default `false` | Active DB-synced template per workspace (cleared atomically on siblings when set) |
| `createdBy` | `ObjectId` | ref `User`, default `null` | Author |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ workspaceId: 1 }`
- `{ workspaceId: 1, isDefault: 1 }`

---

### 3.6 `OutreachLog` (`server/models/OutreachLog.model.js`)
| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | |
| `workspaceId` | `ObjectId` | ref `Workspace`, required, indexed | Tenant isolation |
| `leadId` | `ObjectId` | ref `Lead`, required, indexed | Contacted lead |
| `campaignId` | `ObjectId` | ref `Campaign`, default `null` | Campaign snapshot |
| `userId` | `ObjectId` | ref `User`, required | Sender |
| `channel` | `String` | enum `["whatsapp", "instagram", "facebook", "email"]`, default `"whatsapp"` | Outreach channel |
| `templateId` | `ObjectId` | ref `Template`, default `null` | Optional template ref |
| `note` | `String` | default `""`, trim | Optional outreach note |
| `sentAt` | `Date` | default `Date.now` | Used for daily WhatsApp quota calculation & analytics |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ workspaceId: 1, sentAt: -1 }`
- `{ workspaceId: 1, channel: 1, sentAt: -1 }`
- `{ leadId: 1 }`

---

### 3.7 `GlobalSettings` (`server/models/GlobalSettings.model.js`)
Singleton platform-wide configuration document (`key: "global"`), managed via Super Admin Panel (`/api/admin/settings`) and read publicly via `GET /api/auth/public-config`:

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | |
| `key` | `String` | required, unique, default `"global"` | Singleton key |
| `allowPublicSignup` | `Boolean` | default `true` | Controls `/api/auth/register` for non-super-admin users |
| `maintenanceMode` | `Boolean` | default `false` | Blocks non-super-admin logins & API calls with `503` when `true` |
| `updatedBy` | `ObjectId` | ref `User`, default `null` | Last Super Admin who modified settings |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:** `{ key: 1 }` (`unique: true`).

---

## 4. Implemented Enrichment & Credentials Collections (`server/models/`)

See [implementation_plan.md](./implementation_plan.md) for the full architecture & rollout details.

### 4.1 Additions to `Lead` (`server/models/Lead.model.js`)
| Field | Type | Default | Purpose |
|---|---|---|---|
| `socialsCheckedAt` | `Date` | `null` | Prevents spending Search API credits twice on the same lead (indexed `{ workspaceId: 1, socialsCheckedAt: 1 }`) |
| `socialsSources.instagram` | `String` | `""` | Tracks discovery source (`"csv" \| "website" \| "brave" \| "serper" \| "serpapi" \| "manual"`) |
| `socialsSources.facebook` | `String` | `""` | Tracks discovery source (`"csv" \| "website" \| "brave" \| "serper" \| "serpapi" \| "manual"`) |

### 4.2 `ApiQuotaUsage` (`server/models/ApiQuotaUsage.model.js`)
Dedicated deployment-wide counter for external search providers (`brave`, `serper`, `serpapi`):

| Field | Type | Constraints / Default | Purpose |
|---|---|---|---|
| `provider` | `String` | enum `["brave", "serper", "serpapi"]`, required | Search API provider |
| `periodKey` | `String` | required | `"YYYY-MM"` for monthly providers (`brave`, `serpapi`); `"lifetime"` for one-time `serper` |
| `usedCount` | `Number` | default `0`, min `0` | Requests consumed in this period (atomic `$inc`) |
| `limit` | `Number` | required, min `0` | Configured safety cap (e.g. `900`, `2400`, `230`) |
| `dailyDate` | `String` | default `""` | `"YYYY-MM-DD"` UTC date key for daily pacing |
| `dailyUsedCount` | `Number` | default `0`, min `0` | Requests consumed on `dailyDate` |
| `disabled` | `Boolean` | default `false` | Auto-set `true` if `serper` hits its cap or returns out-of-credits |
| `warningEmailSentAt` | `Date` | default `null` | Ensures 80% warning alert is sent at most once per period |
| `exhaustedEmailSentAt` | `Date` | default `null` | Ensures Serper exhaustion email fires once under concurrency |
| `lastUsedAt` | `Date` | default `null` | Timestamp of last API call |
| `lastError` | `String` | default `""` | Last provider error message for diagnostics |

**Index:** `{ provider: 1, periodKey: 1 }` (`unique: true`).

### 4.3 `ProviderCredentials` (`server/models/ProviderCredentials.model.js`)
Singleton deployment-wide store (`key: "credentials"`) managed exclusively through **Super Admin → Credentials** (`/api/admin/credentials`), replacing `.env` third-party provider keys:

| Field | Type | Constraints / Default | Purpose |
|---|---|---|---|
| `key` | `String` | required, unique, default `"credentials"` | Singleton key |
| `providers.brave` | `Object` | `{ enabled, encryptedApiKey, keyMask, periodLimit (900) }` | Brave Search API key (AES-256-GCM encrypted) & cap |
| `providers.serper` | `Object` | `{ enabled, encryptedApiKey, keyMask, periodLimit (2400) }` | Serper API key (encrypted) & lifetime cap |
| `providers.serpapi` | `Object` | `{ enabled, encryptedApiKey, keyMask, periodLimit (230) }` | SerpApi key (encrypted) & monthly cap |
| `providers.resend` | `Object` | `{ enabled, encryptedApiKey, keyMask, periodLimit (0) }` | Resend email alert API key (encrypted) |
| `providerOrder` | `[String]` | default `["brave", "serper", "serpapi"]` | Waterfall priority order |
| `dailyEnrichLimit` | `Number` | default `50`, min `0` | Global daily search API pacing cap |
| `alerts` | `Object` | `{ alertEmail, fromEmail }` | Recipient & sender for limit alert emails |
| `updatedBy` | `ObjectId` | ref `User`, default `null` | Last Super Admin who modified credentials |

**Index:** `{ key: 1 }` (`unique: true`).
