/**
 * Seeds two FICTIONAL demo teachers and a demo super-admin (see prisma/seed/demo-sites.ts),
 * and publishes both sites. Public pages are cached: restart `next dev` (or wait for the cache
 * to expire) to see a re-seed on a page you already opened.
 *
 *   npm run db:seed          (also runs after `prisma migrate reset`)
 *
 * Idempotent: removes the previous demo sites and demo users first, then recreates them.
 * Refuses to run against a non-local PLATFORM_DOMAIN unless SEED_ALLOW_REMOTE=1.
 */
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";
import { DEFAULT_SECTION_ORDER } from "@/lib/content/sections";
import { publishSite } from "@/lib/content/publish";
import { paragraphsToDoc } from "@/lib/rich-text/doc";
import { DEMO_SITES, DEMO_SUPER_ADMIN, type DemoSite, type DemoUser } from "./seed/demo-sites";
import { validateDemoSite } from "./seed/validate";

async function upsertUser(user: DemoUser, passwordHash: string): Promise<string> {
  const id = randomUUID();
  await prisma.user.create({
    data: {
      id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role ?? "user",
      emailVerified: true,
      accounts: {
        create: { id: randomUUID(), providerId: "credential", accountId: id, password: passwordHash },
      },
    },
  });
  return id;
}

async function seedSite(site: DemoSite, passwordHash: string) {
  validateDemoSite(site);

  const ownerId = await upsertUser(site.owner, passwordHash);
  const editorIds = await Promise.all(site.editors.map((e) => upsertUser(e, passwordHash)));

  const created = await prisma.site.create({
    data: {
      slug: site.slug,
      plan: site.plan,
      status: site.status,
      isDemo: true,
      memberships: {
        create: [
          { userId: ownerId, role: "OWNER" },
          ...editorIds.map((userId) => ({ userId, role: "EDITOR" as const })),
        ],
      },
      settings: {
        create: {
          ...site.settings,
          sectionOrder: DEFAULT_SECTION_ORDER,
          enabledSections: DEFAULT_SECTION_ORDER,
        },
      },
      profile: { create: site.profile },
      venues: {
        create: site.venues.map(({ name, address, town, mapUrl }, i) => ({ name, address, town, mapUrl, sortOrder: i })),
      },
      results: {
        create: site.results.map((r, i) => ({ ...r, sortOrder: i, consentGiven: false })),
      },
      testimonials: {
        create: site.testimonials.map((t, i) => ({ ...t, sortOrder: i, consentGiven: true, verified: false })),
      },
      faqs: { create: site.faqs.map((f, i) => ({ ...f, sortOrder: i })) },
      posts: {
        create: site.posts.map((p) => ({
          slug: p.slug,
          kind: p.kind,
          title: p.title,
          excerpt: p.excerpt,
          body: Object.fromEntries(Object.entries(p.body).map(([locale, paragraphs]) => [locale, paragraphsToDoc(paragraphs)])),
          status: "PUBLISHED",
          publishedAt: new Date(p.publishedAt),
          authorId: ownerId,
        })),
      },
      resources: { create: site.resources.map((r, i) => ({ ...r, sortOrder: i })) },
    },
    select: { id: true, venues: { select: { id: true, sortOrder: true } } },
  });

  // Classes reference venues by the seed key; map keys to the ids just created.
  const venueIdByKey = new Map(
    site.venues.map((v, i) => [v.key, created.venues.find((cv) => cv.sortOrder === i)?.id] as const),
  );
  await prisma.class.createMany({
    data: site.classes.map(({ venueKey, startDate, ...c }, i) => ({
      ...c,
      siteId: created.id,
      venueId: venueKey ? (venueIdByKey.get(venueKey) ?? null) : null,
      startDate: startDate ? new Date(`${startDate}T00:00:00+05:30`) : null,
      sortOrder: i,
    })),
  });

  // Publish, so the public site has a snapshot to serve (decision D7).
  const snapshot = await publishSite(created.id, ownerId);

  return { slug: site.slug, owner: site.owner.email, editors: site.editors.map((e) => e.email), classes: site.classes.length, version: snapshot.version };
}

async function main() {
  const e = env();
  const isLocal = e.PLATFORM_DOMAIN.split(":")[0].endsWith("localhost");
  if (!isLocal && process.env.SEED_ALLOW_REMOTE !== "1") {
    throw new Error(`Refusing to seed demo data on ${e.PLATFORM_DOMAIN}. Set SEED_ALLOW_REMOTE=1 to override.`);
  }
  const password = e.SEED_DEMO_PASSWORD ?? "demo-password-123";
  const passwordHash = await hashPassword(password);

  const demoEmails = [DEMO_SUPER_ADMIN, ...DEMO_SITES.flatMap((s) => [s.owner, ...s.editors])].map((u) => u.email);
  const removedSites = await prisma.site.deleteMany({ where: { isDemo: true } });
  const removedUsers = await prisma.user.deleteMany({ where: { email: { in: demoEmails } } });
  console.log(`Removed ${removedSites.count} demo site(s) and ${removedUsers.count} demo user(s).`);

  await upsertUser(DEMO_SUPER_ADMIN, passwordHash);
  const summary = [];
  for (const site of DEMO_SITES) summary.push(await seedSite(site, passwordHash));

  console.log("\nSeeded FICTIONAL demo data:");
  console.log(`  super-admin  ${DEMO_SUPER_ADMIN.email}`);
  for (const s of summary) {
    console.log(`  site ${s.slug.padEnd(22)} owner ${s.owner}${s.editors.length ? `, editor ${s.editors.join(", ")}` : ""} · ${s.classes} classes · published v${s.version}`);
  }
  console.log(`  password for every demo account: ${password}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
