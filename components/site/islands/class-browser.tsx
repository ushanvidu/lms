"use client";

import { useState, type ReactNode } from "react";
import { Chip } from "@/components/site/ui/chip";

/**
 * Class filters + cards/timetable switch. The server renders every card and the timetable; this
 * island only hides and shows them. Without JavaScript every class is listed (the HTML is complete).
 */
export type FilterGroup = { key: "batch" | "type" | "mode"; label: string; options: { value: string; label: string }[] };
export type BrowsableClass = { id: string; batch: string; type: string; mode: string; card: ReactNode };

type Labels = { all: string; showing: string; showingOne: string; none: string; reset: string; cards: string; timetable: string; view: string; filters: string };
type Selection = Record<FilterGroup["key"], string | null>;

const NONE: Selection = { batch: null, type: null, mode: null };

export function ClassBrowser({ items, groups, timetable, labels }: { items: BrowsableClass[]; groups: FilterGroup[]; timetable: ReactNode; labels: Labels }) {
  const [selected, setSelected] = useState<Selection>(NONE);
  const [view, setView] = useState<"cards" | "timetable">("cards");
  const visible = items.filter((i) => (Object.keys(selected) as FilterGroup["key"][]).every((k) => selected[k] === null || i[k] === selected[k]));
  const toggle = (key: FilterGroup["key"], value: string | null) => setSelected((s) => ({ ...s, [key]: s[key] === value ? null : value }));
  const usefulGroups = groups.filter((g) => g.options.length > 1);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {usefulGroups.length && view === "cards" ? (
          <div role="group" aria-label={labels.filters} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            <Chip pressed={selected.batch === null && selected.type === null && selected.mode === null} onClick={() => setSelected(NONE)}>
              {labels.all}
            </Chip>
            {usefulGroups.map((g) => (
              <span key={g.key} role="group" aria-label={g.label} className="flex shrink-0 gap-2">
                <span aria-hidden="true" className="mx-1 w-px self-stretch bg-line" />
                {g.options.map((o) => (
                  <Chip key={o.value} pressed={selected[g.key] === o.value} onClick={() => toggle(g.key, o.value)}>
                    {o.label}
                  </Chip>
                ))}
              </span>
            ))}
          </div>
        ) : (
          <span />
        )}
        <div role="group" aria-label={labels.view} className="flex shrink-0 gap-2">
          <Chip pressed={view === "cards"} onClick={() => setView("cards")}>
            {labels.cards}
          </Chip>
          <Chip pressed={view === "timetable"} onClick={() => setView("timetable")}>
            {labels.timetable}
          </Chip>
        </div>
      </div>

      <div hidden={view !== "cards"}>
        <p className="m-0 mb-4 text-small text-muted" aria-live="polite">
          {visible.length === 1 ? labels.showingOne : labels.showing.replace("{count}", String(visible.length))}
        </p>
        {visible.length ? (
          <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
            {items.map((i) => (
              <li key={i.id} hidden={!visible.includes(i)} className="flex [&>*]:w-full">
                {i.card}
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0">
            {labels.none}{" "}
            <button type="button" className="cursor-pointer font-semibold underline" onClick={() => setSelected(NONE)}>
              {labels.reset}
            </button>
          </p>
        )}
      </div>
      <div hidden={view !== "timetable"}>{timetable}</div>
    </div>
  );
}
