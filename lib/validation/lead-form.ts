/**
 * Enquiry form types and constants shared with the client island. Kept free of zod so the
 * public page's JS doesn't carry the validation library (the action validates on the server).
 */
export type EnquiryField = "name" | "phone" | "message";
export type EnquiryState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; error: "invalid" | "rate" | "server"; fields: EnquiryField[] };

/** Hidden field that only bots fill in. */
export const HONEYPOT_FIELD = "website";
