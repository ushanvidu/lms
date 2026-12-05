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

## 1. Hosts and routing

| Host | Serves | Internal route |
|---|---|---|
| `PLATFORM_DOMAIN` | Marketing page, signup | `app/platform/...` |
| `app.PLATFORM_DOMAIN` | Teacher dashboard and super-admin | `app/dashboard/...` |
| `{slug}.PLATFORM_DOMAIN` | Teacher site (301 → custom domain once it is verified) | `app/sites/{slug}/{locale}/...` |
| verified custom domain | Teacher site (canonical) | `app/sites/{slug}/{locale}/...` |
| `*.vercel.app`, plain `localhost` | Path fallback `/s/{slug}/...` for previews and tests *(proposed)* | same |

Dev hosts (browsers resolve `*.localhost` to 127.0.0.1): `localhost:3000`, `app.localhost:3000`, `{slug}.localhost:3000`.

**`proxy.ts`** (one file; logic lives in `lib/tenancy/*`):
1. Normalise the host (lowercase, strip the port) and classify it as platform / app / site.
2. For site hosts, resolve the host to `{ siteId, slug, status, canonicalHost }` with `lib/tenancy/resolve.ts`: an in-process LRU (60 s TTL) over a Prisma lookup. Proxy can't use `'use cache'` (see the Next docs, `getting-started/proxy.md`).
3. Redirect with 301 when the request host isn't the canonical host (subdomain → verified custom domain).
4. Locale: `/` → `en`, `/si/*`, `/ta/*`; `/en/*` → 308 to the unprefixed path. A locale the site hasn't enabled returns 404.
5. Rewrite to `/sites/{slug}/{locale}{path}`. `robots.txt`, `sitemap.xml` and `llms.txt` → `/sites/{slug}/<file>` route handlers.
6. Unknown host → branded 404 (platform). Suspended site → neutral "site unavailable" page, `noindex`, HTTP 503.
7. Never rewrite `/_next/*` or static files (matcher).

Public routes per site: `/`, `/posts/[slug]`, `/classes/[slug]`, `/resources/[slug]`, plus `/si/...` and `/ta/...`. Every sub-page links back to `/#classes`, `/#posts` and so on.

**Root layouts.** There are three, and moving between them does a full page load, which is fine across hosts:
- `app/platform/layout.tsx`
- `app/dashboard/layout.tsx`
- `app/sites/[site]/[locale]/layout.tsx`: `site` and `locale` are **root params**, read anywhere through `next/root-params`, and they key `'use cache'` entries automatically. With Cache Components, `generateStaticParams` must return ≥ 1 value per root param, so it returns one sentinel (renders `notFound()`). Real sites render on first request and are then cached. *Verify in phase 3.*

*(proposed)* The segment is `[site]` (the slug) rather than `[host]`, so a site reached by subdomain and by custom domain shares one cache entry and one tag.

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
      layout.tsx  page.tsx  not-found.tsx  opengraph-image.tsx
      posts/[slug]/  classes/[slug]/  resources/[slug]/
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
  role          PlatformRole @default(USER)   // SUPER_ADMIN = Aries staff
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

## 4. Publish model *(proposed)*

- **Draft**: dashboard edits write live rows.
- **Publish**: `lib/content/publish.ts` reads every row the one-pager needs, validates it into a `PublishedSite` object (Zod), writes `SiteSnapshot { version + 1 }`, points `Site.publishedSnapshotId` at it, writes an audit entry and calls `updateTag('site:' + id)`. That gives one cacheable read per page, a version history and one-click rollback.
- **Live overlays** that don't wait for Publish:
  - **Seats and class status** from the LMS webhook: a small cached read of `Class.{seatsLeft,status}`, tag `site:{id}:seats`.
  - **Posts**: read from `Post` rows where `status ∈ {PUBLISHED, SCHEDULED}` and `publishedAt ≤ now`, tag `site:{id}:posts`. A Vercel Schedule (`/api/cron/publish-due`, every 10 min) flips due posts and revalidates their sites.
- **Preview**: the dashboard iframe loads `{slug}.PLATFORM_DOMAIN` through `/api/draft` (a signed, short-lived token), which enables Draft Mode. Cached reads are then bypassed and the page renders from live rows assembled into the same `PublishedSite` shape. Preview always uses the subdomain, even when a custom domain exists.

## 5. Caching strategy

| What | How | Invalidated by |
|---|---|---|
| Published site data (`getPublishedSite`) | `'use cache'` + `cacheLife('max')` + `cacheTag('site:'+id)`; `locale` is a root param, so it keys automatically | Publish → `updateTag('site:'+id)`; plan/domain/status change → same |
| Seats overlay | `'use cache'` + `cacheLife('hours')` + `cacheTag('site:'+id+':seats')` | LMS webhook → `revalidateTag(tag, 'max')` |
| Posts list and post pages | `'use cache'` + `cacheTag('site:'+id+':posts', 'site:'+id)` | Post save/publish → `updateTag`; cron → `revalidateTag(tag, 'max')` |
| OG images, sitemap, llms.txt | cached and tagged `site:{id}` | Publish |
| Host → site map (proxy) | in-process LRU, 60 s TTL | TTL; domain/status actions clear the local entry. Upgrade path: Vercel Runtime Cache |
| Dashboard, API routes | dynamic, never cached; `noindex` | — |

Server Actions use `updateTag` (read-your-writes for the teacher). Route Handlers (webhooks, cron) use `revalidateTag(tag, 'max')`, per Next 16 (the single-argument form is deprecated). On Vercel, tag invalidation is shared across instances.

## 6. Theme-token format

Each preset is a typed object in `lib/theme/presets/<id>.ts`:

```ts
export type ThemeTokens = {
  id: 'scholar' | 'chalkboard' | 'bright-minds' | 'exam-pro';
  color: { bg; surface; surfaceAlt; text; muted; primary; onPrimary; accent; onAccent; border; ring; success; warning }; // hex strings
  font: {
    heading: FontRef; body: FontRef; sinhala: FontRef; tamil: FontRef;   // next/font CSS-variable names
    lineHeight: { latin: number; sinhalaTamil: number };                 // e.g. 1.5 vs 1.75
  };
  type: Record<'-1' | '0' | '1' | '2' | '3' | '4' | '5', string>;       // fluid clamp() sizes
  weight: { body: number; heading: number };
  space: Record<1 | 2 | 3 | 4 | 6 | 8 | 12 | 16 | 24, string>;
  radius: { sm: string; md: string; lg: string; pill: string };
  shadow: { sm: string; md: string; lg: string };
  motion: { fast: string; base: string; slow: string; easing: string };
  decor: { highlight: 'none' | 'chalk' | 'underline' | 'blob' };        // Chalkboard → hand-drawn SVGs
  fontPairs: Record<string, { heading: FontRef; body: FontRef }>;       // what a teacher may switch to
};
```

- `lib/theme/css.ts` turns each preset into `[data-theme="scholar"] { --tp-color-bg: …; --tp-font-heading: …; … }`, at build time into one small CSS file.
- **Per-site overrides** become a tiny inline `<style>` holding only the changed variables (for example `--tp-color-accent` and the computed `--tp-color-on-accent`).
- `app/globals.css` maps Tailwind to the variables with `@theme inline` (`--color-primary: var(--tp-color-primary)`, `--font-heading: var(--tp-font-heading)`, `--radius-lg: var(--tp-radius-lg)`…), so components use plain utilities like `bg-primary`, `font-heading` and `rounded-lg` and stay theme-agnostic.
- `:lang(si)` and `:lang(ta)` swap in the Sinhala/Tamil faces and the taller line-height.
- **Accent override:** `lib/theme/contrast.ts` (our own WCAG 2.x relative-luminance code) picks a black or white `onAccent` that is ≥ 4.5:1. If neither passes against `bg`, the dashboard shows a warning and suggests the nearest passing shade.
- Presets are also exported as `tokens.json`, so values from Claude Design can replace them in phase 2.

Preset direction (to be finalised in phase 2):

| Preset | Palette | Type | Shape |
|---|---|---|---|
| Scholar | ivory, navy, gold | serif headings (e.g. Fraunces) + sans body; Noto Serif Sinhala/Tamil | small radius, soft shadows |
| Chalkboard | green-black, chalk white, yellow | hand-lettered headings (e.g. Kalam) + rounded sans; Noto Sans Sinhala/Tamil | hand-drawn highlight SVGs |
| Bright Minds | white, sky blue, coral | rounded sans (e.g. Nunito); Noto Sans Sinhala, Baloo Thambi 2 for Tamil | large radius, playful |
| Exam Pro | near-black, one electric accent | bold condensed headings (e.g. Oswald) + Inter; Noto Sans Sinhala/Tamil bold | sharp, high contrast |

## 7. Tenant isolation

- `lib/db/client.ts` holds the raw `PrismaClient` (with the pg adapter, a singleton in dev). ESLint `no-restricted-imports` forbids importing it outside `lib/db/**`.
- `lib/db/tenant.ts` exports `forSite(siteId)`: a `$extends` query extension for every tenant model. It injects `siteId` into `where` for reads, updates and deletes, and into `data` for creates, and throws on `findUnique` by id without a site match.
- The few platform-level queries (host resolution, provisioning, super-admin) live in `lib/db/platform.ts` and are reviewed separately.
- In phase 4, a Vitest test seeds two sites and proves that `forSite(a)` can't read, update or delete rows of site `b`.
- *Later, optional:* Postgres RLS as a second layer (Supabase supports it). It needs per-transaction `set_config`, which interacts with the transaction pooler, so it isn't part of the initial build.

## 8. Auth and LMS handoff

- Better Auth with Prisma adapter, email + password, Google, the `admin` plugin (super-admin, ban/suspend users, impersonation with `impersonatedBy` on the session) and a one-time-token flow.
- Session cookies are scoped to `app.PLATFORM_DOMAIN` only. Teacher sites never see sessions.
- `POST /api/provision` is HMAC-signed with a timestamp and nonce; replays are rejected via `WebhookEvent`. It is idempotent on `externalId`: it creates or reuses the User, Site, Membership(OWNER) and default content, then returns `{ dashboardUrl, loginUrl }`, where `loginUrl` is a one-time login link that expires in about 10 minutes.

## 9. Plans

`lib/plans.ts` is the single source of truth:

```ts
BASIC: { customDomain: false, themes: ['scholar', 'bright-minds'], poweredByFooter: true,  gatedResources: false, analytics: false }
PRO:   { customDomain: true,  themes: 'all',                       poweredByFooter: false, gatedResources: true,  analytics: true  }
```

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
| `@lhci/cli` | Lighthouse CI budgets in CI |
| shadcn's own deps | radix primitives, lucide-react, class-variance-authority, clsx, tailwind-merge (dashboard only) |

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
