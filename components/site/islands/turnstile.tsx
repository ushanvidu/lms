"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Cloudflare Turnstile for the public forms (lib/security/turnstile.ts). The script loads on the
 * visitor's first focus or tap inside the form, so pages that are only read never download it
 * (JS budget, D37). "interaction-only" keeps the widget invisible unless Cloudflare needs a click.
 * The widget writes its token into a hidden `cf-turnstile-response` input inside the container,
 * which the form's action receives with the other fields.
 */

type TurnstileApi = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptLoading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptLoading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")));
    script.onerror = () => {
      scriptLoading = null;
      reject(new Error("turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptLoading;
}

/** off: no widget on this site · idle: not started · checking: waiting for a token · ready · failed */
export type TurnstileStatus = "off" | "idle" | "checking" | "ready" | "failed";

export function useTurnstile(siteKey: string | null, action: "enquiry" | "resource") {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const started = useRef(false);
  const [status, setStatus] = useState<TurnstileStatus>(siteKey ? "idle" : "off");

  const start = useCallback(() => {
    if (!siteKey || started.current) return;
    started.current = true;
    setStatus("checking");
    loadTurnstile()
      .then((api) => {
        if (!container.current || widgetId.current) return;
        widgetId.current = api.render(container.current, {
          sitekey: siteKey,
          action,
          appearance: "interaction-only",
          callback: () => setStatus("ready"),
          "expired-callback": () => setStatus("checking"),
          "error-callback": () => setStatus("failed"),
        });
      })
      .catch(() => {
        started.current = false; // a later focus may retry
        setStatus("failed");
      });
  }, [siteKey, action]);

  /** Tokens are single use: get a fresh one after every submission. */
  const reset = useCallback(() => {
    if (!widgetId.current || !window.turnstile) return;
    setStatus("checking");
    window.turnstile.reset(widgetId.current);
  }, []);

  useEffect(
    () => () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    },
    [],
  );

  return { container, status, start, reset, waiting: status === "checking" };
}
