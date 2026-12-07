import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { str } from "@/lib/dashboard/form-values";
import { SOCIAL_NETWORKS } from "@/lib/validation/common";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { ContactEditor } from "@/components/dashboard/editors/settings-editors";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage({ params }: PageProps<"/dashboard/sites/[siteId]/contact">) {
  return (
    <>
      <PageHeader title="Contact" description="WhatsApp, phone, Google and social links." />
      <Suspense fallback={<PageSkeleton />}>
        <Contact params={params} />
      </Suspense>
    </>
  );
}

type Network = (typeof SOCIAL_NETWORKS)[number];
const isNetwork = (v: unknown): v is Network => typeof v === "string" && (SOCIAL_NETWORKS as readonly string[]).includes(v);

/** "+94771234567" -> "077 123 4567" (how teachers write it). */
const localPhone = (v: string | null) => (v && /^\+94\d{9}$/.test(v) ? `0${v.slice(3, 5)} ${v.slice(5, 8)} ${v.slice(8)}` : str(v));

async function Contact({ params }: { params: PageProps<"/dashboard/sites/[siteId]/contact">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const s = await ctx.db.siteSettings.findFirst({ select: { whatsapp: true, phone: true, email: true, socialLinks: true, googleBusinessUrl: true, googleReviewUrl: true } });
  const links = (Array.isArray(s?.socialLinks) ? s.socialLinks : []).flatMap((l) => {
    const o = l as { network?: unknown; url?: unknown };
    return isNetwork(o.network) && typeof o.url === "string" ? [{ network: o.network, url: o.url }] : [];
  });
  return (
    <ContactEditor
      siteId={siteId}
      values={{
        whatsapp: localPhone(s?.whatsapp ?? null),
        phone: localPhone(s?.phone ?? null),
        email: str(s?.email),
        socialLinks: links,
        googleBusinessUrl: str(s?.googleBusinessUrl),
        googleReviewUrl: str(s?.googleReviewUrl),
      }}
    />
  );
}
