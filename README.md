# TutorSites (working name)

Tecla Laboratories' multi-tenant platform that gives every tuition teacher a fast, SEO-friendly one-page website in English, Sinhala and Tamil. Teachers edit it from a dashboard, or have it created for them by our LMS.

- **Teacher sites** (`{slug}.PLATFORM_DOMAIN` or the teacher's own domain):
  - a server-rendered one-page site with classes, results, resources, posts and an enquiry form;
  - four themes;
  - JSON-LD, share images and a privacy notice.
- **Dashboard** (`app.PLATFORM_DOMAIN`):
  - onboarding and an editor for every section, with a live draft preview and Publish;
  - an enquiries inbox with CSV export;
  - custom domains, analytics (Pro) and an activity log;
  - super-admin tools.
- **LMS integration**:
  - HMAC-signed provisioning with one-click sign-in;
  - webhooks for seats, class status and plan.

Docs:
- [`docs/architecture.md`](docs/architecture.md): architecture, schema, caching and tenancy.
- [`CLAUDE.md`](CLAUDE.md): conventions, decisions and phase log.
- [`DEPLOY.md`](DEPLOY.md): Vercel and VPS setup, backups and the launch checklist.

## Stack

- Next.js 16.5 (App Router, Cache Components), React 19.3, TypeScript strict.
- Tailwind CSS 4 with CSS-variable themes; shadcn/ui in the dashboard only.
- PostgreSQL (Supabase in production) with Prisma 7.
- Better Auth.
- Cloudflare R2 for uploads; sharp for images and share cards.
- Zod for validation.
- Vitest and Playwright with axe-core.

## Local development

Requires Node 26 and Docker.

```bash
cp .env.example .env          # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
npm install                   # also generates the Prisma client
npm run db:up                 # Postgres 17 on localhost:5434
npx prisma migrate dev        # apply migrations
npm run db:seed               # two FICTIONAL demo teachers + a demo super-admin
npm run dev
```

| URL | What |
|---|---|
| http://localhost:3000 | Marketing page |
| http://app.localhost:3000 | Teacher dashboard (sign in / sign up) |
| http://kavindu-maths.localhost:3000 | Demo site, English |
| http://dilani-scholarship.localhost:3000 | Demo site, Sinhala |
| http://localhost:3000/dev/themes | Theme gallery (dev only) |

`*.localhost` resolves to your machine in Chrome, Firefox and curl, so no hosts file is needed.

If port 3000 is busy, run on another port with the matching domain:

```bash
PLATFORM_DOMAIN=localhost:3100 npx next dev -p 3100
```

Demo accounts (dev only):
- `admin.demo@example.com` (super-admin);
- `kavindu.demo@example.com`;
- `dilani.demo@example.com`.

Their password is `SEED_DEMO_PASSWORD` in `.env`. All demo people, results and contact details are fictional.

## Tests and checks

```bash
npm run check      # lint + typecheck + unit tests + database tests (needs npm run db:up)
npm run build
npm run e2e        # production build for localhost:3100, then the Playwright suite
```

The end-to-end suite (`tests/e2e`) starts `next start -p 3100` itself. It covers:

- host routing and security headers;
- the provisioning API;
- publish and cache invalidation;
- the language switch;
- the enquiry form;
- the custom-domain redirect;
- tenant isolation;
- axe (WCAG 2.1 AA) on all four themes.

It needs the database up and seeded. Everything it creates uses the `e2e-` prefix and is deleted afterwards. If a server is already on port 3100 it is reused, so build first or stop it.

Performance budgets need a production server with the seed loaded:

```bash
npm run budget:js   # our own JS vs framework JS per public page
npm run lhci        # Lighthouse CI, 3 mobile runs per URL
```

CI (`.github/workflows/ci.yml`) runs all of the above against a Postgres service.

## Environment

Every variable is documented in [`.env.example`](.env.example) and validated at startup by `lib/env.ts`. Production requirements are listed in [`DEPLOY.md`](DEPLOY.md#13-project).

## Project layout

| Path | What |
|---|---|
| `proxy.ts` | Host routing, redirects, security headers, page-view counting |
| `app/platform` | Marketing pages |
| `app/dashboard` | Dashboard |
| `app/sites/[site]/[locale]` | Teacher sites |
| `app/api` | Uploads, preview, provisioning, LMS webhook, maintenance job, TLS check |
| `lib/` | Domain logic: `db` (tenant-scoped data access), `content`, `theme`, `i18n`, `seo`, `tenancy`, `domains`, `lms`, `security`, `monitoring`, `legal` |
| `components/site` | Teacher-site components (server-first; `islands/` is the only client JS) |
| `components/dashboard`, `components/ui` | Dashboard |
| `prisma/` | Schema, migrations, fictional seed data |
| `tests/unit`, `tests/db`, `tests/e2e` | Vitest unit tests, Postgres tests, Playwright |
