import { Suspense } from "react";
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
  const s = await ctx.db.siteSettings.findFirst({ select: { themePreset: true, tokenOverrides: true, fontPair: true } });
  const preset = s?.themePreset ?? "SCHOLAR";
  const t = PRESETS[THEME_ID_BY_ENUM[preset]];
  const parsed = tokenOverridesSchema.safeParse(s?.tokenOverrides);
  const o = parsed.success ? parsed.data : {};
  return (
    <ThemeEditor
      siteId={siteId}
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
