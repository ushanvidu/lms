import type { ReactNode } from "react";

/** Theme decoration on a few words of a heading: gold underline, chalk stroke, blob or marker. */
export function Highlight({ children }: { children: ReactNode }) {
  return <span className="tp-highlight">{children}</span>;
}
