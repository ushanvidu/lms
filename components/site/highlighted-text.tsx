import { Fragment } from "react";
import { Highlight } from "@/components/site/ui/highlight";

/**
 * Teachers mark words to highlight with *asterisks*: "A/L Combined Mathematics, mastered *step by
 * step.*" The highlight takes the theme's decoration (underline, chalk, blob or marker).
 */
export function splitHighlights(text: string): { text: string; highlight: boolean }[] {
  const parts: { text: string; highlight: boolean }[] = [];
  const re = /\*([^*]+)\*/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), highlight: false });
    parts.push({ text: m[1], highlight: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), highlight: false });
  return parts.map((p) => ({ ...p, text: p.highlight ? p.text : p.text.replace(/\*/g, "") }));
}

export function stripHighlights(text: string): string {
  return splitHighlights(text).map((p) => p.text).join("");
}

export function HighlightedText({ text }: { text: string }) {
  return (
    <>
      {splitHighlights(text).map((p, i) => (p.highlight ? <Highlight key={i}>{p.text}</Highlight> : <Fragment key={i}>{p.text}</Fragment>))}
    </>
  );
}
