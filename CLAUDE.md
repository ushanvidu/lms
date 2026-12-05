@AGENTS.md

# TutorSites (working name) — Aries Technologies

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
| D4 | LMS = **MockLmsAdapter** for now; `HttpLmsAdapter` once the API is shared. Billing stays in the LMS; `PaymentProvider` is a stub. | decided |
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
| D25 | Public-page JS budget: the islands add ~9 KB gz, but the React 19 + Next 16 App Router runtime alone is ~133 KB gz (gzip -9), so "< 100 KB" can't be met as written. Phase 5 decides: budget our own JS, or measure brotli/transfer size. | open |

## Conventions
- **Server-first**: Server Components by default. Client JS on public sites only for class filters, carousel, language menu and forms. Public-page JS budget is < 100 KB gzipped.
- **No `any`.** Small, typed components. Zod schemas in `lib/validation/` are shared by forms and server actions.
- **Every tenant query goes through `forSite(siteId)`** (`lib/db/tenant.ts`). Never import the raw Prisma client outside `lib/db`.
- Every visitor-facing string is localised, either through the dictionaries (`lib/i18n/dict`) or a `{ en, si, ta }` field.
- Public HTML contains every word and number (counters animate *from* the real number). Exactly one `<h1>`, semantic landmarks, respect `prefers-reduced-motion`, no layout shift, and empty sections hide themselves.
- Cache tags: `site:{id}`, `site:{id}:posts`, `site:{id}:seats`. Server Actions call `updateTag`; Route Handlers and cron call `revalidateTag(tag, 'max')`.
- **Never invent real teacher results or testimonials.** Seed data is clearly marked fictional. Student photos render only when `consentGiven`.
- Theme tokens live in `lib/theme/presets/*`, are exposed as `--tp-*` CSS variables and mapped to Tailwind utilities in `app/globals.css`.

## Commands
- First run: `cp .env.example .env` (set `BETTER_AUTH_SECRET`), `npm install`, `npm run db:up`, `npx prisma migrate dev`, `npm run db:seed`, `npm run dev`
- Dev hosts: http://localhost:3000 (marketing) · http://app.localhost:3000 (dashboard) · http://{slug}.localhost:3000 (sites, phase 3)
- `npm run check` = lint + typecheck (`next typegen && tsc --noEmit`) + unit tests (Vitest). Run it at the end of every phase.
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

## Known follow-ups
- A signed-out visit to the dashboard redirects after the static shell streams (HTTP 200 + client redirect). Phase 6 adds an optimistic cookie check in `proxy.ts` for a real 307.
- Phase-1 sign-in/up forms are plain; phase 6 rebuilds the dashboard with shadcn/ui + React Hook Form.
- Suspended or unpublished sites return 404 until phase 4 adds the "site unavailable" page; custom domains and the `/s/{slug}` fallback are phase 4.
- No demo site has videos or gallery images yet, so those sections were only checked by typecheck and unit tests.
- SEO metadata is minimal (title/description); JSON-LD, OG images, sitemap and budgets are phase 5.

## Phase log
- **Phase 0 (2026-12-05)**: architecture proposed in `docs/architecture.md`; decisions D1–D5 taken, D6–D9 awaiting approval. No app code yet.
- **Phase 1 (2026-12-05)**: scaffold. Prisma schema + 2 migrations, Docker Postgres, zod env, Better Auth (email/password, Google-ready, admin plugin), host proxy for platform/app hosts, sign-in/up + dashboard site list, branded 404, idempotent seed (2 fictional teachers: 6 + 4 classes, plus a super-admin), 58 unit tests. Deps added: prisma, @prisma/client, @prisma/adapter-pg, pg, better-auth, zod, tsx, vitest, @types/pg; @types/node bumped to ^24.
- **Phase 2 (2026-12-05)**: design system. 4 presets × 3 colourways from the Claude Design tokens, custom colourways, AA-guaranteed accent overrides, 4 font pairs with Sinhala/Tamil faces via next/font, `app/site.css` token utilities, Sinhala/Tamil metrics, 14 site components, per-site copy overrides (`copyOverrides` migration), `/dev/themes` gallery. `kavindu-maths` demo made English only; Ruhuna campus in the seed. 106 unit tests. No new dependencies.
- **Phase 3 (2026-12-05)**: public one-page site. Snapshot publish (`SiteSnapshot`) with live seats/posts overlays and cache tags, 13 server-rendered sections in configurable order, sticky header + mobile action bar, 3 client islands (class filters/timetable, YouTube lite, enquiry form with honeypot + Postgres rate limit), post/class/resource detail pages, locale URL scheme (D21), seed publishes both demo sites with design-board section titles for kavindu-maths. 131 unit tests. No new dependencies.
