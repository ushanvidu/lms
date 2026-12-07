import type { Instrumentation } from "next";

/**
 * Server errors Next.js captures (renders, route handlers, Server Actions, proxy) go to the
 * monitoring hook (lib/monitoring/report.ts). Errors our own code catches report there directly.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { reportError } = await import("@/lib/monitoring/report");
  await reportError(error, { source: `next.${context.routeType}`, path: request.path, method: request.method, routePath: context.routePath });
};
