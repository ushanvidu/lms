/** Helpers for the analytics page (pure, unit-tested). */

/** The last `n` Sri Lanka days ending with `today` (yyyy-mm-dd), oldest first. */
export function lastDays(today: string, n: number): string[] {
  const end = new Date(`${today}T00:00:00Z`).getTime();
  return Array.from({ length: n }, (_, i) => new Date(end - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

const LANGUAGE: Record<string, string> = { en: "English", si: "Sinhala", ta: "Tamil" };
const KIND: Record<string, string> = { classes: "Class", posts: "Post", resources: "Resource" };

/** "/si/classes/2027-al-theory" -> "Class: 2027-al-theory (Sinhala)". */
export function describePath(path: string): string {
  const parts = path.split("/").filter(Boolean);
  const language = parts[0] && LANGUAGE[parts[0]] ? LANGUAGE[parts.shift()!] : null;
  const suffix = language ? ` (${language})` : "";
  if (parts.length === 0) return `Home page${suffix}`;
  if (parts.length === 2 && KIND[parts[0]]) return `${KIND[parts[0]]}: ${decodeURIComponent(parts[1])}${suffix}`;
  return `${path}`;
}
