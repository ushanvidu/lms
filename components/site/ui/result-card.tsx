import type { ReactNode } from "react";
import { Card } from "@/components/site/ui/card";
import { Tag } from "@/components/site/ui/tag";
import { IconCheckBadge } from "@/components/site/icons";

export type ResultCardProps = {
  rankLabel?: string; // "Island rank · 2025"
  rank?: string; // "1st"
  studentName: string;
  school?: string;
  facts: { label: string; value: string }[]; // Z-score, district, grade
  verifiedLabel?: string; // shown only when the teacher verified it
  photo?: ReactNode; // only when the student gave consent
};

/** One result on the results wall. Photos are added in phase 3 and only with consent. */
export function ResultCard(props: ResultCardProps) {
  return (
    <Card as="article" className="flex flex-col gap-4 p-6">
      <div className="flex items-start justify-between gap-4">
        {props.rankLabel ? (
          <p className="m-0 flex items-baseline gap-3">
            {props.rank ? <span className="tp-heading tp-num text-stat">{props.rank}</span> : null}
            <span className="tp-eyebrow">{props.rankLabel}</span>
          </p>
        ) : null}
        {props.photo}
      </div>
      <div>
        <h3 className="tp-heading m-0 text-h3">{props.studentName}</h3>
        {props.school ? <p className="mt-1 text-small text-muted">{props.school}</p> : null}
      </div>
      {props.facts.length ? (
        <dl className="m-0 grid grid-cols-2 gap-3 border-t border-line pt-4">
          {props.facts.map((f) => (
            <div key={f.label}>
              <dt className="text-small text-muted">{f.label}</dt>
              <dd className="tp-num m-0 font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {props.verifiedLabel ? (
        <Tag className="self-start">
          <IconCheckBadge width={16} height={16} />
          {props.verifiedLabel}
        </Tag>
      ) : null}
    </Card>
  );
}
