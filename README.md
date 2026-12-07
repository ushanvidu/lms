# TutorSites (working name)

Tecla Laboratories' multi-tenant platform that gives every tuition teacher a premium, SEO-friendly
one-page website. Architecture: [`docs/architecture.md`](docs/architecture.md). Conventions and
decisions: [`CLAUDE.md`](CLAUDE.md).

## Local development

Requires Node 24+ and Docker.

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
| http://kavindu-maths.localhost:3000 | Teacher site (phase 3) |

Demo accounts (password `demo-password-123`, set by `SEED_DEMO_PASSWORD`):
`admin.demo@example.com` (super-admin), `kavindu.demo@example.com`, `dilani.demo@example.com`.
All demo people, results and contact details are fictional.

## Checks

```bash
npm run check   # lint + typecheck + unit tests
npm run build
```

Deployment notes (Vercel + Supabase, wildcard domains) arrive in `DEPLOY.md` in phase 8.
# lms
# lms
