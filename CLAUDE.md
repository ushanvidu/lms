@AGENTS.md

# TutorSites (working name) — Tecla Laboratories

Multi-tenant SaaS: every tuition teacher gets a premium, SEO-friendly **one-page portfolio site**, customised from a dashboard and often provisioned by our existing LMS. Visitors are mostly parents and students **on phones in Sri Lanka**: performance, Sinhala/Tamil rendering and WhatsApp-first contact matter more than desktop polish.

Full architecture, Prisma schema, token format and caching strategy: [`docs/architecture.md`](docs/architecture.md). Read it before changing routing, data access, caching or themes.

## How we work
- The work goes in phases (0–8). At the end of **each** phase: run lint, typecheck and tests, summarise what was built, list the open decisions, and **stop for approval**.
- Ask before adding any dependency that isn't in the stack below or the approved list in `docs/architecture.md`.
- Keep this file current every phase (decisions + phase log).

## Stack (installed versions)
- Next.js **16.5.0** App Router, React **19.3**, TypeScript strict, Node 26, **npm** (package-lock).
  - `cacheComponents: true` and `partialPrefetching: true` are on: caching is `'use cache'` + `cacheLife` + `cacheTag`, not the old fetch/ISR model.
  - Use **`proxy.ts`**, never `middleware.ts`.
  - Before using routing, caching, metadata or font APIs, read the matching page in `node_modules/next/dist/docs/`.
- Tailwind CSS **4.3** with themes driven by CSS variables (`@theme inline`); shadcn/ui **only in the dashboard**.
- PostgreSQL on **Supabase** (database only, no Supabase Auth) + **Prisma 7.10** (`prisma-client` generator → `lib/generated/prisma`, `@prisma/adapter-pg`, config in `prisma.config.ts`). Pinned to 7.x: npm `latest` is an 8.0 RC and Better Auth supports ≤ 7. Local dev: Docker Postgres 17 on **port 5434** (5433 is taken by another local project).
- Zod for every input; React Hook Form in the dashboard.
- **Better Auth 1.7**: email + password (min 10 chars), Google (enabled only when both env vars are set), admin plugin (super-admin = `User.role "admin"`, impersonation). The LMS one-click login arrives in phase 7.
- Storage: `StorageProvider` interface → Cloudflare R2 in prod, local disk in dev.
- Rich text: Tiptap JSON, rendered on the server and sanitised.
- i18n: `en` (default, no prefix), `si` (`/si`), `ta` (`/ta`). Localised fields are stored as `{ en, si?, ta? }`. Own typed dictionaries, no i18n library.
- Tests: Vitest (unit), Playwright + axe-core (e2e/a11y).

## Decisions
| # | Decision | Status |
|---|---|---|
| D1 | Hosting on **Vercel** (wildcard subdomain, custom domains via the Vercel Domains API). | decided (phase 0) |
| D2 | DB = **Supabase Postgres**: pooled URL at runtime, direct URL for migrations. | decided |
| D3 | Auth = **Better Auth** + one-click sign-in from the LMS: `/api/provision` returns a short-lived one-time login URL. | decided |
| D4 | LMS = **MockLmsAdapter** for now; `HttpLmsAdapter` once the API is shared (links work; `listClasses` waits for the API). Billing stays in the LMS; `PaymentProvider` is a stub. | decided |
| D5 | `PLATFORM_DOMAIN` is **not chosen yet**: read from env. Dev hosts: `localhost:3000` (marketing), `app.localhost:3000` (dashboard), `{slug}.localhost:3000` (sites). | decided; real domain needed before launch |
| D6 | Public route segment is `app/sites/[site]/[locale]` keyed by **slug**, not raw host, so subdomain and custom domain share one cache entry. | approved (phase 1 go-ahead) |
| D7 | **Snapshot publish model**: edits write live rows (draft); Publish writes a `SiteSnapshot` that public pages read. LMS seat updates and scheduled posts are live overlays. | approved (phase 1 go-ahead) |
| D8 | Tenant isolation via a `forSite(siteId)` Prisma extension; the raw client can only be imported inside `lib/db` (ESLint rule in place). Postgres RLS may come later. | approved (phase 1 go-ahead) |
| D9 | Preview deployments and plain localhost reach a site via the path fallback `/s/{slug}/…`. | approved (phase 1 go-ahead) |
| D10 | The **marketing site and dashboard are English only**. Teacher sites keep en/si/ta. | decided (phase 1) |
| D11 | Each site has a **`defaultLocale`** served unprefixed at `/`; other enabled locales use `/si`, `/ta`. Needed for Sinhala-only teachers (demo B). Localized fields are `{ en?, si?, ta? }`, and forms require the default locale. | proposed (phase 1) |
| D12 | Demo/seed sites carry `Site.isDemo`; the public site will show a "demo site · fictional people and results" notice. | proposed (phase 1) |
| D13 | `TeacherProfile.stats` (results counters) and `heroBadge` added, from the Claude Design boards. `methodPoints` is `[{ title, body }]`. | decided (phase 1) |
| D14 | Claude Design source for the Scholar theme is saved in `design/claude-design/` (from the claude.ai artifact "Tuition Master Portfolio — Theme A Scholar"). Phase 2 takes tokens from it. | decided (phase 1) |
| D15 | Example campus in all demo/sample content: **Faculty of Engineering, University of Ruhuna**. | decided (phase 2) |
| D16 | Themes = **preset × colourway × font pair**. 4 presets, each with 3 curated colourways plus a `custom` colourway derived from the teacher's primary + accent; any font pair works on any preset. `tokenOverrides = { colorway?, primary?, accent? }`. | proposed (phase 2) |
| D17 | Colours always pass WCAG AA on the public site: unreadable accents are moved to the nearest readable shade (hue kept), light primaries darkened, and blending accents get an outline. The dashboard shows `accent-adjusted` / `accent-visibility` / `primary-adjusted` warnings. | proposed (phase 2) |
| D18 | **Copy overrides**: every built-in site string is a key in `lib/i18n/copy.ts`; `SiteSettings.copyOverrides` lets teachers rewrite any of them per language, in any script. Known keys only, ≤ 200 chars, no new placeholders. | proposed (phase 2) |
| D19 | Demo site `kavindu-maths` is **English only** (user request); `dilani-scholarship` stays Sinhala only. | decided (phase 2) |
| D20 | Built-in Sinhala strings follow the design boards; Tamil strings are drafts. **Both need native-speaker review before launch.** | open |
| D21 | Locale URLs: the proxy maps `/{en,si,ta}/…` to that `[locale]` and everything else to `default`; the page resolves `default` to the site's `defaultLocale`, 308s an explicit default prefix and 404s locales the site hasn't enabled. | proposed (phase 3) |
| D22 | Teachers mark highlighted words with `*asterisks*` in headlines and section titles. Section titles and ledes are copy keys (D18), so they can be rewritten per site. | proposed (phase 3) |
| D23 | Results counters render the real numbers and are **not animated** in phase 3 (no client JS for them). | proposed (phase 3) |
| D24 | Enrol falls back LMS → WhatsApp → `#contact`; the LMS login link is hidden without `LMS_BASE_URL`; gated resources are requested on WhatsApp until phase 7. | proposed (phase 3) |
| D26 | Host routing (phase 4): the proxy resolves subdomains and custom domains against the DB through an in-process LRU (30 s hits, 10 s misses; `lib/tenancy/resolve.ts`). The decision is pure (`lib/tenancy/route.ts`): suspended → neutral 503 (`noindex`, `Retry-After`), draft/unpublished/unknown → platform 404, subdomain → **301** to a VERIFIED custom domain (308 for non-GET), www/apex twin → 301 to the registered domain, PENDING domains are not served. | proposed (phase 4) |
| D27 | `/s/{slug}` path fallback (D9) is served on `*.vercel.app` previews, in `next dev` and with `ENABLE_PATH_FALLBACK=1`; in production it 308s to the site's real address. Pages get their base path through the `[site]` param (`~{slug}` = fallback), so every internal link keeps the `/s/{slug}` prefix. | proposed (phase 4) |
| D28 | Custom domains: `DomainProvider` with two drivers. `vercel` (production) adds the domain + www/apex twin to the Vercel project and shows exactly the records Vercel returns; `dns` (dev/VPS) checks a TXT ownership record (HMAC token, no schema change) plus an A/CNAME when a target is configured. Pro plan only (`PLANS.customDomain`), owners only. No automatic re-check yet. | proposed (phase 4) |
| D29 | `forSite(siteId)` ANDs `siteId` onto every filter (a filter naming another site matches nothing), forces it into creates, refuses a foreign `data.siteId`, nested relation writes, Site create/delete and platform models. `npm run check` now runs the database isolation test (`tests/db`), so it needs `npm run db:up`. | proposed (phase 4) |
| D30 | Per-site 404 (`app/sites/[site]/[locale]/not-found.tsx` + `[...rest]` catch-all): themed, localised, with header/footer, for unknown paths, disabled locales and unknown slugs. In production Next 16.5 serves it as an error shell that the browser fills in (client resume), so its text isn't in the no-JS HTML; Phase 5: unknown post/class/resource slugs now get a real **404** from the proxy (D34); the 404 text is still filled in by the browser. | partly resolved (phase 5) |
| D25 | Public-page JS budget: the islands add ~9 KB gz, but the React 19 + Next 16 App Router runtime alone is ~133 KB gz (gzip -9), so "< 100 KB" can't be met as written. Phase 5 decides: budget our own JS, or measure brotli/transfer size. | see D37 |
| D31 | **Share images are drawn with sharp** (libvips + Pango/HarfBuzz), not next/og: satori breaks Sinhala conjuncts and pre-base vowels. Bundled OFL fonts in `assets/og-fonts/` (Inter, Newsreader, Noto Sans/Serif Sinhala + Tamil); Pango is forced to fontconfig with a private `fonts.conf`. Checked on macOS and Linux (node:26-slim). Served at `/og` and `/posts/{slug}/og` (public paths, not file conventions), linked as `?v={content hash}` and cached `immutable` when the hash matches. | decided (phase 5, user chose sharp) |
| D32 | `robots.txt`, `sitemap.xml`, `llms.txt` are **route handlers per host** (`app/sites/[site]/*`, `app/platform/*`, `app/dashboard/robots.txt`), because the metadata file conventions only work at the app root. Non-indexable sites have no sitemap (404) and no `Sitemap:` line. | proposed (phase 5) |
| D33 | A site is indexable only if it is **not a demo** and is served on its real address. Demo sites and the `/s/{slug}` mirror get `noindex, nofollow`; dashboard, preview hosts and proxy 404s also send `X-Robots-Tag`. Lighthouse therefore skips `is-crawlable` on the demo sites. | proposed (phase 5) |
| D34 | The proxy checks detail slugs against a per-site slug index (published snapshot + live posts, 5 s recheck for misses) and rewrites unknown ones to the site's 404, giving a real 404 status. | proposed (phase 5) |
| D35 | Canonical / hreflang / `og:url` use the **live** domain fields (VERIFIED custom domain, else subdomain), not the snapshot, so a domain change doesn't need a re-publish. Detail pages only list locales whose title exists; a fallback-language page canonicalises to the language it exists in. | proposed (phase 5) |
| D36 | JSON-LD: one `@graph` per page. Footer `<address>` and LocalBusiness share one NAP helper (`lib/seo/nap.ts`): primary venue = first in-person class's venue, phone = `phone` else `whatsapp`. Events only for class start dates on/after the publish date (re-evaluated on publish). VideoObject has no `uploadDate` (not stored). No AggregateRating/Review ever. | proposed (phase 5) |
| D37 | **JS budget split** (resolves D25): our own JS ≤ **30 KB** gzip per public page (measured 5.6–8.3 KB) and total ≤ **160 KB** gzip (measured 139–142 KB, of which 133.8 KB is React + Next). `scripts/js-budget.mjs` separates the two by diffing against the marketing page; Lighthouse also caps scripts at 160 KB. INP is held via TBT ≤ 200 ms (a page load can't measure INP). | proposed (phase 5) |
| D38 | Hero entrance animation is **movement only** (no fade from opacity 0): the hero headline is the LCP element, and a fade delayed the Sinhala demo's LCP to 3.5 s. Geist (dashboard font) is no longer preloaded, since `global-not-found` made it a `Link` header on every teacher site. | decided (phase 5) |
| D39 | **Dashboard preview** = signed entry token → `{slug}` host `/api/preview` → Draft Mode + `ts_preview` session cookie (8 h). Both cookies are `SameSite=None; Secure; Partitioned` (CHIPS): `app.` and `{slug}.` hosts are cross-site to the browser, so Lax cookies weren't sent in the iframe. The proxy serves a DRAFT/SUSPENDED site's draft when the cookie matches (`private, no-store`, `noindex`). | proposed (phase 6) |
| D40 | **Unpublished changes** = an audit entry with an `edit.*` action newer than the published snapshot. Live actions (posts, lead status, share, publish, admin) use other prefixes. | proposed (phase 6) |
| D41 | **Posts are live** (no Publish): Draft / Publish now / Schedule (Sri Lanka time, stored UTC). Scheduled posts appear through the posts cache's 10-minute revalidate until the phase-7 cron. | proposed (phase 6) |
| D42 | Forms: one zod schema per form in `lib/validation/dashboard.ts`, used by `zodResolver(..., { raw: true })` in the browser and re-parsed by the Server Action; server field errors come back as dotted paths and are mapped with `setError`. Localised form values are `{ en, si, ta }` strings ("" = empty). | proposed (phase 6) |
| D43 | Uploads: the browser crops (fixed aspect per use) and shrinks to JPEG ≤ 4 MB; the server re-encodes with sharp to WebP, caps the long side (portrait 1600, cover/gallery 1920, result 800), drops EXIF/GPS and makes a blur placeholder. Local disk in dev (`.uploads/`), R2 in production. | proposed (phase 6) |
| D44 | Onboarding: 5 steps (name+address, subjects+levels, town+district, look, WhatsApp) → site created as DRAFT with all sections on and a generated headline (`lib/content/headline.ts`), then portrait (optional) → Publish now. A user may own **3 sites** unless super-admin. | proposed (phase 6) |
| D45 | Super-admin (`/admin`): search by slug/domain/owner, suspend/restore (restore = ACTIVE if published, else DRAFT), plan change (footer credit changes on the next publish; custom-domain gate is immediate), impersonate a non-admin owner. Admin actions are refused while impersonating; every action is audited. | proposed (phase 6) |
| D46 | The proxy sends signed-out dashboard page loads a real **307 to /sign-in** by session-cookie presence only (`lib/auth/guard.ts`); `requireUser`/`requireSiteAccess` stay the real checks. | proposed (phase 6) |
| D47 | Leads CSV: all statuses, newest first, Sri Lanka time, UTF-8 BOM, every cell quoted; cells starting `= + - @` tab/CR get a leading `'` (plain `+94…` phone numbers are left alone). Each export is audited. | proposed (phase 6) |
| D48 | **LMS signing**: `v1=HMAC-SHA256(LMS_HMAC_SECRET, "v1:{ts}:{nonce}:{body}")` in `X-TutorSites-Signature`, timestamp ±300 s, each nonce once (`WebhookEvent`, pruned after 24 h). Secret ≥ 32 chars; unset → 503. | proposed (phase 7) |
| D49 | **Provisioning** is idempotent on `externalId`: the first call creates user (email verified, no password) + DRAFT site + imported LMS classes (201); repeats only update the plan (200). An email already linked to another `externalId` (or banned) → 409. Optional `slug`/`locale`; the teacher's phone becomes the WhatsApp number. | proposed (phase 7) |
| D50 | **One-click sign-in**: `loginUrl` = `app./welcome#t={token}&next=/sites/{id}`. The token is in the fragment, hashed in `Verification`, single use, 10 min; the page POSTs it to `/api/auth/lms-login` (a Better Auth plugin), so link previews can't spend it. Every provision call issues a fresh link. | proposed (phase 7) |
| D51 | **LMS webhook** events: `class.updated` (seats/status), `class.removed` (→ CLOSED), `plan.changed`. Unknown teachers/classes are `ignored`; a DRAFT class's status is never changed by the LMS; only real changes are written and audited. Imported classes always start as DRAFT. | proposed (phase 7) |
| D52 | **Plans**: Basic = Scholar + Bright Minds, footer credit, no domain/gate/analytics; Pro = everything. Theme and footer credit follow the plan at the **next publish** (a Basic site on a Pro theme publishes in Scholar); the resource gate, analytics and custom-domain gate follow the **live** plan (`PublishedSite.plan`). | proposed (phase 7) |
| D53 | **Resource gate (Pro)**: name + phone → `RESOURCE_DOWNLOAD` lead + `downloadCount`, then the file link. It collects leads; it doesn't hide the file URL. Basic keeps "ask on WhatsApp". | proposed (phase 7) |
| D54 | **Analytics**: the proxy counts page views (`PageViewDaily`, Sri Lanka day × path) after the response, for every plan; only Pro sees the dashboard page. No cookies, IPs or visitor ids; prefetches, bots/link previewers, files, 404s and previews aren't counted. One DB upsert per view (see follow-ups). | proposed (phase 7) |
| D55 | **Payments**: billing stays in the LMS; `PaymentProvider.upgradeUrl` → `{LMS_BASE_URL}/billing/upgrade?plan=pro&teacher={externalId}` (no link without `LMS_BASE_URL`). | proposed (phase 7) |

## Conventions
- **Server-first**: Server Components by default. Client JS on public sites only for class filters, carousel, language menu and forms. Public-page JS budget: our own JS ≤ 30 KB gzip, total ≤ 160 KB (D37).
- **No `any`.** Small, typed components. Zod schemas in `lib/validation/` are shared by forms and server actions.
- **Every tenant query goes through `forSite(siteId)`** (`lib/db/tenant.ts`). Only `lib/db/{client,tenant,platform,rate-limit}.ts`, the auth adapter, the seed and `tests/db` may import the raw client (ESLint). Write related rows by id through their own delegate; nested relation writes are refused.
- Server Actions that touch a site call `requireSiteAccess(siteId, roles)` (`lib/auth/access.ts`) first, write an audit entry, then `updateTag` + `refresh()`.
- Every visitor-facing string is localised, either through the dictionaries (`lib/i18n/dict`) or a `{ en, si, ta }` field.
- Public HTML contains every word and number (counters animate *from* the real number). Exactly one `<h1>`, semantic landmarks, respect `prefers-reduced-motion`, no layout shift, and empty sections hide themselves.
- Cache tags: `site:{id}`, `site:{id}:posts`, `site:{id}:seats`. Server Actions call `updateTag`; Route Handlers and cron call `revalidateTag(tag, 'max')`.
- **Never invent real teacher results or testimonials.** Seed data is clearly marked fictional. Student photos render only when `consentGiven`.
- Theme tokens live in `lib/theme/presets/*`, are exposed as `--tp-*` CSS variables and mapped to Tailwind utilities in `app/globals.css`.

## Commands
- First run: `cp .env.example .env` (set `BETTER_AUTH_SECRET`), `npm install`, `npm run db:up`, `npx prisma migrate dev`, `npm run db:seed`, `npm run dev`
- Dev hosts: http://localhost:3000 (marketing) · http://app.localhost:3000 (dashboard) · http://{slug}.localhost:3000 (sites, phase 3)
- Budgets (needs `npm run build && npm start` with the seed loaded): `npm run budget:js` (own vs framework JS) and `npm run lhci` (Lighthouse CI, 3 mobile runs per URL; `LHCI_RUNS=1` for a quick pass). Reports land in `.lighthouseci/` (ignored). CI: `.github/workflows/ci.yml`.
- `npm run check` = lint + typecheck (`next typegen && tsc --noEmit`) + unit tests + database tests (Vitest projects `unit` and `db`; the db project needs `npm run db:up`). Run it at the end of every phase. `npm test` = unit only, `npm run test:db` = db only.
- DB: `db:up` / `db:down` (Docker), `db:migrate`, `db:seed`, `db:reset`, `db:studio`
- Demo accounts (fictional, dev only; password `SEED_DEMO_PASSWORD`, default `demo-password-123`): `admin.demo@example.com` (super-admin), `kavindu.demo@example.com` (owner, kavindu-maths; editor `kavindu.assistant.demo@example.com`), `dilani.demo@example.com` (owner, dilani-scholarship)

## Layout (phase 1)
- `proxy.ts` → `lib/tenancy/host.ts` (pure host classification). Rewrites the platform host to `app/platform/*` and `app.` to `app/dashboard/*`; `/api/*` is not rewritten.
- Three root layouts: `app/platform`, `app/dashboard` (+ `app/sites/[site]/[locale]` in phase 3). `app/global-not-found.tsx` is the branded 404 (`experimental.globalNotFound`).
- `lib/env.ts` validates env with zod (`env()`). Production-only checks key off `VERCEL_ENV`, because `next build` always sets `NODE_ENV=production`.
- `lib/auth/{server,client,session,roles}.ts`. Session reads go through `requireUser()` inside `<Suspense>` (Cache Components).
- `lib/db/client.ts` (raw, restricted) · `lib/db/platform.ts` (cross-site queries) · `lib/validation/common.ts` (zod) · `lib/i18n/*`
- Seed: `prisma/seed.ts` + `prisma/seed/demo-sites.ts` (fictional data) + `prisma/seed/validate.ts` (same zod schemas as the dashboard).

## Layout (phase 2: design system)
- `lib/theme/`: `color.ts` (WCAG + OKLCH), `tokens.ts`, `presets.ts`, `font-pairs.ts`, `fonts.ts` (next/font; options must be literal objects, no spreads), `resolve.ts` (`resolveTheme`, `themeCssVars`, `themeDataAttributes`).
- `app/site.css`: teacher-site stylesheet. The Tailwind palette is removed; use token utilities only (`bg-bg`, `bg-surface`, `text-ink`, `text-muted`, `bg-accent text-on-accent`, `border-line`, `rounded-card`, `text-h2`, `tp-heading`, `tp-eyebrow`, `tp-inverse`…).
- `components/site/ui/*` (server components, localised strings in) · `components/site/theme-root.ts` · `components/site/icons.tsx`
- `lib/i18n/copy.ts` (`COPY`, `createCopy`) · `lib/validation/copy.ts` · `lib/format.ts` (times "8.00 am", "පෙ.ව. 8.00", fees "LKR 3,500" / "රු. 3,500") · `lib/content/class-view.ts`
- `/dev/themes` (`app/dev/*`, its own root layout): on in `next dev`; in a build only with `ENABLE_DEV_PAGES=1` set at build time.

## Layout (phase 3: public site)
- `proxy.ts` → `sitePath()` in `lib/tenancy/host.ts` → `app/sites/[site]/[locale]/{page,layout}.tsx` + `posts|classes|resources/[slug]/page.tsx` (detail pages export `instant = false`).
- Data: `lib/content/snapshot.ts` (types) · `publish.ts` (`buildSnapshotData`, pure; `publishSite`) · `queries.ts` (cached reads + tags) · `site-context.ts` (`loadSiteContext`, `visibleSections`, `resolveLocaleParam`) · `timetable.ts` · `links.ts` · `lib/db/site-content.ts` (raw queries).
- UI: `components/site/chrome/*` (shell, header, footer, detail layout) · `components/site/sections/*` (registry `index.tsx`) · `components/site/islands/*` (the only client JS) · `components/site/highlighted-text.tsx`.
- Enquiries: `lib/actions/enquiry.ts` · `lib/validation/lead.ts` (zod) + `lead-form.ts` (zod-free, used by the island) · `lib/db/{leads,rate-limit}.ts`.
- `lib/rich-text/render.tsx` · `lib/storage/url.ts` · `lib/lms/links.ts` · `lib/plans.ts`.
- The seed publishes both demo sites. Public pages are cached: restart `next dev` after a re-seed.
- `next start` must run on the port in `PLATFORM_DOMAIN` (3000), or every site host 404s.

## Layout (phase 4: tenancy and domains)
- `proxy.ts` (I/O only) → `lib/tenancy/host.ts` (`classifyHost` incl. preview hosts, site param `~slug`, `matchPathFallback`, `withBasePath`) → `lib/tenancy/resolve.ts` (LRU over `lib/db/platform.ts`) → `lib/tenancy/route.ts` (`decideSiteRoute`, pure) · `lib/tenancy/unavailable.ts` (503 page) · `lib/tenancy/ttl-cache.ts`.
- Isolation: `lib/db/tenant.ts` (`forSite`, `TenantDb`) + `lib/db/tenant-scope.ts` (pure scoping rules, relation lists checked against `schema.prisma` by a unit test) · `tests/db/tenant-isolation.test.ts`.
- Domains: `lib/domains/{types,names,dns-provider,vercel-provider,index,service}.ts` · `lib/validation/domain.ts` · `lib/actions/domain.ts` · dashboard page `app/dashboard/sites/[siteId]/domain`.
- Publish: `lib/actions/publish.ts` (Publish button on the dashboard site list) · `lib/auth/access.ts` · `components/dashboard/action-form.tsx`.
- Per-site 404: `app/sites/[site]/[locale]/not-found.tsx` (reads `next/root-params`) + `[...rest]/page.tsx`. `SiteContext` gained `basePath`, `hrefIn`, `unprefixedHref`, `localeNotFound`.
- Local checks: `curl -H "Host: kavindu-maths.localhost:3000" http://localhost:3000/` and so on; a custom domain can be tried by setting `customDomain`/`domainStatus` in the DB and sending `Host: <domain>` (the proxy cache keeps the old answer for up to 30 s).

## Layout (phase 5: SEO and sharing)
- `lib/seo/`: `text.ts` (plain/clip/tidy/levelLabel/shortHash) · `metadata.ts` (`buildMetadata`, `pageTitle`, `pageDescription`, `shareImageUrl`, `canonicalLocale`) · `jsonld.ts` (`buildJsonLd`, `serializeJsonLd`) · `nap.ts` · `files.ts` (robots/sitemap/llms builders) · `responses.ts`. `components/site/json-ld.tsx`.
- `lib/content/site-context.ts`: pure `buildSiteContext()` (unit-testable) + `loadSiteContext()`; context gained `origin`, `indexable`, `url()`, `urlIn()`.
- Route handlers: `app/sites/[site]/{robots.txt,sitemap.xml,llms.txt}` · `app/sites/[site]/[locale]/og` · `.../posts/[slug]/og` · `app/platform/{robots.txt,sitemap.xml}` · `app/dashboard/robots.txt`. `sitePath()` maps the root files; `matchDetailPath` / `siteNotFoundPath` + `hasDetailSlug` (resolve.ts) give unknown slugs a real 404.
- Share images: `lib/og/{fonts,model,render,cached}.ts` + `assets/og-fonts/` (OFL licences inside). `next.config.ts` traces the fonts into the `/og` functions.
- next/image: AVIF/WebP, `qualities: [75]`, i.ytimg.com + R2 remote patterns; hero portrait and post cover use `preload` (`priority` is deprecated); YouTube thumbnails via `getImageProps` (`components/site/video-thumb.ts`).
- Budgets: `lighthouserc.cjs` · `scripts/js-budget.mjs` · `.github/workflows/ci.yml` (Postgres service → migrate → seed → lint/typecheck/tests → build → start → JS budget → LHCI).

## Layout (phase 6: dashboard)
- Pages: `app/dashboard/{page,new,admin,sign-in,sign-up}` · `app/dashboard/sites/[siteId]/layout.tsx` (header + Publish, nav, live preview on xl) + one folder per editor: overview `page.tsx`, `leads` (+ `export/route.ts`), `profile`, `classes`, `results`, `testimonials`, `resources`, `posts` (+ `[postId]`, `new` creates), `videos`, `gallery`, `faq`, `sections`, `theme`, `details`, `contact`, `seo`, `texts`, `domain`, `preview/route.ts`.
- Server: `lib/dashboard/{server,queries,collections,preview,form-values,action-result,slug,csv}.ts` · actions `lib/actions/{settings,collections,posts,site,onboarding,admin}.ts` (each calls `editorContext`/`requireAdmin`, parses with the shared schema, then `afterEdit` = audit + `updateTag` + `refresh()`).
- Client: `components/ui/*` (shadcn-style, dashboard only) · `components/dashboard/form/*` (`useEditorForm`, fields, `LocalizedField` with language tabs + "Copy from …", `ImageField` crop/upload, `RichTextField` Tiptap) · `collection-editor.tsx` + `sortable-list.tsx` (dnd-kit) · `editors/*` · `onboarding-wizard.tsx` · `preview-pane.tsx` · `publish-bar.tsx` · `top-bar.tsx` · `admin-site-actions.tsx`.
- Media: `app/api/sites/[siteId]/assets` (upload) · `app/media/[...key]` (local driver files) · `lib/media/{uses,process,browser}.ts` · `lib/storage/provider.ts`.
- Preview: `app/api/preview/route.ts` · `lib/preview/token.ts` · `lib/content/preview.ts`.
- `lib/auth/guard.ts` (proxy sign-in redirect) · `lib/validation/{dashboard,auth}.ts`.
- Dev: run the dev server on another port if 3000 is busy, with the matching domain: `PLATFORM_DOMAIN=localhost:3100 npx next dev -p 3100`.

## Layout (phase 7: LMS integration and plans)
- Endpoints: `app/api/provision/route.ts` · `app/api/lms/webhook/route.ts` (both via `lib/lms/signed-request.ts`: size limit, signature, nonce, JSON).
- `lib/lms/`: `types.ts` (`LmsAdapter`, `LmsClass`) · `index.ts` (`lms()` by `LMS_DRIVER`) · `mock.ts` · `http.ts` · `links-core.ts` · `links.ts` · `signature.ts` · `map.ts` (`classFromLms`, `liveUpdateFromLms`) · `sync.ts` (`applyLmsClasses`, `fetchLmsClasses`) · `provision.ts` · `webhook.ts`. `lib/validation/lms.ts`.
- Sign-in: `lib/auth/lms-login-plugin.ts` (POST `/api/auth/lms-login`) · `lib/auth/lms-login.ts` (`createLmsLoginLink`) · `lib/auth/next-path.ts` · `app/dashboard/welcome` + `components/dashboard/welcome-sign-in.tsx`.
- Plans: `lib/plans.ts` (`PLANS`, `themeAllowed`, `publishablePreset`, `planFor`) · `lib/payments/index.ts` · `components/dashboard/upgrade-note.tsx`. Theme editor locks Pro presets; `saveTheme`/onboarding refuse them; publish clamps.
- Classes: `lib/actions/lms.ts` (`syncClassesFromLms`) + `components/dashboard/lms-sync-button.tsx`.
- Resource gate: `components/site/islands/resource-gate.tsx` · `requestResource` in `lib/actions/enquiry.ts` · `findGatedResource`/`createDownloadLead` in `lib/db/leads.ts` · `gate.*` copy keys. Both public forms now keep typed values after an error (`FormValues`).
- Analytics: `lib/analytics/{page-view,report}.ts` · `recordPageView` in `lib/db/platform.ts` · `countView` in `proxy.ts` · `app/dashboard/sites/[siteId]/analytics`. Migration `page_views`.
- Tests: `tests/unit/lms.test.ts` · `tests/db/lms.test.ts` (sync, nonces, page views, gate).
- Try it locally: set `LMS_HMAC_SECRET` (≥ 32 chars), sign a body with `signLmsRequest` from `lib/lms/signature.ts` and POST it to `/api/provision`; open the returned `loginUrl` within 10 minutes.

## Known follow-ups
- Pending custom domains are re-checked only when the teacher presses "Check now". A scheduled re-check (Vercel Schedules) belongs with the cron work in phase 7/8.
- The proxy's host cache is per instance; a suspension or domain change reaches other instances within 30 s. Upgrade path: Vercel Runtime Cache.
- Dashboard on preview deployments isn't routed (auth cookies are scoped to `app.PLATFORM_DOMAIN`); previews serve marketing + `/s/{slug}` only.
- No demo site has videos or gallery images yet, so those sections were only checked by typecheck and unit tests (the dashboard can now add them).
- Phase 6 follow-ups: no Playwright/axe e2e for the dashboard yet (checked by hand in Chrome); the Tiptap link button uses `window.prompt`; deleting an item doesn't delete its uploaded file (orphaned assets need a cleanup job); no optimistic concurrency between two editors on the same site (last save wins); the leads inbox shows the newest 200 (the CSV has everything); sites can't be deleted from the dashboard yet; subject presets in Sinhala/Tamil need the D20 review.
- The CI workflow hasn't run on GitHub yet (no remote); every step was run locally.
- The Sinhala/Tamil SEO title and description templates (`seo.*`, `level.*` copy keys) need the D20 native-speaker review.
- Events in JSON-LD are filtered against the publish date, so a start date that passes stays in the markup until the next publish (phase 7 cron can re-publish or revalidate).
- The Sinhala demo has CLS ≈ 0.07 from the Sinhala web-font swap (under the 0.1 budget). Tighter fallback metrics for the Sinhala faces would bring it down.
- Share-image text is drawn per request on a cache miss (~60–110 ms); the first share after a publish pays it.
- Phase 7: `HttpLmsAdapter.listClasses` waits for the LMS API (and its key env var, e.g. `LMS_API_KEY`); provision then imports real classes. The LMS team needs the signing spec (docs/architecture.md §8).
- Page views are one Postgres upsert per view from the proxy. Fine at launch scale; if traffic grows, batch them (Vercel Queues or an in-memory buffer) or move to a hosted counter. Old rows are never pruned yet (keep ~13 months?).
- A webhook `plan.changed` revalidates with `'max'` (stale-while-revalidate): the first visitor after a change may see the old page; the gate action re-checks the live plan, so nothing leaks.
- Downgrading Pro → Basic keeps the published Pro theme and no footer credit until the next publish (D52). A scheduled re-publish could close that gap.
- The analytics bot filter is a user-agent list; Vercel BotID/firewall in phase 8 would be stronger.

## Phase log
- **Phase 0 (2026-12-05)**: architecture proposed in `docs/architecture.md`; decisions D1–D5 taken, D6–D9 awaiting approval. No app code yet.
- **Phase 1 (2026-12-05)**: scaffold. Prisma schema + 2 migrations, Docker Postgres, zod env, Better Auth (email/password, Google-ready, admin plugin), host proxy for platform/app hosts, sign-in/up + dashboard site list, branded 404, idempotent seed (2 fictional teachers: 6 + 4 classes, plus a super-admin), 58 unit tests. Deps added: prisma, @prisma/client, @prisma/adapter-pg, pg, better-auth, zod, tsx, vitest, @types/pg; @types/node bumped to ^24.
- **Phase 2 (2026-12-05)**: design system. 4 presets × 3 colourways from the Claude Design tokens, custom colourways, AA-guaranteed accent overrides, 4 font pairs with Sinhala/Tamil faces via next/font, `app/site.css` token utilities, Sinhala/Tamil metrics, 14 site components, per-site copy overrides (`copyOverrides` migration), `/dev/themes` gallery. `kavindu-maths` demo made English only; Ruhuna campus in the seed. 106 unit tests. No new dependencies.
- **Phase 4 (2026-12-07)**: multi-tenancy and domains. DB-backed host resolution with LRU, canonical redirects (subdomain → custom domain, www/apex twin), suspended-site 503 page, `/s/{slug}` fallback for previews/dev, per-site themed 404 + catch-all, custom-domain flow (Vercel + DNS drivers, DNS instructions, check, remove, Pro/owner gating, audit), Publish button → `updateTag('site:{id}')`, `forSite` tenant extension with all per-site queries moved onto it and a Postgres isolation test (14 cases). Fixed: builds failed without a database (detail-page params). Renamed Aries Technologies → Tecla Laboratories. 216 unit + 14 db tests. No new dependencies.
- **Phase 5 (2026-12-07)**: SEO and sharing. Localised title/description templates, canonical + hreflang + x-default, Open Graph/Twitter, robots noindex rules (demo, mirror, dashboard, previews), per-host robots.txt/sitemap.xml/llms.txt, one JSON-LD @graph per page (Person, EducationalOrganization+LocalBusiness with footer-matching NAP, Course ItemList, Event, VideoObject, FAQPage, Article, BreadcrumbList; no ratings), share images with sharp in the site theme for en/si/ta, real 404 for unknown detail slugs, next/image AVIF/WebP + `preload` portrait, Lighthouse CI + JS budget + GitHub Actions workflow. Lighthouse (mobile, 3 runs): every page 98–100 in all categories, LCP 0.9–1.7 s, CLS ≤ 0.08, TBT ≤ 110 ms. Fixed: hero fade delaying LCP, Geist preloaded on teacher sites. 241 unit + 14 db tests. Deps added: `sharp` 0.35.6 (approved), `@lhci/cli` 0.16.1 (dev, on the approved list).
- **Phase 6 (2026-12-07)**: teacher dashboard. Onboarding wizard (5 steps → draft site with generated headline → portrait → publish), editors for every section (profile/hero/about/stats, classes + venues, results with consent, testimonials, resources with PDF upload, posts, videos with uploadDate, gallery, FAQ, sections order/toggles, theme with AA warnings, details & languages, contact, SEO with Google preview, site texts), drag-to-reorder, language tabs with "Copy from", crop + compress uploads, Tiptap post editor with scheduling, live draft preview iframe (partitioned cookies) + Publish, leads inbox + CSV export, checklist card with share buttons, super-admin (search, suspend, plan, impersonate), sign-in/up rebuilt, proxy 307 for signed-out visits, domain screen restyled. Fixed: first publish of a DRAFT site used a forbidden `Site.updateMany`; dnd-kit hydration ids. 267 unit + 14 db tests. Deps added (approved list): react-hook-form, @hookform/resolvers, @tiptap/react/starter-kit/pm/extensions, @dnd-kit/core/sortable/utilities, react-easy-crop, @aws-sdk/client-s3, radix-ui, lucide-react, class-variance-authority, clsx, tailwind-merge.
- **Phase 3 (2026-12-05)**: public one-page site. Snapshot publish (`SiteSnapshot`) with live seats/posts overlays and cache tags, 13 server-rendered sections in configurable order, sticky header + mobile action bar, 3 client islands (class filters/timetable, YouTube lite, enquiry form with honeypot + Postgres rate limit), post/class/resource detail pages, locale URL scheme (D21), seed publishes both demo sites with design-board section titles for kavindu-maths. 131 unit tests. No new dependencies.
- **Phase 7 (2026-12-07)**: LMS integration and plans. `LmsAdapter` (mock + http links), HMAC-signed `POST /api/provision` (idempotent: user + DRAFT site + imported classes + one-click login link) and `POST /api/lms/webhook` (seats/status/removal/plan, per-event results, revalidation), replay protection via `WebhookEvent`, `/welcome` one-time sign-in (Better Auth plugin), "Sync from LMS" on Classes, plans config enforced (theme lock + publish clamp, footer credit, domain gate, live resource gate, analytics), `PaymentProvider` stub linking to LMS billing, Pro "get it free" resource form with download leads, cookie-free page-view analytics in the proxy + dashboard Analytics page. Fixed: public forms lost typed values after a validation error (React 19 form reset). 290 unit + 18 db tests. No new dependencies.
