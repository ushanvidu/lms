import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { buildDraftData } from "@/lib/content/publish";
import { DEFAULT_SECTION_ORDER } from "@/lib/content/sections";
import type { SectionKey } from "@/lib/generated/prisma/enums";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SectionsEditor } from "@/components/dashboard/editors/settings-editors";

export const metadata: Metadata = { title: "Sections" };

export default function SectionsPage({ params }: PageProps<"/dashboard/sites/[siteId]/sections">) {
  return (
    <>
      <PageHeader title="Sections" description="Choose the order of your one-page site and switch sections on or off." />
      <Suspense fallback={<PageSkeleton />}>
        <Sections params={params} />
      </Suspense>
    </>
  );
}

async function Sections({ params }: { params: PageProps<"/dashboard/sites/[siteId]/sections">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const [s, draft, posts] = await Promise.all([
    ctx.db.siteSettings.findFirst({ select: { sectionOrder: true, enabledSections: true } }),
    buildDraftData(siteId),
    ctx.db.post.count({ where: { status: { in: ["PUBLISHED", "SCHEDULED"] } } }),
  ]);
  // Older rows may lack newer sections: append any missing key in the default position order.
  const stored = s?.sectionOrder ?? [];
  const order = [...stored.filter((k) => DEFAULT_SECTION_ORDER.includes(k)), ...DEFAULT_SECTION_ORDER.filter((k) => !stored.includes(k))];
  const d = draft?.data;
  const empty: SectionKey[] = d
    ? (
        [
          ["RESULTS_COUNTERS", d.profile.stats.length === 0],
          ["ABOUT", !d.profile.bio && d.profile.qualifications.length === 0 && d.profile.methodPoints.length === 0],
          ["CLASSES", d.classes.length === 0],
          ["RESULTS", d.results.length === 0],
          ["TESTIMONIALS", d.testimonials.length === 0],
          ["RESOURCES", d.resources.length === 0],
          ["POSTS", posts === 0],
          ["VIDEOS", d.videos.length === 0],
          ["GALLERY", d.gallery.length === 0],
          ["LOCATIONS", d.venues.length === 0],
          ["FAQ", d.faqs.length === 0],
        ] as const
      ).flatMap(([k, isEmpty]) => (isEmpty ? [k] : []))
    : [];
  return <SectionsEditor siteId={siteId} order={order} enabled={s?.enabledSections ?? DEFAULT_SECTION_ORDER} empty={empty} />;
}
