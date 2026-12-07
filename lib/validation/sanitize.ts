/**
 * Input sanitisation (phase 8), applied to every input before its zod schema runs: dashboard
 * actions (parseInput), public forms, onboarding, the LMS endpoints and sign-up names.
 *
 * Output is already safe by construction (React escapes text; rich text is rendered from
 * validated JSON; no dangerouslySetInnerHTML), so this is about what gets stored:
 *  - control characters (except tab and newline) are removed, CR/CRLF and U+2028/9 become \n;
 *  - bidi override/isolate controls (U+202A–202E, U+2066–2069) are removed: they can make a
 *    name or link text display differently from what it is ("Trojan source" style spoofing);
 *  - BOM and invisible operators (U+2060–2064, U+FEFF) are removed;
 *  - text is NFC-normalised, so the same Sinhala/Tamil word is always stored the same way.
 * ZWJ and ZWNJ (U+200D, U+200C) are kept: Sinhala needs them (e.g. ශ්‍රී, යන්‍ත්‍රය).
 */

const STRIP = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

export function cleanText(text: string): string {
  return text.replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(STRIP, "").normalize("NFC");
}

/** Same rules, for values echoed back into public forms. */
export const cleanFormValue = cleanText;

const MAX_DEPTH = 32;

/**
 * Cleans every string inside plain objects and arrays (keys too). Other values pass through
 * unchanged, so zod still sees numbers, booleans and nulls as they were sent.
 */
export function sanitizeInput<T>(value: T, depth = 0): T {
  if (depth > MAX_DEPTH) return value;
  if (typeof value === "string") return cleanText(value) as T;
  if (Array.isArray(value)) return value.map((v) => sanitizeInput(v, depth + 1)) as T;
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      // Prototype-pollution keys never reach a schema.
      if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
      out[cleanText(key)] = sanitizeInput(v, depth + 1);
    }
    return out as T;
  }
  return value;
}
