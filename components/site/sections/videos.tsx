import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { VideoLite } from "@/components/site/islands/video-lite";
import { youtubeThumb } from "@/components/site/video-thumb";

export function VideosSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick } = ctx;
  return (
    <Section id={SECTION_ANCHOR.VIDEOS} labelledBy="videos-title">
      <div className="flex flex-col gap-8">
        <SectionHeader id="videos-title" eyebrow={t("videos.eyebrow")} title={t("videos.title")} />
        <ul className="m-0 grid list-none gap-6 p-0 md:grid-cols-3">
          {ctx.data.videos.map((v) => {
            const title = pick(v.title);
            return (
              <li key={v.id} className="flex flex-col gap-3">
                <VideoLite youtubeId={v.youtubeId} title={title} playLabel={t("video.play", { title })} thumb={youtubeThumb(v.youtubeId, "(min-width: 768px) 33vw, 100vw")} />
                <h3 className="m-0 text-body font-semibold">{title}</h3>
                {v.description ? <p className="m-0 text-small text-muted">{pick(v.description)}</p> : null}
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
