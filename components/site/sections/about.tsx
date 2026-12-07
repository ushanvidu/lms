import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { VideoLite } from "@/components/site/islands/video-lite";
import { youtubeThumb } from "@/components/site/video-thumb";
import { IconCheckBadge } from "@/components/site/icons";

export function AboutSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick, data } = ctx;
  const p = data.profile;
  const name = ctx.teacherName.split(" ")[0] ?? ctx.teacherName;
  return (
    <Section id={SECTION_ANCHOR.ABOUT} labelledBy="about-title">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-6">
          <SectionHeader id="about-title" eyebrow={t("about.eyebrow")} title={t("about.title", { name })} lede={pick(p.bio) || undefined} />
          {p.qualifications.length ? (
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {p.qualifications.map((q, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <IconCheckBadge className="mt-0.5 shrink-0 text-muted" />
                  {pick(q)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {p.introVideoId ? (
          <div className="flex flex-col gap-3">
            <VideoLite
              youtubeId={p.introVideoId}
              title={t("about.introVideo", { name })}
              playLabel={t("video.play", { title: t("about.introVideo", { name }) })}
              thumb={youtubeThumb(p.introVideoId, "(min-width: 1024px) 40vw, 100vw")}
            />
          </div>
        ) : null}
      </div>
      {p.methodPoints.length ? (
        <ol className="m-0 mt-12 grid list-none gap-6 border-t border-line p-0 pt-10 md:grid-cols-3">
          {p.methodPoints.map((m, i) => (
            <li key={i} className="flex flex-col gap-2">
              <span className="tp-num text-small font-semibold text-muted">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="tp-heading m-0 text-h3">{pick(m.title)}</h3>
              {m.body ? <p className="m-0 text-muted">{pick(m.body)}</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
    </Section>
  );
}
