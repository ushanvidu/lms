# Deploying TutorSites

Two supported setups:

1. **Vercel + Supabase + Cloudflare R2** (recommended, decision D1).
2. **A VPS** (Node 26 + Caddy + Postgres), for hosting outside Vercel.

Throughout this guide, `tutorsites.lk` stands for the real platform domain. That domain hasn't been chosen yet (decision D5). Every hostname comes from `PLATFORM_DOMAIN`:

| Host | Serves |
|---|---|
| `tutorsites.lk` | Marketing page, `/privacy` |
| `app.tutorsites.lk` | Teacher dashboard and super-admin |
| `{slug}.tutorsites.lk` | Teacher sites |
| `teacher-own-domain.lk` | Teacher sites on a verified custom domain (Pro) |

The app routes all of them itself (`proxy.ts`), so every host must reach the **same** deployment.

---

## 1. Vercel

### 1.1 Database

**Current setup:** Prisma Postgres from the Vercel Marketplace, in Singapore (D2). The integration sets `DATABASE_URL` and `DATABASE_URL_POOLED`, and each production build runs `prisma migrate deploy` (`vercel-build` in `package.json`). Preview deployments share the database and never migrate it. Functions run in `sin1` (`vercel.json`).

The steps below are the Supabase alternative.

1. Create a Supabase project in a region close to Sri Lanka, such as Mumbai (`ap-south-1`) or Singapore. Only the database is used: no Supabase Auth or Storage.
2. Get two connection strings:
   - `DATABASE_URL` is the **transaction pooler** (port 6543) with `?pgbouncer=true` appended. The app uses it at runtime.
   - `DIRECT_URL` is the **direct connection** (port 5432). Migrations use it.
3. Apply the migrations from your machine or CI. Never seed production:

   ```bash
   DATABASE_URL="<direct url>" DIRECT_URL="<direct url>" npx prisma migrate deploy
   ```

4. Create the first super-admin:
   - Sign up normally on `app.tutorsites.lk/sign-up`.
   - Then, in the Supabase SQL editor, run `UPDATE "User" SET role = 'admin' WHERE email = '<you>';`.

### 1.2 File storage: Cloudflare R2

Set up a bucket for uploads (portraits, gallery, PDFs):

1. Create the bucket and an API token with **Object Read & Write** on that bucket only.
2. Give the bucket a public URL: a custom domain such as `media.tutorsites.lk`, or the `r2.dev` URL.
3. Turn on **object versioning** if your plan has it. It makes accidental deletes recoverable (see Backups).
4. Set the environment variables:
   - `STORAGE_DRIVER=r2`
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
   - `R2_PUBLIC_URL`: the public URL from step 2, without a trailing slash.

The content-security policy allows images from `R2_PUBLIC_URL`'s origin automatically.

### 1.3 Project

1. Import the repository into Vercel. The framework is detected as Next.js, and the Node version comes from `package.json` (26).
2. Add every variable from `.env.example` under **Settings → Environment Variables**. The ones that matter in production:

| Variable | Production value |
|---|---|
| `PLATFORM_DOMAIN` | `tutorsites.lk` (no scheme). The build refuses `localhost` in production. |
| `DATABASE_URL` / `DIRECT_URL` | From step 1.1 |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32`. Keep it stable: changing it signs everyone out. |
| `GOOGLE_CLIENT_ID` / `_SECRET` | Optional. Redirect URI: `https://app.tutorsites.lk/api/auth/callback/google` |
| `STORAGE_DRIVER` + `R2_*` | From step 1.2 |
| `DOMAIN_DRIVER` | `vercel` |
| `DOMAINS_VERCEL_TOKEN` | A Vercel access token scoped to the team that owns the project |
| `DOMAINS_VERCEL_PROJECT_ID` | Project → Settings → General → Project ID |
| `DOMAINS_VERCEL_TEAM_ID` | The team id, for a team project |
| `LMS_DRIVER`, `LMS_BASE_URL`, `LMS_HMAC_SECRET` | See section 3 |
| `TURNSTILE_SITE_KEY` / `_SECRET_KEY` | See 1.6 |
| `SUPPORT_EMAIL` | Required in production. Shown on the privacy policy. |
| `CRON_SECRET` | Required in production. `openssl rand -hex 24` |
| `ERROR_WEBHOOK_URL` | Optional. See 1.8. |

Leave `ENABLE_DEV_PAGES` and `ENABLE_PATH_FALLBACK` empty in production.

### 1.4 Wildcard domain

Teacher subdomains need a wildcard domain on the project. **Vercel only issues wildcard certificates when Vercel runs the domain's DNS**, so:

1. Point the domain's nameservers to Vercel (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`) at the registrar. Before switching, copy across any existing records, especially MX and email TXT records.
2. Under **Project → Settings → Domains**, add:
   - `tutorsites.lk`
   - `www.tutorsites.lk` (redirect to the apex)
   - `app.tutorsites.lk`
   - `*.tutorsites.lk`
3. Check:
   - `https://tutorsites.lk` shows the marketing page.
   - `https://app.tutorsites.lk` shows the sign-in page.
   - `https://<slug>.tutorsites.lk` shows a published site.

   An unknown slug gives the branded 404.

The proxy also recognises `*.vercel.app` preview URLs. Previews serve the marketing page and every site under `/s/{slug}` (D9, D27). The dashboard isn't routed on previews, because auth cookies are scoped to `app.PLATFORM_DOMAIN`.

### 1.5 Teachers' custom domains

On a Pro plan, the domain owner connects it under **Dashboard → Domain**. With `DOMAIN_DRIVER=vercel`:

1. The app adds the domain and its `www`/apex twin to the Vercel project through the API.
2. The teacher sees the exact DNS records Vercel asks for: an A record for an apex, a CNAME for a subdomain, and a TXT record if the domain is already used on another Vercel account.
3. **Check now** asks Vercel again. The maintenance job (1.7) also re-checks pending domains every 15 minutes, oldest first, 20 per run.
4. Once the domain is verified:
   - the subdomain **301**s to it;
   - canonical, hreflang and sitemap URLs use it;
   - Vercel issues the certificate.
5. Removing the domain in the dashboard removes it from the project.

The token in `DOMAINS_VERCEL_TOKEN` can change domains on that project. Keep it in production only, and rotate it if it leaks.

### 1.6 Cloudflare Turnstile (spam protection on public forms)

1. Cloudflare dashboard → **Turnstile → Add widget**. Hostname: `tutorsites.lk` (this covers its subdomains). Mode: **Managed**.
2. Set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.
3. On **custom domains**, the widget only works for hostnames listed on the widget.
   - By default those sites fall back to the honeypot and rate limits.
   - Set `TURNSTILE_CUSTOM_DOMAINS=1` only if the widget allows any hostname (Enterprise), or once you list each custom domain on it.

The widget script loads only when a visitor starts filling in a form, so pages that aren't used for an enquiry stay free of it. If Cloudflare can't be reached, submissions are accepted and the outage is reported (D57).

### 1.7 Maintenance job (Vercel Schedules)

`vercel.json` declares the `maintenance` schedule: every 15 minutes, `GET /api/cron/maintenance`. Vercel sends `Authorization: Bearer $CRON_SECRET`, and the route refuses anything else. Each run:

- refreshes sites whose scheduled posts became due;
- re-checks pending custom domains;
- deletes expired rate-limit windows, LMS nonces, sign-in tokens and sessions, and page-view rows older than 400 days.

Static schedules are active in production only. To run the job by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://tutorsites.lk/api/cron/maintenance
```

On the Hobby plan, schedules get a 15-minute jitter window (leave `jitter` out of `vercel.json`, or the deploy is refused). The schedule works there, but posts may appear up to about 30 minutes late.

### 1.8 Error monitoring

Every server error is handled the same way:

- Sources: `onRequestError` in `instrumentation.ts`, failing Server Actions, the proxy, the LMS endpoints and uploads.
- Output: written as one JSON line to stderr, which shows in Vercel **Logs**.
- Redaction: phone numbers and emails are masked, query strings dropped, and token, secret and password values hidden.

Optionally, set `ERROR_WEBHOOK_URL` (https) to receive each report as a JSON POST, for example to a Slack or Discord incoming webhook. To use Sentry or similar later, replace the body of `reportError()` in `lib/monitoring/report.ts`. That is the only call site.

### 1.9 Security headers

Headers are set in `proxy.ts` per host type (`lib/security/headers.ts`):

- CSP with `frame-ancestors`;
- HSTS (2 years + subdomains on our hosts, 1 year on custom domains);
- COOP, nosniff, `Referrer-Policy` and `Permissions-Policy`.

`next.config.ts` adds the basic headers to `/api`, `/media` and `/_next`.

Scripts are allowed `'unsafe-inline'`, because pages are prerendered and cached, so a per-request nonce can't be used (D56). Check after the first deploy:

```bash
curl -sI https://tutorsites.lk | grep -i -E "content-security|strict-transport"
```

Submit the domain to the HSTS preload list only once every subdomain is served over HTTPS for good. Preloading is hard to undo.

### 1.10 Vercel Firewall (recommended)

The app has its own rate limits in Postgres, covering sign-in, sign-up, forms, uploads, publish and exports. Vercel's firewall stops floods before they cost a function call. Add these:

- A rate-limit rule on `POST` to `/api/auth/*`, `/api/provision` and `/api/lms/webhook`.
- **Bot protection** in challenge mode for the dashboard host.

---

## 2. VPS alternative

This is for hosting on your own server: one Linux machine running Node 26, Postgres 17 (local or managed) and Caddy for TLS. It suits a few thousand sites. Scaling out needs a shared cache; see the follow-ups in CLAUDE.md.

### 2.1 App

```bash
git clone <repo> /srv/tutorsites && cd /srv/tutorsites
cp .env.example .env    # fill in as in 1.3, with DOMAIN_DRIVER=dns
npm ci
npx prisma migrate deploy
npm run build
```

`.env` differences from Vercel:

| Variable | VPS value |
|---|---|
| `DOMAIN_DRIVER` | `dns` |
| `DOMAIN_TARGET_IPV4` | The server's public IPv4. Teachers point an A record here. |
| `DOMAIN_TARGET_CNAME` | Optional: `sites.tutorsites.lk`, for subdomain custom domains |
| `STORAGE_DRIVER` | `r2` (recommended), or `local` with a backed-up `.uploads/` directory |

With the `dns` driver, ownership of a custom domain is proven with a TXT record: `_tutorsites-challenge.{domain}` = `tutorsites-verify={token}`. The dashboard shows the exact values.

The systemd unit `/etc/systemd/system/tutorsites.service`:

```ini
[Unit]
Description=TutorSites
After=network.target

[Service]
WorkingDirectory=/srv/tutorsites
EnvironmentFile=/srv/tutorsites/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/npx next start -p 3000 -H 127.0.0.1
Restart=always
User=tutorsites

[Install]
WantedBy=multi-user.target
```

The app must listen on the port that `PLATFORM_DOMAIN` implies. In production that's the default port behind Caddy, so set `PLATFORM_DOMAIN=tutorsites.lk` and let Caddy forward to `127.0.0.1:3000`.

### 2.2 Caddy (TLS for every host, including teachers' domains)

Caddy's **on-demand TLS** issues a certificate the first time a host is visited. It first asks the app whether that host is allowed:

```caddyfile
{
	on_demand_tls {
		ask http://127.0.0.1:3000/api/tls/ask
	}
}

https:// {
	tls {
		on_demand
	}
	reverse_proxy 127.0.0.1:3000
}
```

`/api/tls/ask` answers only to calls from the machine itself, and only with `DOMAIN_DRIVER=dns`. It allows:

- the platform host, `app.` and `www.`;
- `{slug}.` for existing sites;
- registered custom domains and their `www`/apex twin.

Everything else is refused, so random hostnames can't make Caddy request certificates.

DNS for the platform domain: A records for `tutorsites.lk` and `*.tutorsites.lk` pointing to the server. With on-demand TLS you need no wildcard certificate and no DNS API.

### 2.3 Maintenance job

Add a cron entry for the app user (`crontab -e`):

```cron
*/15 * * * * curl -fsS -H "Authorization: Bearer $(grep ^CRON_SECRET= /srv/tutorsites/.env | cut -d= -f2-)" http://127.0.0.1:3000/api/cron/maintenance > /dev/null
```

### 2.4 Updates

```bash
git pull && npm ci && npx prisma migrate deploy && npm run build && sudo systemctl restart tutorsites
```

The in-process caches (host lookup and page cache) start empty after a restart. The first visits are slower, and nothing else changes.

---

## 3. LMS integration

1. Generate the shared secret with `openssl rand -hex 32`. Set it as `LMS_HMAC_SECRET` on both sides.
2. Give the LMS team the signing spec in `docs/architecture.md` §8 and the two endpoints:
   - `POST https://tutorsites.lk/api/provision`: create a teacher and get a one-time login link.
   - `POST https://tutorsites.lk/api/lms/webhook`: seats, class status and plan changes.
3. Set `LMS_BASE_URL` to enable:
   - the "LMS login" link on teacher sites;
   - enrol links;
   - the upgrade link (billing stays in the LMS).
4. `LMS_DRIVER=http` once the LMS class API is available (`HttpLmsAdapter.listClasses`).

---

## 4. Backups and recovery

| What | Where | How |
|---|---|---|
| Database | Supabase | Daily backups are included on paid plans; turn on **Point-in-Time Recovery** for minute-level restores. Also take a weekly logical dump you control (below). |
| Uploads | R2 | Object versioning, plus an occasional copy to a second bucket or provider (`rclone sync`). |
| Secrets | Password manager | `BETTER_AUTH_SECRET`, `LMS_HMAC_SECRET`, `CRON_SECRET`, R2 and Vercel tokens. Losing `BETTER_AUTH_SECRET` signs everyone out; losing nothing else is fatal. |

The weekly dump, for example from CI or the VPS:

```bash
pg_dump "$DIRECT_URL" --format=custom --no-owner --file="tutorsites-$(date +%F).dump"
```

Encrypt it and store it outside Supabase. Keep at least 4 weekly dumps.

**Restore drill.** Do this before launch, then every quarter:

1. Restore the latest dump into a scratch database: `pg_restore --no-owner -d "$SCRATCH_URL" tutorsites-*.dump`.
2. Point a local build at it and run `npm run build && npm start`. Open a teacher site and the dashboard.
3. Write down how long it took.

**What a restore loses:** changes since the backup. Published sites come back exactly as published, because the snapshot is in the database. Uploaded files are in R2, so a database restore doesn't need them restored.

**Data deletion requests.** Deleting a site cascades to all its content, leads and page views. Audit-log rows keep the action but lose the site link. Uploaded files must also be removed from R2 (see follow-ups: orphaned assets).

---

## 5. Launch checklist

Tick these before pointing real teachers at the platform.

**Domain and hosting**
- [ ] Choose the platform domain (D5). Set `PLATFORM_DOMAIN` and move its DNS to Vercel (1.4).
- [ ] Add apex, `www`, `app.` and `*.` to the project. HTTPS works on all four.
- [ ] Set every production variable (1.3). The deploy fails fast if `SUPPORT_EMAIL`, `CRON_SECRET` or a real `PLATFORM_DOMAIN` is missing.
- [ ] `DOMAIN_DRIVER=vercel` with a project-scoped token. Test-connect a domain you own, then remove it.
- [ ] Set up the R2 bucket with versioning; `R2_PUBLIC_URL` is served over HTTPS.

**Security**
- [ ] Create the Turnstile widget; set the keys. An enquiry submitted on a subdomain shows the check.
- [ ] Check the response headers (1.9). Decide on HSTS preload; not before every subdomain is HTTPS for good.
- [ ] Add the Vercel Firewall rate-limit rules (1.10).
- [ ] Store the secrets in a password manager. Only the people who deploy can reach the production env.
- [ ] Review `npm audit`:
  - `effect` (pulled in by Prisma) is flagged high, with no fix short of a Prisma downgrade. It isn't reachable from user input; re-check on the next Prisma release.
  - `@lhci/cli` and `glob` are dev-only.

**Data**
- [ ] Turn on Supabase PITR. Run the first `pg_dump` and a restore drill (section 4).
- [ ] Do **not** run the seed in production. The demo sites are marked `isDemo` and `noindex` if they are ever created.
- [ ] Create the first super-admin (1.1).

**Legal and content**
- [ ] Have a lawyer review the privacy policies:
  - the platform one (`app/platform/privacy`);
  - the per-site one (`lib/legal/site-privacy.ts`);
  - the student-photo consent form (`lib/legal/consent.ts`).

  They describe what the code does, written against Sri Lanka's Personal Data Protection Act, but they aren't legal advice.
- [ ] Have a native speaker review the Sinhala and Tamil site strings (D20), the SEO templates, the privacy notice and the consent form.
- [ ] Teachers know that student photos and names appear only with a signed consent form. The dashboard links the printable form in Results.

**Operations**
- [ ] `ERROR_WEBHOOK_URL` goes to a channel someone watches. Trigger a test error and check it arrives.
- [ ] Vercel → Schedules shows `maintenance` running every 15 minutes with 200s.
- [ ] Share the LMS secret and signing spec with the LMS team. Run one provision call end to end with a real (non-demo) test teacher, then delete that teacher.
- [ ] CI is green on GitHub: lint, types, unit, db, build, JS budget, Lighthouse, e2e.
- [ ] Run Lighthouse on a real teacher site over a phone connection. LCP should be under 2.5 s.
