"use client";

import { useActionState, useEffect, useId } from "react";
import { submitEnquiry } from "@/lib/actions/enquiry";
import { HONEYPOT_FIELD, type EnquiryField, type EnquiryState, type FormMessageError } from "@/lib/validation/lead-form";
import { buttonClasses } from "@/components/site/ui/button";
import { useTurnstile } from "@/components/site/islands/turnstile";
import { cn } from "@/components/site/cn";

export type EnquiryLabels = {
  title: string;
  lede: string;
  name: string;
  phone: string;
  class: string;
  classNotSure: string;
  message: string;
  optional: string;
  submit: string;
  sending: string;
  /** Submit label while the Turnstile check runs. */
  checking: string;
  privacy: string;
  privacyLink: string;
  privacyHref: string;
  success: string;
  honeypot: string;
  errors: Record<EnquiryField | FormMessageError, string>;
};

const field = "tp-border tp-transition mt-1.5 block w-full rounded-control border-line-strong bg-surface px-3.5 text-body text-ink placeholder:text-muted focus-visible:border-ink";

export function EnquiryForm({ siteId, locale, classes, labels, turnstileSiteKey }: { siteId: string; locale: string; classes: { id: string; label: string }[]; labels: EnquiryLabels; turnstileSiteKey: string | null }) {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, { status: "idle" });
  const id = useId();
  const { container: turnstileBox, waiting, start: startTurnstile, reset } = useTurnstile(turnstileSiteKey, "enquiry");
  // Each answer used up the token; fetch a new one for the next try.
  useEffect(() => {
    if (state.status !== "idle") reset();
  }, [state, reset]);
  const typed = state.status === "error" ? (state.values ?? {}) : {};
  const invalid = (f: EnquiryField) => state.status === "error" && state.fields.includes(f);
  const err = (f: EnquiryField) =>
    invalid(f) ? (
      <span id={`${id}-${f}-error`} className="mt-1 block text-small font-semibold">
        {labels.errors[f]}
      </span>
    ) : null;
  const a11y = (f: EnquiryField) => ({ "aria-invalid": invalid(f) || undefined, "aria-describedby": invalid(f) ? `${id}-${f}-error` : undefined });

  if (state.status === "success") {
    return (
      <div role="status" className="tp-border rounded-card border-line bg-surface p-6 text-lead sm:p-8">
        {labels.success}
      </div>
    );
  }

  return (
    <form action={action} onFocus={startTurnstile} onPointerDown={startTurnstile} className="tp-border flex flex-col gap-4 rounded-card border-line bg-surface p-6 sm:p-8" noValidate>
      <div>
        <h3 className="tp-heading m-0 text-h3">{labels.title}</h3>
        <p className="m-0 mt-1 text-small text-muted">{labels.lede}</p>
      </div>
      <input type="hidden" name="siteId" value={siteId} />
      <input type="hidden" name="locale" value={locale} />
      {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          {labels.honeypot}
          <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-small font-semibold">
          {labels.name}
          <input name="name" type="text" autoComplete="name" required maxLength={80} defaultValue={typed.name} className={cn(field, "min-h-12")} {...a11y("name")} />
          {err("name")}
        </label>
        <label className="block text-small font-semibold">
          {labels.phone}
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={typed.phone} className={cn(field, "min-h-12")} {...a11y("phone")} />
          {err("phone")}
        </label>
      </div>
      {classes.length ? (
        <label className="block text-small font-semibold">
          {labels.class}
          <select name="classId" defaultValue={typed.classId ?? ""} className={cn(field, "min-h-12")}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
            <option value="">{labels.classNotSure}</option>
          </select>
        </label>
      ) : null}
      <label className="block text-small font-semibold">
        {labels.message} <span className="font-normal text-muted">{labels.optional}</span>
        <textarea name="message" rows={3} maxLength={1000} defaultValue={typed.message} className={cn(field, "rounded-[min(var(--tp-radius-control),1rem)] py-3")} {...a11y("message")} />
        {err("message")}
      </label>
      <div ref={turnstileBox} />
      {state.status === "error" && state.error !== "invalid" ? (
        <p role="alert" className="m-0 text-small font-semibold">
          {labels.errors[state.error]}
        </p>
      ) : null}
      <button type="submit" disabled={pending || waiting} className={buttonClasses("accent", "md", "w-full")}>
        {pending ? labels.sending : waiting ? labels.checking : labels.submit}
      </button>
      <p className="m-0 text-small text-muted">
        {labels.privacy}{" "}
        <a href={labels.privacyHref} className="underline underline-offset-2">
          {labels.privacyLink}
        </a>
      </p>
    </form>
  );
}
