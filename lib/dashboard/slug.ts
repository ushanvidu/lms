/** URL slugs for sites, classes, resources and posts. Pure: used by Server Actions and the onboarding wizard. */

/** A URL slug from any title. Sinhala/Tamil titles have no Latin letters, so they can come back empty. */
export function slugify(text: string, max = 60): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

/** `wanted` (or a fallback) made unique against `taken` by adding -2, -3, ... */
export function uniqueSlug(wanted: string, taken: ReadonlySet<string>, fallbackPrefix: string): string {
  const base = slugify(wanted) || `${fallbackPrefix}-${Date.now().toString(36)}`;
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base.slice(0, 56)}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base.slice(0, 50)}-${Date.now().toString(36)}`;
}
