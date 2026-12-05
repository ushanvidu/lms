import type { ReactNode } from "react";

/** Thin full-width notice, e.g. the demo-site disclaimer. Uses role="note", not an alert. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="bg-primary px-5 py-2 text-center text-small font-medium text-on-primary">
      {children}
    </div>
  );
}
