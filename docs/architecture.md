# TutorSites — Architecture (phase 0 proposal)

Status: phase 0 proposal, **approved at the start of phase 1**. The schema as built lives in `prisma/schema.prisma`, which is the source of truth; §3 below is the phase-0 proposal. Phase 1 changed it as follows:

- `User.role` is a string written by the Better Auth admin plugin: `"user"`, or `"admin"` (= SUPER_ADMIN). It is not an enum.
- `SiteSettings.defaultLocale` was added: the locale served at `/`. Other enabled locales use `/si` or `/ta` (decision D11).
- `Site.isDemo` was added to mark fictional seed sites.
- `TeacherProfile.heroBadge` (Localized) and `TeacherProfile.stats` (`[{ value, suffix?, label }]`) were added, both from the Claude Design boards.
- `methodPoints` is `[{ title, body }]`.
- Localized values are `{ en?, si?, ta? }` with at least one set. Forms require the site's default locale.
- Local Postgres runs on port **5434**.
- The marketing site and dashboard are English only (D10).

Phase 2 added `SiteSettings.copyOverrides` and changed `tokenOverrides` to `{ colorway?, primary?, accent? }`; the theme system as built is in §6.

## 1. Hosts and routing

| Host | Serves | Internal route |
|---|---|---|
| `PLATFORM_DOMAIN` | Marketing page, signup | `app/platform/...` |
| `app.PLATFORM_DOMAIN` | Teacher dashboard and super-admin | `app/dashboard/...` |
| `{slug}.PLATFORM_DOMAIN` | Teacher site (301 → custom domain once it is verified) | `app/sites/{slug}/{locale}/...` |
| verified custom domain | Teacher site (canonical) | `app/sites/{slug}/{locale}/...` |
| `*.vercel.app`, plain `localhost` | Path fallback `/s/{slug}/...` for previews and dev (in production it 308s to the real address) | `app/sites/~{slug}/{locale}/...` |

Dev hosts (browsers resolve `*.localhost` to 127.0.0.1): `localhost:3000`, `app.localhost:3000`, `{slug}.localhost:3000`.

**`proxy.ts`** (as built in phase 4; one file doing I/O, decisions in the pure `lib/tenancy/route.ts`):
1. Normalise the host (lowercase, strip the port) and classify it as platform / app / site.
2. For site hosts, resolve the host to `{ slug, status, published, customDomain, domainStatus }` with `lib/tenancy/resolve.ts`: an in-process LRU (30 s for hits, 10 s for misses) over `lib/db/platform.ts`. Custom domains also match their www/apex twin. Proxy can't use `'use cache'` (see the Next docs, `getting-started/proxy.md`). If the lookup fails, subdomains are still rewritten (pages are cached) and custom domains get the 503 page.
3. Redirect with 301 (308 for non-GET) when the request host isn't the canonical host: subdomain → VERIFIED custom domain, www/apex twin → the registered domain. PENDING/FAILED domains are not served.
4. Locale (as built in phase 3): the proxy doesn't know a site's languages, so it only maps the URL. A leading `/en`, `/si` or `/ta` becomes the `[locale]` param; any other path gets the internal value `default` (`lib/tenancy/host.ts` `sitePath`). The page resolves it (`resolveLocaleParam`): `default` → the site's `defaultLocale`; an explicit prefix equal to the default → 308 to the unprefixed URL; a locale the site hasn't enabled → 404.
5. Rewrite to `/sites/{slug}/{locale}{path}`. `robots.txt`, `sitemap.xml` and `llms.txt` → `/sites/{slug}/<file>` route handlers.
6. Unknown host, draft or never-published site → branded 404 (platform). Suspended site → neutral "site unavailable" page in en/si/ta (`lib/tenancy/unavailable.ts`), `X-Robots-Tag: noindex`, `Retry-After`, HTTP 503, sent by the proxy itself.
6b. Path fallback: `/s/{slug}/...` on preview hosts (`*.vercel.app`), in `next dev` or with `ENABLE_PATH_FALLBACK=1` rewrites to `/sites/~{slug}/...`; the `~` tells the pages to prefix every internal link with `/s/{slug}` (`parseSiteParam`, `ctx.href`). In production it 308s to the canonical address.
6c. Per-site 404: unknown paths (`[...rest]` catch-all), disabled locales and unknown slugs render `app/sites/[site]/[locale]/not-found.tsx` in the site's theme and language.
7. Never rewrite `/_next/*` or static files (matcher).

Public routes per site: `/`, `/posts/[slug]`, `/classes/[slug]`, `/resources/[slug]`, plus `/si/...` and `/ta/...`. Every sub-page links back to `/#classes`, `/#posts` and so on.

**Root layouts.** There are three, and moving between them does a full page load, which is fine across hosts:
- `app/platform/layout.tsx`
- `app/dashboard/layout.tsx`
- `app/sites/[site]/[locale]/layout.tsx`: renders `<html lang>` and the themed `<body>`. Layout and pages read `params` (`next/root-params` can't be used in the enquiry Server Action, so nothing relies on it). With Cache Components, `generateStaticParams` must return ≥ 1 entry: it lists up to 20 published slugs with `locale: "default"`, or a `__placeholder__` that renders `notFound()` when the database is unreachable at build time. Other sites and locales render on first request and are then cached. Detail pages do the same with their slugs and export `instant = false`: the whole page is URL-specific, so a navigation waits for the server instead of showing a generic shell.

*(proposed)* The segment is `[site]` (the slug) rather than `[host]`, so a site reached by subdomain and by custom domain shares one cache entry and one tag.

## 1b. Custom domains (as built in phase 4)

- Pro plan only (`PLANS.customDomain`), site owners and super-admins only. Dashboard: `/sites/{siteId}/domain` → connect, DNS instructions, "Check now", remove.
- `DomainProvider` (`lib/domains/types.ts`), chosen by `DOMAIN_DRIVER`:
  - **vercel** (production): `POST /v10/projects/{id}/domains` for the domain and its www/apex twin (the twin redirects with 308), `GET /v9/.../domains/{domain}` for ownership challenges, `POST .../verify`, `GET /v6/domains/{domain}/config` for `misconfigured` and the recommended A/CNAME. The teacher sees exactly those records. Vercel issues TLS.
  - **dns** (dev, VPS): TXT `_tutorsites-challenge.{domain}` = `tutorsites-verify={HMAC(siteId, domain)}`, plus an A (apex) or CNAME (subdomain) when `DOMAIN_TARGET_IPV4` / `DOMAIN_TARGET_CNAME` are set.
- Status: `VERIFIED` once ownership is proven and DNS points at us (when checkable), else `PENDING`. Stored on `Site.{customDomain, domainStatus, domainCheckedAt, domainVerifiedAt}`; no migration was needed. Each change writes an audit entry, calls `updateTag('site:{id}')` and drops the proxy cache entry on that instance.
- Validation (`lib/validation/domain.ts`): punycode, no platform subdomains, no preview hosts, no reserved TLDs (`.test`, `.localhost`, `.example`…); a domain or its twin can belong to one site only.

## 2. Folder structure

```
proxy.ts
prisma.config.ts                  Prisma 7 config (datasource URLs, seed command)
docker-compose.yml                local Postgres 17
app/
  globals.css                     Tailwind + @theme inline mapping to --tp-* vars
  platform/                       marketing, signup, /dev/themes (dev or SUPER_ADMIN only)
  dashboard/
    (auth)/                       sign-in, sign-up, LMS handoff landing
    onboarding/
    sites/[siteId]/               sections, classes, results, posts, leads, theme, seo, domain, preview
    admin/                        super-admin: list, search, suspend, impersonate, plans
  sites/[site]/
    robots.txt/route.ts  sitemap.xml/route.ts  llms.txt/route.ts
    [locale]/
      layout.tsx  page.tsx  not-found.tsx  og/route.ts (share image)
      posts/[slug]/ (+ og/route.ts)  classes/[slug]/  resources/[slug]/
  api/
    auth/[...all]/route.ts        Better Auth
    provision/route.ts            HMAC, called by the LMS
    lms/webhook/route.ts          HMAC, class and seat sync
    draft/route.ts                enable draft mode for preview (signed)
    leads/route.ts                enquiry form (honeypot, rate limit, Turnstile in phase 8)
    cron/publish-due/route.ts     scheduled posts
lib/
  env.ts                          zod-validated env (server/client split)
  db/client.ts                    raw PrismaClient (import only inside lib/db)
  db/tenant.ts                    forSite(siteId) extension
  tenancy/host.ts                 host parsing/classification (pure, unit-tested)
  tenancy/resolve.ts              host → site lookup + LRU
  auth/server.ts client.ts permissions.ts
  i18n/locales.ts localized.ts dict/{en,si,ta}.ts
  theme/tokens.ts presets/{scholar,chalkboard,bright-minds,exam-pro}.ts css.ts contrast.ts fonts.ts
  content/queries.ts snapshot.ts publish.ts
  seo/metadata.ts jsonld.ts
  storage/provider.ts local.ts r2.ts
  lms/adapter.ts mock.ts http.ts
  payments/provider.ts            stub
  plans.ts                        the single plans config
  validation/*.ts                 zod schemas shared by forms and actions
  rich-text/render.ts sanitize.ts
  rate-limit.ts  audit.ts
components/
  site/sections/*                 Hero, Classes, Results, … (server components)
  site/ui/*                       themed primitives (Button, Badge, Card, Chip…)
  site/client/*                   the few client islands (filters, carousel, lang menu, form)
  dashboard/ui/*                  shadcn
prisma/schema.prisma  prisma/migrations/  prisma/seed.ts
tests/unit/*  tests/e2e/*
docs/architecture.md  README.md  DEPLOY.md (phase 8)
```

## 3. Prisma schema

Prisma 7 (`prisma-client` generator, output `lib/generated/prisma`, `@prisma/adapter-pg`). On Supabase, the runtime uses the **transaction pooler** URL and migrations use the **direct** URL; both are configured in `prisma.config.ts`.

Localised visitor text is a `Json` column shaped `{ en: string; si?: string; ta?: string }` (type `Localized`), parsed with Zod on read in `lib/i18n/localized.ts`. Every tenant row carries `siteId`, an index on it and `onDelete: Cascade` from `Site`.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../lib/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

// ---------- enums ----------
enum Locale       { en si ta }
enum PlatformRole { USER SUPER_ADMIN }
enum MemberRole   { OWNER EDITOR }
enum SitePlan     { BASIC PRO }
enum SiteStatus   { DRAFT ACTIVE SUSPENDED }
enum DomainStatus { NONE PENDING VERIFIED FAILED }
enum ThemePreset  { SCHOLAR CHALKBOARD BRIGHT_MINDS EXAM_PRO }
enum SectionKey   { HERO RESULTS_COUNTERS ABOUT CLASSES RESULTS TESTIMONIALS RESOURCES POSTS VIDEOS GALLERY LOCATIONS FAQ CONTACT }
enum Syllabus     { LOCAL CAMBRIDGE EDEXCEL OTHER }
enum Medium       { SI EN TA }
enum ClassType    { THEORY REVISION PAPER INDIVIDUAL }
enum ClassMode    { PHYSICAL ONLINE HYBRID }
enum ClassStatus  { DRAFT OPEN FULL CLOSED }
enum RankType     { ISLAND DISTRICT }
enum ResourceType { PDF IMAGE DOC LINK OTHER }
enum PostKind     { NEWS ARTICLE ANNOUNCEMENT }
enum PostStatus   { DRAFT SCHEDULED PUBLISHED }
enum LeadKind     { ENQUIRY EMAIL_CAPTURE RESOURCE_DOWNLOAD }
enum LeadStatus   { NEW READ ARCHIVED }

// ---------- auth (Better Auth core + admin plugin fields; final shape from its CLI) ----------
model User {
  id            String       @id
  name          String
  email         String       @unique
  emailVerified Boolean      @default(false)
  image         String?
  phone         String?
  role          PlatformRole @default(USER)   // SUPER_ADMIN = Tecla Laboratories staff
  banned        Boolean      @default(false)
  banReason     String?
  banExpires    DateTime?
  externalId    String?      @unique          // LMS user id
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
  sessions      Session[]
  accounts      Account[]
  memberships   Membership[]
}

model Session {
  id             String   @id
  token          String   @unique
  userId         String
  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt      DateTime
  ipAddress      String?
  userAgent      String?
  impersonatedBy String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  @@index([userId])
}

model Account {
  id                    String    @id
  userId                String
  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  accountId             String
  providerId            String
  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  password              String?
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
  @@index([userId])
}

model Verification {
  id         String   @id
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  @@index([identifier])
}

// ---------- tenancy ----------
model Site {
  id                  String       @id @default(cuid())
  slug                String       @unique   // [a-z0-9-]{3,40}; reserved: app, www, api, admin, mail, static…
  customDomain        String?      @unique
  domainStatus        DomainStatus @default(NONE)
  domainVerifiedAt    DateTime?
  domainCheckedAt     DateTime?
  plan                SitePlan     @default(BASIC)
  status              SiteStatus   @default(DRAFT)
  externalId          String?      @unique   // LMS teacher id: provisioning idempotency
  publishedSnapshotId String?      @unique
  publishedSnapshot   SiteSnapshot? @relation("PublishedSnapshot", fields: [publishedSnapshotId], references: [id])
  createdAt           DateTime     @default(now())
  updatedAt           DateTime     @updatedAt

  memberships  Membership[]
  settings     SiteSettings?
  profile      TeacherProfile?
  assets       Asset[]
  classes      Class[]
  venues       Venue[]
  results      Result[]
  testimonials Testimonial[]
  resources    Resource[]
  posts        Post[]
  videos       Video[]
  gallery      GalleryImage[]
  faqs         Faq[]
  leads        Lead[]
  snapshots    SiteSnapshot[] @relation("SiteSnapshots")
  auditLogs    AuditLog[]
  pageViews    PageViewDaily[]                    // phase 7
}

model Membership {
  id        String     @id @default(cuid())
  siteId    String
  site      Site       @relation(fields: [siteId], references: [id], onDelete: Cascade)
  userId    String
  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  role      MemberRole
  createdAt DateTime   @default(now())
  @@unique([siteId, userId])
  @@index([userId])
}

model SiteSettings {
  siteId            String       @id
  site              Site         @relation(fields: [siteId], references: [id], onDelete: Cascade)
  themePreset       ThemePreset  @default(SCHOLAR)
  tokenOverrides    Json         @default("{}")   // { accent?: "#rrggbb" }: validated and contrast-checked
  fontPair          String?                        // key into the preset's allowed font pairs
  sectionOrder      SectionKey[]
  enabledSections   SectionKey[]
  enabledLocales    Locale[]     @default([en])
  whatsapp          String?                        // E.164, e.g. +9477…
  phone             String?
  email             String?
  socialLinks       Json         @default("[]")   // [{ network: "facebook"|"youtube"|"tiktok"|…, url }]
  seoTitle          Json?                          // Localized override of the title template
  seoDescription    Json?
  ogImageAssetId    String?
  googleReviewUrl   String?
  googleBusinessUrl String?
  town              Json                           // Localized
  district          String?
  subjects          Json         @default("[]")   // Localized[]
  levels            String[]                       // "AL", "OL", "GRADE_5", …
  updatedAt         DateTime     @updatedAt
}

model TeacherProfile {
  siteId          String   @id
  site            Site     @relation(fields: [siteId], references: [id], onDelete: Cascade)
  name            Json                      // Localized
  headline        Json
  bio             Json
  qualifications  Json     @default("[]")   // Localized[]
  methodPoints    Json     @default("[]")   // Localized[]
  introVideoId    String?                   // YouTube id
  portraitAssetId String?
  updatedAt       DateTime @updatedAt
}

// (proposed addition) stored dimensions give next/image width/height: no CLS, and a correct LCP preload
model Asset {
  id          String   @id @default(cuid())
  siteId      String
  site        Site     @relation(fields: [siteId], references: [id], onDelete: Cascade)
  key         String   @unique             // storage key: sites/{siteId}/…
  mime        String
  size        Int
  width       Int?
  height      Int?
  alt         Json?                        // Localized
  blurDataUrl String?
  createdAt   DateTime @default(now())
  @@index([siteId])
}

// ---------- content ----------
model Class {
  id           String      @id @default(cuid())
  siteId       String
  site         Site        @relation(fields: [siteId], references: [id], onDelete: Cascade)
  slug         String
  subject      Json                       // Localized
  gradeOrBatch Json                       // Localized, e.g. "2026 A/L"
  description  Json?
  syllabus     Syllabus
  medium       Medium
  type         ClassType
  mode         ClassMode
  venueId      String?
  venue        Venue?      @relation(fields: [venueId], references: [id], onDelete: SetNull)
  schedule     Json        @default("[]") // [{ day: 0-6, start: "16:00", end: "18:00" }], Asia/Colombo
  startDate    DateTime?                  // batch start → Event JSON-LD
  feeLkr       Int?
  seatsTotal   Int?
  seatsLeft    Int?                       // live from the LMS webhook
  lmsClassId   String?
  enrollUrl    String?                    // override; otherwise LmsAdapter.getEnrollUrl()
  status       ClassStatus @default(DRAFT)
  sortOrder    Int         @default(0)
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt
  @@unique([siteId, slug])
  @@unique([siteId, lmsClassId])
  @@index([siteId, status])
}

model Venue {
  id        String  @id @default(cuid())
  siteId    String
  site      Site    @relation(fields: [siteId], references: [id], onDelete: Cascade)
  name      Json
  address   Json
  town      String
  mapUrl    String?                       // Google Maps link (no embed)
  lat       Float?
  lng       Float?
  sortOrder Int     @default(0)
  classes   Class[]
  @@index([siteId])
}

model Result {
  id                String    @id @default(cuid())
  siteId            String
  site              Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  year              Int
  exam              Json                  // Localized, e.g. "G.C.E. A/L"
  studentName       String
  school            String?
  rankType          RankType?
  rank              Int?
  grade             String?               // e.g. "A", or "3A"
  zScore            Decimal?  @db.Decimal(6, 4)
  photoAssetId      String?               // rendered only when consentGiven
  consentGiven      Boolean   @default(false)
  consentRecordedAt DateTime?
  verified          Boolean   @default(false)
  sortOrder         Int       @default(0)
  @@index([siteId, year])
}

model Testimonial {
  id           String  @id @default(cuid())
  siteId       String
  site         Site    @relation(fields: [siteId], references: [id], onDelete: Cascade)
  name         String
  batch        String?
  result       String?
  quote        Json                       // Localized
  videoUrl     String?
  verified     Boolean @default(false)
  consentGiven Boolean @default(false)
  sortOrder    Int     @default(0)
  @@index([siteId])
}

model Resource {
  id            String       @id @default(cuid())
  siteId        String
  site          Site         @relation(fields: [siteId], references: [id], onDelete: Cascade)
  slug          String
  title         Json
  description   Json?
  assetId       String?
  url           String?                   // external link resources
  type          ResourceType
  size          Int?
  gated         Boolean      @default(false) // email capture before download (Pro)
  downloadCount Int          @default(0)
  sortOrder     Int          @default(0)
  @@unique([siteId, slug])
}

model Post {
  id           String     @id @default(cuid())
  siteId       String
  site         Site       @relation(fields: [siteId], references: [id], onDelete: Cascade)
  slug         String
  title        Json
  excerpt      Json?
  body         Json                       // { en: TiptapDoc, si?: TiptapDoc, ta?: TiptapDoc }
  coverAssetId String?
  kind         PostKind
  status       PostStatus @default(DRAFT)
  publishedAt  DateTime?                  // future date + SCHEDULED = scheduled post
  authorId     String?
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
  @@unique([siteId, slug])
  @@index([siteId, status, publishedAt])
}

model Video {
  id          String    @id @default(cuid())
  siteId      String
  site        Site      @relation(fields: [siteId], references: [id], onDelete: Cascade)
  youtubeId   String
  title       Json
  description Json?
  uploadDate  DateTime?                   // required for VideoObject
  sortOrder   Int       @default(0)
  @@index([siteId])
}

model GalleryImage {
  id        String @id @default(cuid())
  siteId    String
  site      Site   @relation(fields: [siteId], references: [id], onDelete: Cascade)
  assetId   String
  caption   Json?
  sortOrder Int    @default(0)
  @@index([siteId])
}

model Faq {
  id        String @id @default(cuid())
  siteId    String
  site      Site   @relation(fields: [siteId], references: [id], onDelete: Cascade)
  question  Json
  answer    Json
  sortOrder Int    @default(0)
  @@index([siteId])
}

model Lead {
  id         String     @id @default(cuid())
  siteId     String
  site       Site       @relation(fields: [siteId], references: [id], onDelete: Cascade)
  kind       LeadKind
  name       String?
  phone      String?
  email      String?
  message    String?
  classId    String?
  resourceId String?
  locale     Locale     @default(en)
  status     LeadStatus @default(NEW)
  createdAt  DateTime   @default(now())
  @@index([siteId, createdAt])
}

// ---------- publishing, audit, infra ----------
// (proposed) immutable published content; public pages read only this
model SiteSnapshot {
  id          String   @id @default(cuid())
  siteId      String
  site        Site     @relation("SiteSnapshots", fields: [siteId], references: [id], onDelete: Cascade)
  publishedOf Site?    @relation("PublishedSnapshot")
  version     Int
  data        Json                        // PublishedSite (zod schema in lib/content/snapshot.ts)
  createdById String?
  createdAt   DateTime @default(now())
  @@unique([siteId, version])
}

model AuditLog {
  id             String   @id @default(cuid())
  siteId         String?
  site           Site?    @relation(fields: [siteId], references: [id], onDelete: SetNull)
  actorId        String?
  impersonatorId String?
  action         String                   // "class.update", "site.publish", "site.suspend", …
  entity         String
  entityId       String?
  diff           Json?
  ip             String?
  createdAt      DateTime @default(now())
  @@index([siteId, createdAt])
}

model PageViewDaily {                      // phase 7 analytics: views per site, Sri Lanka day and path
  siteId String
  day    DateTime @db.Date
  path   String                             // as requested, locale prefix included
  views  Int      @default(0)
  @@id([siteId, day, path])
  @@index([siteId, day])
}

model WebhookEvent {                       // replay protection for /api/provision and /api/lms/webhook
  id         String   @id                  // event id / nonce from the signed payload
  source     String
  receivedAt DateTime @default(now())
}

model RateLimit {                          // fixed-window limiter in Postgres (no Redis dependency)
  key         String   @id                 // "lead:{siteId}:{ipHash}"
  windowStart DateTime
  count       Int
}
```

Notes:
- `SUPER_ADMIN` is a **platform** role on `User`. `OWNER`/`EDITOR` are per-site roles on `Membership`.
- `Asset` references (`portraitAssetId`, `photoAssetId`, …) are plain ids, checked in the data layer. This keeps deletes simple; foreign keys can be added if you prefer.
- An optimistic `version` on the editable models (for concurrent editors) can be added in phase 6 if needed.

## 4. Publish model *(approved; built in phase 3)*

- **Draft**: dashboard edits write live rows.
- **Publish**: `lib/content/publish.ts` reads every row the one-pager needs, validates it into a `SnapshotData` object (`lib/content/snapshot.ts`, `SNAPSHOT_VERSION = 1`; invalid rows are dropped, not published; gated resource links and photos without consent never enter it), writes `SiteSnapshot { version + 1 }`, points `Site.publishedSnapshotId` at it, writes an audit entry and calls `updateTag('site:' + id)`. That gives one cacheable read per page, a version history and one-click rollback.
- **Live overlays** that don't wait for Publish:
  - **Seats and class status** from the LMS webhook: a small cached read of `Class.{seatsLeft,status}`, tag `site:{id}:seats`.
  - **Posts**: read from `Post` rows where `status ∈ {PUBLISHED, SCHEDULED}` and `publishedAt ≤ now`, tag `site:{id}:posts`. A Vercel Schedule (`/api/cron/publish-due`, every 10 min) flips due posts and revalidates their sites (phase 7; until then the posts cache's 10-minute revalidate shows a scheduled post at most ~10 minutes late).
- **Preview** *(built in phase 6)*: the dashboard iframe opens `app.PLATFORM_DOMAIN/sites/{id}/preview?path=…`, which checks site access and 302s to `{slug}.PLATFORM_DOMAIN/api/preview?token=…` (HMAC entry token, 2 minutes, `lib/preview/token.ts`). That route enables Draft Mode and sets a `ts_preview` session cookie (8 hours); both cookies are `SameSite=None; Secure; Partitioned`, because the dashboard and the site are different sites to the browser and a Lax cookie isn't sent inside the iframe. With the cookie the proxy serves the site's draft whatever its status (`decideSiteRoute` `preview`), `private, no-store` and `noindex`; pages render from live rows in the same snapshot shape (`lib/content/preview.ts`). Preview always uses the subdomain, even when a custom domain exists.
- **Unpublished changes**: content edits are audited as `edit.*`; the dashboard shows "Unpublished changes" while an `edit.*` entry is newer than the published snapshot. Posts, lead statuses and admin actions are live and use other prefixes.

## 5. Caching strategy

| What | How | Invalidated by |
|---|---|---|
| Published site data (`getPublishedSite(slug)`) | `'use cache'` + `cacheLife('max')` + `cacheTag('site:'+id, 'site-slug:'+slug)`; the slug tag also covers slugs that don't exist yet | Publish → `updateTag('site:'+id)`; plan/domain/status change → same |
| Seats overlay | `'use cache'` + `cacheLife('hours')` + `cacheTag('site:'+id+':seats')` | LMS webhook → `revalidateTag(tag, 'max')` |
| Posts list and post pages | `'use cache'` + `cacheLife({ stale: 300, revalidate: 600, expire: 86400 })` + `cacheTag('site:'+id+':posts', 'site:'+id)`; the 10-minute revalidate is the fallback when the job doesn't run | Post save/publish → `updateTag`; maintenance job (every 15 min) → `revalidateTag(tag, { expire: 0 })` for sites with posts that just became due |
| Share images (`/og`, `/posts/{slug}/og`) | `'use cache'` + `cacheLife('max')` + `cacheTag('site:'+id)`; the page links them with `?v={content hash}`, and a matching `v` is served `immutable` | Publish (a new hash = a new URL) |
| robots.txt, sitemap.xml, llms.txt | built from the cached published site; `Cache-Control: max-age=300` | Publish |
| Host → site map (proxy) | in-process LRU, 30 s for served sites, 10 s for unknown hosts, 3 s for draft/unpublished sites (so a first Publish shows within seconds even when the proxy runs apart from the action) | TTL; publish and domain actions clear the local entry. Upgrade path: Vercel Runtime Cache |
| Dashboard, API routes | dynamic, never cached; `noindex` | — |

Server Actions use `updateTag` (read-your-writes for the teacher). Route Handlers (webhooks, cron) use `revalidateTag(tag, 'max')`, per Next 16 (the single-argument form is deprecated). On Vercel, tag invalidation is shared across instances.

## 6. Theme system (as built in phase 2)

The phase-0 proposal (one file per preset with fixed fonts) was replaced by the design below. It keeps the same idea, `--tp-*` CSS variables mapped onto Tailwind, but separates **preset**, **colourway** and **font pair** so teachers can mix them.

| File | What it holds |
|---|---|
| `lib/theme/tokens.ts` | Types: `ThemePreset`, `ColorTokens`, `Colorway`, `FontPairId`, `DecorStyle` |
| `lib/theme/presets.ts` | The 4 presets: shape (radius, border width/style), shadows, type scale/weight/tracking/transform, motion, decor, default font pair, and **3 curated colourways each** |
| `lib/theme/font-pairs.ts` | 4 font pairs (classic, handwritten, rounded, condensed). Each CSS stack runs Latin → Sinhala → Tamil and the browser falls through per glyph |
| `lib/theme/fonts.ts` | `next/font/google` loaders for the 14 faces (self-hosted, `preload: false`, script subsets only) |
| `lib/theme/color.ts` | WCAG contrast, OKLCH conversion, `ensureContrast` (moves lightness, keeps hue), `mix` |
| `lib/theme/resolve.ts` | `resolveTheme(choice)` → colours + font pair + warnings; `themeCssVars`, `themeDataAttributes` |
| `components/site/theme-root.ts` | Props for the site root: font classes, `--tp-*` style, `data-theme/mode/decor`, `lang` |
| `app/site.css` | Teacher-site stylesheet. Tailwind's palette is removed (`--color-*: initial`) and `@theme inline` maps utilities to tokens: `bg-bg`, `bg-surface`, `text-ink`, `text-muted`, `bg-accent`, `rounded-card`, `shadow-card`, `text-display/h2/h3/lead`… |

`SiteSettings.tokenOverrides` = `{ colorway?, primary?, accent? }` (`lib/validation/common.ts`):

- `colorway`: a curated colourway id of the preset, or `"custom"`. Custom derives a whole colourway (background tint, surfaces, text, muted, inverse band) from the teacher's **primary** + **accent** and the preset's light or dark mode.
- `accent` works on any colourway. The button-text colour is picked automatically (≥ 4.5:1). If no text colour can reach 4.5:1 on that shade, the accent's lightness is moved to the nearest readable shade, keeping its hue (`accent-adjusted` warning). If the accent blends into the page (< 3:1), buttons get a contrasting outline (`accent-visibility` warning).
- A custom primary that is too light for text or outlines is darkened (`primary-adjusted` warning).
- The result always passes every check in `contrastChecks` (text, muted, on-primary, on-accent, inverse band, primary and focus-ring visibility). Unit tests cover all 12 curated colourways and hundreds of random custom colours.
- The dashboard (phase 6) shows the warnings next to the colour pickers.

`font-pair` (`SiteSettings.fontPair`) can be any pair on any preset; the preset's own pair is the default.

**Sinhala and Tamil:** `:lang(si)` / `:lang(ta)` set `--tp-script-scale: 0.8` (headings), heading leading 1.34, body leading 1.8 and no negative tracking, with weights of at least 600 and no uppercase. Values come from the Claude Design Sinhala board.

**Decor per preset:** Scholar gold underline, Chalkboard hand-drawn chalk stroke (inline SVG mask), Bright Minds highlighter blob, Exam Pro marker block. Apply it with `<Highlight>`.

**Motion:** `.tp-rise` animates only under `prefers-reduced-motion: no-preference`, and `.tp-transition` drops to 0 ms under `reduce`.

### Copy overrides

Every built-in visitor-facing string (buttons, section headings, labels, badges, day names, am/pm) is a key in `lib/i18n/copy.ts` with en/si/ta text. `SiteSettings.copyOverrides` = `{ [key]: { en?, si?, ta? } }` lets a teacher replace any of them per language, in any script (an English heading on the Sinhala page is just the `si` override written in English). `copyOverridesSchema` allows only known keys, 1–200 characters, and only placeholders that the default text uses. `createCopy(locale, overrides)` returns `t(key, vars)`.

### Components (`components/site/ui/`)

Button/ButtonLink (accent, primary, outline, ghost; tap targets ≥ 44px), Tag, Chip (`aria-pressed`), Card, Section + SectionHeader, StatList (real numbers in the HTML), Highlight, ClassCard, ResultCard, TestimonialCard (no star ratings), FaqItem (`details`/`summary`, no JS), Notice, MobileActionBar, LanguageSwitch, plus inline icons. All are Server Components that take already-localised strings. `lib/format.ts` and `lib/content/class-view.ts` do the localising and formatting.

### `/dev/themes`

Internal gallery (noindex) showing every component in every preset, all colourways, a custom colourway, an accent that blends in, copy overrides, Sinhala and Tamil samples and all font pairs. Data comes from the fictional seed, with no DB access. It is on in `next dev`; a build serves it only when `ENABLE_DEV_PAGES=1` is set **at build time** (it is prerendered). Otherwise it is a 404, and the proxy never passes `/dev` through.

## 6b. Public site (as built in phase 3)

- **Route**: `app/sites/[site]/[locale]/` → `page.tsx` (one-pager), `posts/[slug]`, `classes/[slug]`, `resources/[slug]`. Every page is `SiteShell` (skip link, sticky header, `<main id="main">`, footer with the mobile action bar). `lib/content/site-context.ts` `loadSiteContext()` gathers snapshot + live seats + live posts + copy + theme + links once per request.
- **Sections** (`components/site/sections/`, registry in `index.tsx`): hero, results counters, about, classes + timetable, results wall, testimonials, resources, posts, videos, gallery, locations, FAQ, contact. Order and on/off come from `SiteSettings.sectionOrder` / `enabledSections`; the hero is always first, and `visibleSections()` hides empty sections. Section titles and ledes are copy keys, so teachers can rewrite them (and mark words with `*asterisks*` for the theme's highlight).
- **Client islands** (`components/site/islands/`): `ClassBrowser` (filter chips + cards/timetable switch), `VideoLite` (YouTube thumbnail; the `youtube-nocookie` iframe loads on click), `EnquiryForm` (`useActionState`). Everything else is server HTML: the language switch is a list of links, the testimonials carousel is CSS scroll-snap, FAQ is `<details>`.
- **Enquiries**: `lib/actions/enquiry.ts`. Honeypot field (`website`) gets a fake success; zod validation; Postgres fixed-window rate limit (`RateLimit`): 5 per 10 min per visitor and site, 60 per hour per site; the visitor key is the IP hashed with `BETTER_AUTH_SECRET`. Only ACTIVE published sites accept enquiries, and a `classId` counts only if it belongs to the site.
- **Enrol**: LMS enrol URL when `LMS_BASE_URL` (or the class's `enrollUrl`) exists, else WhatsApp with a prefilled message, else `#contact`. The LMS login link is hidden without `LMS_BASE_URL`. Gated resources show "Request on WhatsApp" until phase 7.
- **Rich text**: `lib/rich-text/render.tsx` renders Tiptap JSON with a node/mark whitelist and safe links (http(s), mailto, tel). No HTML string is ever injected, so `@tiptap/static-renderer` and `sanitize-html` are not needed for now.

## 6c. SEO and sharing (as built in phase 5)

- **Metadata** (`lib/seo/metadata.ts`, `buildMetadata`): every page's `generateMetadata` builds title, description (≤ 160 chars), canonical, hreflang alternates + `x-default` (only with 2+ locales; detail pages only list locales their title exists in), Open Graph (`en_LK`/`si_LK`/`ta_LK`) and a Twitter card. Title templates are copy keys (`seo.title.*`), e.g. "{subject} {level} Classes in {town} | {name}"; the teacher's `seoTitle`/`seoDescription` win when set.
- **Canonical address**: the VERIFIED custom domain, else `{slug}.PLATFORM_DOMAIN` (`canonicalSiteOrigin`, from the live `Site` row, not the snapshot). The `/s/{slug}` mirror and demo sites are `noindex, nofollow`; dashboard, preview hosts and proxy 404s also send `X-Robots-Tag`.
- **JSON-LD** (`lib/seo/jsonld.ts`): one `@graph` per page: Person, EducationalOrganization + LocalBusiness (NAP from `lib/seo/nap.ts`, the same helper as the footer `<address>`), WebSite, WebPage; on the home page ItemList of Course (3+ classes), Event (start dates on or after the publish date), VideoObject, FAQPage; on detail pages Course / Article + BreadcrumbList. No ratings or reviews.
- **Files per host** (route handlers, because the file conventions only work at the app root): `robots.txt` (sitemap line only when indexable), `sitemap.xml` (404 when not indexable; per-locale entries with alternates and images), `llms.txt` (Markdown summary). Platform host: `/s/` disallowed; preview hosts: disallow all.
- **Share images**: drawn with sharp (libvips + Pango + HarfBuzz) from bundled OFL fonts in `assets/og-fonts/`, because next/og (satori) mis-shapes Sinhala. `lib/og/model.ts` (pure card model) → `render.ts` (SVG background + Pango text + optional photo, JPEG 1200×630) → `cached.ts`.
- **Unknown detail slugs**: the proxy checks `/classes|posts|resources/{slug}` against a per-site slug index (`hasDetailSlug`, 5 s recheck for misses) and rewrites unknown ones to the site's 404, so they answer a real 404 instead of a streamed 200 + `noindex`.
- **Budgets**: `lighthouserc.cjs` (mobile, simulated 4G, 4× CPU): SEO/Accessibility/Best Practices ≥ 95, LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms (lab proxy for INP), scripts ≤ 160 KB. `scripts/js-budget.mjs`: our own JS ≤ 30 KB gzip per page, total ≤ 160 KB. Both run in `.github/workflows/ci.yml`.

## 7. Tenant isolation

As built in phase 4:

- `lib/db/client.ts` holds the raw `PrismaClient` (with the pg adapter, a singleton in dev). ESLint `no-restricted-imports` allows it only in `lib/db/{client,tenant,platform,rate-limit}.ts`, the auth adapter, the seed and `tests/db`.
- `lib/db/tenant.ts` exports `forSite(siteId)`: a `$extends` query extension over every model with a `siteId` column (and `Site`, scoped by `id`). Rules (`lib/db/tenant-scope.ts`, pure and unit-tested):
  - every filter, including unique selectors, gets `AND siteId = <scope>`; a filter or id naming another site matches nothing (update/delete then fail with P2025);
  - creates get the siteId; a different `data.siteId` throws `TenantScopeError`;
  - nested relation writes (`connect`, `create`… through a relation field) throw: they could attach another site's row;
  - `Site` allows only reads and update of its own row; platform models (User, Session, RateLimit…) throw; the returned type exposes no `$queryRaw`;
  - interactive `$transaction`s keep the scope.
- The relation-field lists are checked against `prisma/schema.prisma` by a unit test, so a new model or relation can't slip past the extension.
- Platform-level queries (host and slug lookups, memberships, domain fields) live in `lib/db/platform.ts` and are reviewed separately.
- `tests/db/tenant-isolation.test.ts` (run by `npm run check`) seeds two throwaway sites in Postgres and proves that `forSite(a)` can't read, count, update, delete, upsert into, move rows to or attach rows of site `b`, also through `loadSiteDraft`, `loadAssets`, the post queries and the enquiry action.
- *Later, optional:* Postgres RLS as a second layer (Supabase supports it). It needs per-transaction `set_config`, which interacts with the transaction pooler, so it isn't part of the initial build.

## 8. Auth and LMS handoff (as built in phase 7)

- Better Auth with Prisma adapter, email + password, Google, the `admin` plugin (super-admin, ban/suspend users, impersonation with `impersonatedBy` on the session) and the one-click LMS sign-in (`lib/auth/lms-login-plugin.ts`).
- Session cookies are scoped to `app.PLATFORM_DOMAIN` only. Teacher sites never see sessions.

**Signed calls from the LMS.** Both endpoints take JSON with three headers:

```
X-TutorSites-Timestamp: <unix seconds>           (±300 s of our clock)
X-TutorSites-Nonce:     <16–128 chars [A-Za-z0-9_-], unique per request>
X-TutorSites-Signature: v1=<hex HMAC-SHA256(LMS_HMAC_SECRET, "v1:{timestamp}:{nonce}:{raw body}")>
```

Each nonce is recorded once in `WebhookEvent` (`{source}:{nonce}`, pruned after 24 h), so a replay gets 409. Errors: 401 `missing|stale|bad-nonce|bad-signature`, 503 `not-configured`, 413 body > 256 KB, 422 `{ fields }`. Every response is `no-store`.

**`POST /api/provision`**: `{ externalId, name, email, phone?, plan: "BASIC"|"PRO", locale?: "en"|"si"|"ta", slug? }`.
- New `externalId`: finds the user by email (409 if that email belongs to another `externalId` or is banned) or creates one (email marked verified, no password), creates a DRAFT site (Scholar, the teacher's phone as WhatsApp, every section on, name in the chosen language) with an OWNER membership, imports the teacher's LMS classes as drafts, audits `lms.provision`, and answers **201**.
- Known `externalId`: updates the plan if it changed (`lms.plan`) and answers **200**. Nothing else is overwritten.
- Both return `{ created, siteId, slug, plan, dashboardUrl, siteUrl, loginUrl, loginExpiresAt }`.
- `loginUrl` = `app.{domain}/welcome#t={token}&next=/sites/{id}`. The token sits in the fragment (never sent to servers or logged), is stored hashed in `Verification`, works **once** and for **10 minutes**. The welcome page POSTs it to `/api/auth/lms-login` (link previewers only GET, so they can't use it up), which sets the session cookie and opens the site.

**`POST /api/lms/webhook`**: `{ events: [...] }` (1–100), each one of:
- `class.updated { teacherExternalId, lmsClassId, seatsTotal?, seatsLeft?, status?: OPEN|FULL|CLOSED }`
- `class.removed { teacherExternalId, lmsClassId }` → status CLOSED
- `plan.changed { teacherExternalId, plan }`

Answers `{ results: [{ index, status: "applied"|"ignored", reason? }] }`; unknown teachers/classes are `ignored`. Seats always follow the LMS; status does too, except that a DRAFT class stays a draft. Only real changes are written and audited (`lms.class.updated`, …). Seats revalidate `site:{id}:seats`, plan changes `site:{id}` (`revalidateTag(…, 'max')`: the first view after the change may still be the old page).

**Adapter** (`lib/lms`): `LmsAdapter { getLoginUrl(), getEnrollUrl(lmsClassId), listClasses(teacherExternalId) }`, chosen by `LMS_DRIVER`. `mock` builds links from `LMS_BASE_URL` and lists two fictional "(sample)" classes outside production (none in production). `http` builds the same links; `listClasses` throws `LmsUnavailableError` until the LMS API is shared. The dashboard's **Sync from LMS** (Classes page, LMS-linked sites only) imports new classes as drafts and refreshes seats.

## 9. Plans (as built in phase 7)

`lib/plans.ts` is the single source of truth:

```ts
BASIC: { customDomain: false, themes: ["SCHOLAR", "BRIGHT_MINDS"], poweredByLink: true,  gatedResources: false, analytics: false }
PRO:   { customDomain: true,  themes: all four,                    poweredByLink: false, gatedResources: true,  analytics: true  }
```

| Feature | Checked | Takes effect |
|---|---|---|
| Custom domain | domain actions (owner + plan) | at once; a verified domain keeps working after a downgrade until removed |
| Themes | saving the theme, onboarding, **publish** (`publishablePreset`: a Basic site on a Pro theme is published in Scholar) | at the next publish |
| Footer credit | publish (snapshot `data.site.plan`) | at the next publish |
| Resource gate | public page (live `PublishedSite.plan`) + the `requestResource` action | at once |
| Analytics | dashboard page | at once (views are counted for every plan) |

**Resource gate (Pro).** A gated resource's button opens its page, where a name + phone form (honeypot, rate limits 10/10 min per visitor and 200/h per site) creates a `RESOURCE_DOWNLOAD` lead, increments `downloadCount` and reveals the file link. Gating collects leads; it does not hide the file. On Basic, gated resources are requested on WhatsApp.

**Analytics.** `proxy.ts` counts page views after the response (`event.waitUntil`) into `PageViewDaily(siteId, day, path, views)`: Sri Lanka day, path as requested (locale prefix included), one upsert per view. Counted: GET page loads and in-site navigations; not counted: prefetches, known bots and link previewers, files, `/og`, 404s, redirects, drafts/previews. No cookies, IPs or visitor ids are stored. The dashboard shows 30 days of views per day (CSS bars + a screen-reader table), the change against the previous 30 days, top 10 pages, and enquiries/downloads.

**Payments.** Billing stays in the LMS (D4). `lib/payments` has a `PaymentProvider { id, upgradeUrl(site, target) }` interface; the only provider, `lmsBilling`, links to `{LMS_BASE_URL}/billing/upgrade?plan=pro&teacher={externalId}` (no link without `LMS_BASE_URL`). The LMS then sends `plan.changed`.

## 9b. Hardening (as built in phase 8)

| Concern | Where | What |
|---|---|---|
| Security headers | `lib/security/headers.ts`, set by `proxy.ts`; baseline for `/api`, `/media`, `/_next` in `next.config.ts` | CSP per host type (site / dashboard / platform): `default-src 'self'`, scripts `'self' 'unsafe-inline'` (no nonce possible with prerendered, cached pages: D56), images self + data + YouTube thumbnails + R2, frames: YouTube-nocookie and Turnstile on sites, `*.PLATFORM_DOMAIN` in the dashboard (preview), `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`. `frame-ancestors`: sites only `self` + the dashboard; dashboard and platform `'none'` (+ `X-Frame-Options: DENY`). HSTS over https (2 y + subdomains on our hosts, 1 y on custom domains), COOP `same-origin`, nosniff, strict-origin-when-cross-origin, a restrictive Permissions-Policy |
| Input sanitisation | `lib/validation/sanitize.ts` | Every parsed input (dashboard forms, onboarding, public forms, LMS bodies, sign-up name) is cleaned before zod: control characters, bidi overrides/isolates, invisible operators and BOM removed, line separators normalised, NFC; ZWJ/ZWNJ (needed by Sinhala/Tamil) kept; `__proto__`/`constructor`/`prototype` keys dropped. Output is React-escaped; rich text is rendered from validated Tiptap JSON; JSON-LD escapes `<` |
| Uploads | `app/api/sites/[siteId]/assets`, `lib/media/*` | Multipart only, body streamed with a hard cap (works without Content-Length), per-use type and size limits, sharp re-encode for images (EXIF/GPS dropped), PDFs must start with `%PDF-`, end with `%%EOF` and contain no active content (JavaScript, Launch, EmbeddedFile, XFA…; best effort), per-site quota 1000 files / 300 MB (D59), 120 uploads per user per hour |
| Rate limits | `lib/db/rate-limit.ts` (Postgres fixed window) | Public forms per IP and per site; Better Auth via `customStorage` (sign-in 10/5 min, sign-up 5/h, password reset 5/h, LMS login 10/5 min, others 60/min); dashboard edits 300/5 min per user; publish 30/h per site; uploads 120/h; CSV export 30/h; site creation 5/day; domain connect/check 20/h; LMS sync 20/h |
| Bots | `lib/security/turnstile.ts`, `components/site/islands/turnstile.tsx` | Cloudflare Turnstile on the enquiry and resource forms (no dependency: script loaded on first interaction, interaction-only widget), verified server-side with the action name; fails open and reports if Cloudflare is down (D57). Honeypot field stays. |
| Audit log | `lib/dashboard/activity.ts`, `app/dashboard/sites/[siteId]/activity` | Every dashboard change already wrote an `AuditLog` row (phase 6/7); owners now see the latest 200 with who (and which admin, when impersonating) did what |
| Error monitoring | `instrumentation.ts`, `lib/monitoring/report.ts` | `onRequestError` + every caught server error → one redacted JSON line on stderr, optionally POSTed to `ERROR_WEBHOOK_URL` |
| Maintenance | `app/api/cron/maintenance`, `lib/db/maintenance.ts`, `vercel.json` | Every 15 min (Vercel Schedules, path target with `CRON_SECRET`: D60): scheduled posts, pending custom domains, pruning (rate limits, nonces, tokens, sessions, page views > 400 days: D58) |
| Privacy | `app/platform/privacy`, `app/sites/[site]/[locale]/privacy`, `lib/legal/*` | Platform policy (en); per-site notice in en/si/ta linked from every form and footer; printable student-photo consent form per language from the Results editor |
| TLS on a VPS | `app/api/tls/ask`, `lib/tenancy/tls.ts` | Caddy on-demand TLS asks the app which hosts may get a certificate |

## 10. Dependencies

From the brief: next, react, tailwindcss, shadcn/ui, prisma/@prisma/client, zod, react-hook-form (+ @hookform/resolvers), better-auth, Tiptap, vitest, @playwright/test, axe-core.

**Need your approval (not named in the brief):**

| Package | Why |
|---|---|
| `@prisma/adapter-pg`, `pg` | Prisma 7 requires a driver adapter for Postgres |
| `tsx` | runs `prisma/seed.ts` and scripts |
| `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` | R2 storage provider (S3 API) |
| `@tiptap/static-renderer` | renders Tiptap JSON on the server without a DOM |
| `sanitize-html` | sanitising rich text and any HTML input |
| `@dnd-kit/core`, `@dnd-kit/sortable` | drag-to-reorder sections and lists in the dashboard |
| `react-easy-crop` | image crop in the uploader |
| `@axe-core/playwright` | axe checks in Playwright |
| `@lhci/cli` | Lighthouse CI budgets in CI (added phase 5, pinned 0.16.1) |
| `sharp` | share images with correct Sinhala/Tamil shaping (approved phase 5, pinned 0.35.6; already a Next.js optional dependency) |
| shadcn's own deps | radix primitives, lucide-react, class-variance-authority, clsx, tailwind-merge (dashboard only) |

Installed in phase 6 (all pinned exactly, dashboard only): react-hook-form 7.93.0, @hookform/resolvers 7.0.12, @tiptap/react · starter-kit · pm · extensions 3.35.1, @dnd-kit/core 6.3.1, @dnd-kit/sortable 10.0.0, @dnd-kit/utilities 3.2.2 (dnd-kit's own helper, already a dependency of sortable), react-easy-crop 6.2.5, @aws-sdk/client-s3 3.1185.0 (loaded only by the R2 driver), radix-ui 1.8.3, lucide-react 1.88.0, class-variance-authority 0.7.1, clsx 2.1.1, tailwind-merge 3.7.3. Not added yet: `@aws-sdk/s3-request-presigner` (uploads go through our route, ≤ 4 MB after browser compression), `@tiptap/static-renderer` and `sanitize-html` (the phase-3 renderer walks the validated Tiptap JSON itself).

Installed in phase 8 (dev only, pinned): @playwright/test 1.65.2, @axe-core/playwright 4.14.1. Turnstile, error reporting and the maintenance schedule use no package (`@vercel/schedules` would allow a private function target; not added).

Not adding: an i18n library (own typed dictionaries), Redis (rate limits and the host cache use Postgres and the LRU), a map library (link out to Google Maps).

## Open decisions

1. **`[site]` slug segment** instead of `[host]` (§1).
2. **Snapshot publish model** with live seats/posts overlays (§4).
3. **Dependency list** (§10).
4. **Preview/localhost path fallback** `/s/{slug}/…` (§1).
5. **Marketing site languages**: English only, or also si/ta?
6. **Postgres RLS**: later (recommended) or now (§7)?
7. **`PLATFORM_DOMAIN`**: needed before phase 4 (domains) and launch.
8. **`Asset` model** and **`Testimonial.consentGiven`** are additions beyond the brief's model list.
