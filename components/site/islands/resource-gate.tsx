"use client";

import { useActionState, useEffect, useId } from "react";
import { requestResource } from "@/lib/actions/enquiry";
import { HONEYPOT_FIELD, type GateField, type GateState, type FormMessageError } from "@/lib/validation/lead-form";
import { buttonClasses } from "@/components/site/ui/button";
import { useTurnstile } from "@/components/site/islands/turnstile";

export type GateLabels = {
  title: string;
  lede: string;
  name: string;
  phone: string;
  submit: string;
  sending: string;
  /** Submit label while the Turnstile check runs. */
  checking: string;
  ready: string;
  download: string;
  privacy: string;
  privacyLink: string;
  privacyHref: string;
  honeypot: string;
  errors: Record<GateField | FormMessageError, string>;
};

const field = "tp-border tp-transition mt-1.5 block min-h-12 w-full rounded-control border-line-strong bg-surface px-3.5 text-body text-ink placeholder:text-muted focus-visible:border-ink";

/** "Get it free": name + phone, then the download link (Pro sites, gated resources). */
export function ResourceGate({ siteId, resourceId, locale, labels, turnstileSiteKey }: { siteId: string; resourceId: string; locale: string; labels: GateLabels; turnstileSiteKey: string | null }) {
  const [state, action, pending] = useActionState<GateState, FormData>(requestResource, { status: "idle" });
  const id = useId();
  const { container: turnstileBox, waiting, start: startTurnstile, reset } = useTurnstile(turnstileSiteKey, "resource");
  // Each answer used up the token; fetch a new one for the next try.
  useEffect(() => {
    if (state.status !== "idle") reset();
  }, [state, reset]);
  const typed = state.status === "error" ? (state.values ?? {}) : {};
  const invalid = (f: GateField) => state.status === "error" && state.fields.includes(f);
  const a11y = (f: GateField) => ({ "aria-invalid": invalid(f) || undefined, "aria-describedby": invalid(f) ? `${id}-${f}-error` : undefined });
  const err = (f: GateField) =>
    invalid(f) ? (
      <span id={`${id}-${f}-error`} className="mt-1 block text-small font-semibold">
        {labels.errors[f]}
      </span>
    ) : null;

  if (state.status === "success") {
    return (
      <div role="status" className="tp-border flex w-full flex-col items-start gap-4 rounded-card border-line bg-surface p-6 sm:p-8">
        <p className="m-0 text-lead">{labels.ready}</p>
        <a href={state.url} className={buttonClasses("accent", "md")} {...(state.external ? { rel: "noopener" } : { download: "" })}>
          {labels.download}
        </a>
      </div>
    );
  }

  return (
    <form id="get" action={action} onFocus={startTurnstile} onPointerDown={startTurnstile} className="tp-border flex w-full flex-col gap-4 rounded-card border-line bg-surface p-6 sm:p-8" noValidate>
      <div>
        <h2 className="tp-heading m-0 text-h3">{labels.title}</h2>
        <p className="m-0 mt-1 text-small text-muted">{labels.lede}</p>
      </div>
      <input type="hidden" name="siteId" value={siteId} />
      <input type="hidden" name="resourceId" value={resourceId} />
      <input type="hidden" name="locale" value={locale} />
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          {labels.honeypot}
          <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-small font-semibold">
          {labels.name}
          <input name="name" type="text" autoComplete="name" required maxLength={80} defaultValue={typed.name} className={field} {...a11y("name")} />
          {err("name")}
        </label>
        <label className="block text-small font-semibold">
          {labels.phone}
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={typed.phone} className={field} {...a11y("phone")} />
          {err("phone")}
        </label>
      </div>
      <div ref={turnstileBox} />
      {state.status === "error" && state.error !== "invalid" ? (
        <p role="alert" className="m-0 text-small font-semibold">
          {labels.errors[state.error]}
        </p>
      ) : null}
      <button type="submit" disabled={pending || waiting} className={buttonClasses("accent", "md", "w-full sm:w-auto")}>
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
