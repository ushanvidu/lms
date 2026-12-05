import Image from "next/image";
import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { formatRank } from "@/lib/format";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { ResultCard } from "@/components/site/ui/result-card";
import { IconCheckBadge } from "@/components/site/icons";

const FEATURED = 3;

/** Results wall on the contrasting band: three featured cards, the rest in a table. */
export function ResultsSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick, locale } = ctx;
  const results = ctx.data.results;
  const rankLabel = (r: (typeof results)[number]) =>
    r.rankType ? `${t(r.rankType === "ISLAND" ? "result.islandRank" : "result.districtRank")} · ${r.year}` : `${pick(r.exam)} · ${r.year}`;
  const rank = (n: number | null) => {
    if (n == null) return undefined;
    const f = formatRank(n, locale);
    return `${f.number}${f.suffix}`;
  };
  const featured = results.slice(0, FEATURED);
  const rest = results.slice(FEATURED);
  return (
    <Section id={SECTION_ANCHOR.RESULTS} tone="inverse" labelledBy="results-title">
      <div className="flex flex-col gap-8">
        <SectionHeader id="results-title" eyebrow={t("results.eyebrow")} title={t("results.title")} lede={t("results.lede")} />
        <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
          {featured.map((r) => (
            <li key={r.id} className="flex [&>*]:w-full">
              <ResultCard
                rank={rank(r.rank)}
                rankLabel={rankLabel(r)}
                studentName={r.studentName}
                school={r.school ?? undefined}
                facts={[
                  ...(r.zScore ? [{ label: t("result.zScore"), value: r.zScore }] : []),
                  // Scholarship results are marks (e.g. 192), A/L results are grades.
                  ...(r.grade ? [{ label: t(/^\d+$/.test(r.grade) ? "result.marks" : "result.grade"), value: r.grade }] : []),
                ]}
                verifiedLabel={r.verified ? t("result.verified") : undefined}
                photo={
                  r.photo ? (
                    <Image src={r.photo.src} width={r.photo.width} height={r.photo.height} alt={r.studentName} sizes="72px" className="size-[72px] shrink-0 rounded-full object-cover" />
                  ) : undefined
                }
              />
            </li>
          ))}
        </ul>
        {rest.length ? (
          <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-labelledby="results-more">
            <table className="w-full min-w-[640px] border-collapse text-small">
              <caption id="results-more" className="tp-heading pb-3 text-left text-h3">
                {t("results.more")}
              </caption>
              <thead>
                <tr className="text-left text-muted">
                  {[t("result.year"), t("result.rank"), t("result.student"), t("result.school"), t("result.zScore"), t("result.grade"), ""].map((h, i) => (
                    <th key={i} scope="col" className="border-b border-line py-2 pr-4 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rest.map((r) => (
                  <tr key={r.id}>
                    <td className="tp-num border-b border-line py-2.5 pr-4">{r.year}</td>
                    <td className="border-b border-line py-2.5 pr-4">
                      {r.rankType ? `${rank(r.rank) ?? ""} · ${t(r.rankType === "ISLAND" ? "result.islandRank" : "result.districtRank")}` : ""}
                    </td>
                    <th scope="row" className="border-b border-line py-2.5 pr-4 text-left font-semibold">
                      {r.studentName}
                    </th>
                    <td className="border-b border-line py-2.5 pr-4 text-muted">{r.school}</td>
                    <td className="tp-num border-b border-line py-2.5 pr-4">{r.zScore}</td>
                    <td className="border-b border-line py-2.5 pr-4">{r.grade}</td>
                    <td className="border-b border-line py-2.5">
                      {r.verified ? (
                        <span className="inline-flex items-center gap-1 text-muted">
                          <IconCheckBadge width={16} height={16} />
                          {t("result.verified")}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </Section>
  );
}
