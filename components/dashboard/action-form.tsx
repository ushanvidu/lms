"use client";

import { useActionState, useState, type ReactNode } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * A form bound to a Server Action that returns { status, message } (the custom-domain actions):
 * shows a pending state and the result. Destructive actions ask inline before submitting.
 */
export type ActionState = { status: "idle" | "ok" | "error"; message: string | null };

const VARIANT = { primary: "default", secondary: "outline", danger: "destructive" } as const;

export function ActionForm({
  action,
  siteId,
  submitLabel,
  pendingLabel,
  variant = "primary",
  confirm,
  children,
  className,
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  siteId: string;
  submitLabel: string;
  pendingLabel: string;
  variant?: keyof typeof VARIANT;
  /** Ask before submitting (destructive actions). */
  confirm?: string;
  children?: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle", message: null });
  const [asking, setAsking] = useState(false);
  return (
    <form action={formAction} className={className} onSubmit={() => setAsking(false)}>
      <input type="hidden" name="siteId" value={siteId} />
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {confirm && !asking ? (
          <Button type="button" variant={variant === "danger" ? "outline" : VARIANT[variant]} className={variant === "danger" ? "text-destructive" : undefined} onClick={() => setAsking(true)}>
            {submitLabel}
          </Button>
        ) : (
          <>
            {confirm ? <span className="text-sm">{confirm}</span> : null}
            <Button type="submit" disabled={pending} variant={VARIANT[variant]}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? pendingLabel : submitLabel}
            </Button>
            {confirm ? (
              <Button type="button" variant="ghost" onClick={() => setAsking(false)}>
                Cancel
              </Button>
            ) : null}
          </>
        )}
      </div>
      {state.message ? (
        <p role="status" className={cn("mt-2 text-sm", state.status === "error" ? "text-destructive" : "text-success")}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
