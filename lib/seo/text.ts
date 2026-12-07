import { stripHighlights } from "@/components/site/highlighted-text";
import { COPY, type CopyKey, type Translate } from "@/lib/i18n/copy";

/** Plain text for search results and share previews: no *highlight* markers, single spaces. */
export function plain(text: string): string {
  return stripHighlights(text).replace(/\s+/g, " ").trim();
}

/** Cut at a word boundary so the result is at most `max` characters, ending in "…" when cut. */
export function clip(text: string, max: number): string {
  const t = plain(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.5 ? cut.slice(0, space) : cut).replace(/[\s,.;:·–-]+$/u, "")}…`;
}

/** Visible text of a Tiptap document (any shape), paragraphs joined by spaces. */
export function docText(doc: unknown): string {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (typeof node !== "object" || node === null) return;
    const n = node as { text?: unknown; content?: unknown };
    if (typeof n.text === "string") out.push(n.text);
    if (Array.isArray(n.content)) {
      n.content.forEach(walk);
      out.push(" ");
    }
  };
  walk(doc);
  return out.join("").replace(/\s+/g, " ").trim();
}

/** Label for a SiteSettings.levels code ("AL" -> "A/L", "උසස් පෙළ"); unknown codes as typed. */
export function levelLabel(code: string, t: Translate): string {
  const key = `level.${code}`;
  return Object.hasOwn(COPY, key) ? t(key as CopyKey) : code;
}

/**
 * Fill a copy template and tidy what empty placeholders leave behind ("Maths  Classes" ->
 * "Maths Classes", " | Name" -> "Name").
 */
export function tidy(text: string): string {
  return text
    .replace(/\(\s*\)/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.:)])/g, "$1")
    .replace(/^[\s|,:·–-]+|[\s|,:·–-]+$/gu, "")
    .trim();
}

/** Small stable hash (FNV-1a, base 36) for cache-busting URLs such as share images. */
export function shortHash(value: unknown): string {
  const s = JSON.stringify(value) ?? "";
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
