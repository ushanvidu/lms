"use client";

import { useActionState, type ReactNode } from "react";

/**
 * A form bound to a Server Action that returns { status, message }: shows a pending label and the
 * result. Phase 6 replaces the dashboard forms with shadcn/ui + React Hook Form.
 */
export type ActionState = { status: "idle" | "ok" | "error"; message: string | null };

const buttonClass = {
  primary: "rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900",
  secondary: "rounded-md border border-neutral-300 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-neutral-700",
  danger: "rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 disabled:opacity-50 dark:border-red-800 dark:text-red-400",
} as const;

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
  variant?: keyof typeof buttonClass;
  /** Ask before submitting (destructive actions). */
  confirm?: string;
  children?: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle", message: null });
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      <input type="hidden" name="siteId" value={siteId} />
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <button type="submit" disabled={pending} className={buttonClass[variant]}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
      {state.message ? (
        <p role="status" className={`mt-2 text-sm ${state.status === "error" ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
