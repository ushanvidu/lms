import { Suspense } from "react";
import type { Metadata } from "next";
import { assetPreviews, pageContext } from "@/lib/dashboard/queries";
import { num, toLocalizedForm, toLocalizedList } from "@/lib/dashboard/form-values";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { AboutEditor, HeroEditor, StatsEditor } from "@/components/dashboard/editors/profile-editor";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage({ params }: PageProps<"/dashboard/sites/[siteId]/profile">) {
  return (
    <>
      <PageHeader title="Profile" description="Your name, headline, photo and story." />
      <Suspense fallback={<PageSkeleton />}>
        <Profile params={params} />
      </Suspense>
    </>
  );
}

const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const field = (v: unknown, key: string): unknown => (v && typeof v === "object" ? (v as Record<string, unknown>)[key] : undefined);

async function Profile({ params }: { params: PageProps<"/dashboard/sites/[siteId]/profile">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const p = await ctx.db.teacherProfile.findFirst();
  const assets = await assetPreviews(ctx.db, [p?.portraitAssetId]);
  const portraitUrl = p?.portraitAssetId ? (assets[p.portraitAssetId]?.url ?? null) : null;

  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <div className="space-y-6">
        <HeroEditor
          siteId={siteId}
          portraitUrl={portraitUrl}
          values={{ name: toLocalizedForm(p?.name), headline: toLocalizedForm(p?.headline), heroBadge: toLocalizedForm(p?.heroBadge), portraitAssetId: p?.portraitAssetId ?? null }}
        />
        <StatsEditor
          siteId={siteId}
          values={{
            stats: asArray(p?.stats).map((s) => {
              const value = field(s, "value");
              const suffix = field(s, "suffix");
              return { value: num(typeof value === "number" ? value : null), suffix: suffix === "+" || suffix === "%" ? suffix : "", label: toLocalizedForm(field(s, "label")) };
            }),
          }}
        />
        <AboutEditor
          siteId={siteId}
          values={{
            bio: toLocalizedForm(p?.bio),
            qualifications: toLocalizedList(p?.qualifications),
            methodPoints: asArray(p?.methodPoints).map((m) => ({ title: toLocalizedForm(field(m, "title")), body: toLocalizedForm(field(m, "body")) })),
            introVideo: p?.introVideoId ? `https://youtu.be/${p.introVideoId}` : "",
          }}
        />
      </div>
    </SiteLocalesProvider>
  );
}
