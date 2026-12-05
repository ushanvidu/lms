import { ButtonLink, buttonClasses } from "@/components/site/ui/button";
import { Card } from "@/components/site/ui/card";
import { Tag } from "@/components/site/ui/tag";
import { IconClock, IconMapPin } from "@/components/site/icons";
import { cn } from "@/components/site/cn";

/** Presentation only: every string arrives localised and formatted (lib/format.ts). */
export type ClassCardProps = {
  batch: string;
  typeLabel: string;
  modeLabel: string;
  subject: string;
  meta: string; // "Local syllabus · Sinhala medium"
  place: string; // venue name, or "Live on Zoom · recordings in LMS"
  schedule: string[]; // ["Saturdays · 8.00 am – 12.00 pm"]
  fee?: string;
  perMonth?: string;
  seats?: string | null;
  seatsUrgent?: boolean;
  enrolLabel: string;
  /** null when the class is full: the button becomes a disabled label. */
  enrolHref: string | null;
  enrolExternal?: boolean;
  detailsHref?: string;
  headingLevel?: 3 | 4;
};

export function ClassCard(props: ClassCardProps) {
  const Heading = props.headingLevel === 4 ? "h4" : "h3";
  return (
    <Card as="article" className="flex flex-col gap-5 p-6 sm:p-7">
      <div className="flex flex-wrap gap-2">
        <Tag variant="solid">{props.batch}</Tag>
        <Tag>{props.typeLabel}</Tag>
        <Tag>{props.modeLabel}</Tag>
      </div>
      <div>
        <Heading className="tp-heading m-0 text-h3">
          {props.detailsHref ? (
            <a href={props.detailsHref} className="no-underline hover:underline">
              {props.subject}
            </a>
          ) : (
            props.subject
          )}
        </Heading>
        <p className="mt-1.5 text-small text-muted">{props.meta}</p>
      </div>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-body">
        <li className="flex items-start gap-2.5">
          <IconMapPin className="mt-0.5 shrink-0 text-muted" />
          <span>{props.place}</span>
        </li>
        {props.schedule.map((line) => (
          <li key={line} className="flex items-start gap-2.5">
            <IconClock className="mt-0.5 shrink-0 text-muted" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-5">
        {props.fee ? (
          <p className="m-0">
            <span className="tp-heading tp-num text-h3">{props.fee}</span>{" "}
            {props.perMonth ? <span className="text-small text-muted">{props.perMonth}</span> : null}
          </p>
        ) : (
          <span />
        )}
        {props.seats ? (
          <p className={cn("m-0 text-small font-semibold", props.seatsUrgent ? "text-ink" : "text-muted")}>
            {props.seatsUrgent ? <span aria-hidden="true">● </span> : null}
            {props.seats}
          </p>
        ) : null}
      </div>
      {props.enrolHref ? (
        <ButtonLink href={props.enrolHref} variant="accent" className="w-full" {...(props.enrolExternal ? { rel: "noopener" } : {})}>
          {props.enrolLabel}
        </ButtonLink>
      ) : (
        <span aria-disabled="true" className={buttonClasses("outline", "md", "w-full cursor-not-allowed opacity-70")}>
          {props.enrolLabel}
        </span>
      )}
    </Card>
  );
}
