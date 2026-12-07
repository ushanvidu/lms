/**
 * CSV for the leads export, safe to open in Excel or Google Sheets:
 *  - every cell is quoted, quotes doubled (RFC 4180), CRLF line ends;
 *  - cells starting with = + - @ tab or CR get a leading apostrophe, so a visitor can't plant a
 *    formula ("=HYPERLINK(...)") in an enquiry that runs when the teacher opens the file (a plain
 *    phone number such as "+94 77 123 4567" is left alone: it can't carry a formula);
 *  - a UTF-8 byte order mark, so Excel shows Sinhala and Tamil text correctly.
 */
const FORMULA_START = /^[=+\-@\t\r]/;
const PHONE = /^\+[\d ]{6,20}$/;

export function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  const safe = FORMULA_START.test(text) && !PHONE.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(header: readonly string[], rows: readonly (readonly (string | number | null | undefined)[])[]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
