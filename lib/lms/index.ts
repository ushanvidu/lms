import { env } from "@/lib/env";
import { httpLmsAdapter } from "@/lib/lms/http";
import { mockLmsAdapter } from "@/lib/lms/mock";
import type { LmsAdapter } from "@/lib/lms/types";

let adapter: LmsAdapter | undefined;

/** The configured LMS driver (LMS_DRIVER). */
export function lms(): LmsAdapter {
  if (!adapter) {
    const e = env();
    adapter = e.LMS_DRIVER === "http" && e.LMS_BASE_URL ? httpLmsAdapter(e.LMS_BASE_URL) : mockLmsAdapter(e.LMS_BASE_URL, e.NODE_ENV);
  }
  return adapter;
}

export type { LmsAdapter, LmsClass } from "@/lib/lms/types";
