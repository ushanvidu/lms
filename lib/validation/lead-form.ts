/**
 * Enquiry form types and constants shared with the client island. Kept free of zod so the
 * public page's JS doesn't carry the validation library (the action validates on the server).
 */
export type EnquiryField = "name" | "phone" | "message";
/** invalid: field errors · rate: too many · verify: the Turnstile check failed · server: anything else */
export type FormError = "invalid" | "rate" | "verify" | "server";
/** Errors shown as one message under the form (field errors sit next to their field). */
export type FormMessageError = Exclude<FormError, "invalid">;
export type EnquiryState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; error: FormError; fields: EnquiryField[]; values?: FormValues };

/**
 * What the visitor typed, sent back with an error: React resets a form after its action runs, and
 * the islands use these as the fields' defaults so nothing has to be typed again.
 */
export type FormValues = Partial<Record<"name" | "phone" | "classId" | "message", string>>;

/** Hidden field that only bots fill in. */
export const HONEYPOT_FIELD = "website";

/** "Get it free" form for gated resources (Pro). On success the action returns the file's URL. */
export type GateField = "name" | "phone";
export type GateState =
  | { status: "idle" }
  | { status: "success"; url: string; external: boolean }
  | { status: "error"; error: FormError; fields: GateField[]; values?: FormValues };
