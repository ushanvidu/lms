import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { formatDate } from "@/lib/format";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { Card } from "@/components/site/ui/card";
import { Tag } from "@/components/site/ui/tag";

export function PostsSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick, locale } = ctx;
  return (
    <Section id={SECTION_ANCHOR.POSTS} tone="alt" labelledBy="posts-title">
      <div className="flex flex-col gap-8">
        <SectionHeader id="posts-title" eyebrow={t("posts.eyebrow")} title={t("posts.title")} />
        <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
          {ctx.posts.map((p) => (
            <li key={p.id} className="flex [&>*]:w-full">
              <Card as="article" className="flex flex-col gap-3 p-6">
                <div className="flex flex-wrap items-center gap-3 text-small text-muted">
                  <Tag>{t(`post.kind.${p.kind}`)}</Tag>
                  <time dateTime={p.publishedAt}>{formatDate(p.publishedAt, locale)}</time>
                </div>
                <h3 className="tp-heading m-0 text-h3">
                  <a href={ctx.href(`/posts/${p.slug}`)} className="no-underline hover:underline">
                    {pick(p.title)}
                  </a>
                </h3>
                {p.excerpt ? <p className="m-0 text-muted">{pick(p.excerpt)}</p> : null}
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
