import Image from "next/image";
import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { Section, SectionHeader } from "@/components/site/ui/section";

export function GallerySection({ ctx }: { ctx: SiteContext }) {
  const { t, pick } = ctx;
  return (
    <Section id={SECTION_ANCHOR.GALLERY} tone="alt" labelledBy="gallery-title">
      <div className="flex flex-col gap-8">
        <SectionHeader id="gallery-title" eyebrow={t("gallery.eyebrow")} title={t("gallery.title")} />
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 md:gap-5">
          {ctx.data.gallery.map((g) => {
            const caption = g.caption ? pick(g.caption) : "";
            return (
              <li key={g.id}>
                <figure className="m-0">
                  <Image
                    src={g.image.src}
                    width={g.image.width}
                    height={g.image.height}
                    alt={pick(g.image.alt) || caption}
                    sizes="(min-width: 768px) 33vw, 50vw"
                    className="aspect-[4/3] h-auto w-full rounded-card object-cover"
                    {...(g.image.blurDataUrl ? { placeholder: "blur" as const, blurDataURL: g.image.blurDataUrl } : {})}
                  />
                  {caption ? <figcaption className="mt-2 text-small text-muted">{caption}</figcaption> : null}
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
