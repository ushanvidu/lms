import { Suspense } from "react";
import { PLANS, publishablePreset } from "@/lib/plans";
import { payments } from "@/lib/payments";
import { UpgradeNote } from "@/components/dashboard/upgrade-note";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { tokenOverridesSchema } from "@/lib/validation/common";
import { PRESETS } from "@/lib/theme/presets";
import { THEME_ID_BY_ENUM } from "@/lib/theme/tokens";
import { isFontPairId } from "@/lib/theme/font-pairs";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { ThemeEditor } from "@/components/dashboard/editors/theme-editor";

export const metadata: Metadata = { title: "Theme" };

export default function ThemePage({ params }: PageProps<"/dashboard/sites/[siteId]/theme">) {
  return (
    <>
      <PageHeader title="Theme" description="Style, colours and fonts. The preview updates when you save." />
      <Suspense fallback={<PageSkeleton />}>
        <Theme params={params} />
      </Suspense>
    </>
  );
}

async function Theme({ params }: { params: PageProps<"/dashboard/sites/[siteId]/theme">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const [s, site] = await Promise.all([
    ctx.db.siteSettings.findFirst({ select: { themePreset: true, tokenOverrides: true, fontPair: true } }),
    ctx.db.site.findUnique({ where: { id: siteId }, select: { plan: true, externalId: true } }),
  ]);
  const plan = site?.plan ?? "BASIC";
  const upgradeUrl = site ? payments().upgradeUrl(site, "PRO") : null;
  const preset = s?.themePreset ?? "SCHOLAR";
  const t = PRESETS[THEME_ID_BY_ENUM[preset]];
  const parsed = tokenOverridesSchema.safeParse(s?.tokenOverrides);
  const o = parsed.success ? parsed.data : {};
  const allowed = PLANS[plan].themes;
  const published = publishablePreset(plan, preset);
  return (
    <ThemeEditor
      siteId={siteId}
      allowed={allowed}
      lockedNote={
        <UpgradeNote upgradeUrl={upgradeUrl}>
          {published !== preset
            ? `${PRESETS[THEME_ID_BY_ENUM[preset]].name} is a Pro style, so your site is published in ${PRESETS[THEME_ID_BY_ENUM[published]].name}.`
            : `${PLANS.PRO.themes.filter((t) => !allowed.includes(t)).map((t) => PRESETS[THEME_ID_BY_ENUM[t]].name).join(" and ")} are part of the Pro plan.`}
        </UpgradeNote>
      }
      values={{
        preset,
        colorway: o.colorway ?? t.colorways[0].id,
        primary: o.primary ?? "",
        accent: o.accent ?? "",
        fontPair: isFontPairId(s?.fontPair) ? s.fontPair : t.defaultFontPair,
      }}
    />
  );
}
