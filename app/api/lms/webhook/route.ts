import { jsonResponse, readSignedRequest } from "@/lib/lms/signed-request";
import { applyWebhookEvents } from "@/lib/lms/webhook";
import { webhookSchema } from "@/lib/validation/lms";
import { reportError } from "@/lib/monitoring/report";

/**
 * POST /api/lms/webhook: class seat/status updates, class removals and plan changes from the LMS,
 * signed like /api/provision. Body: { events: [...] } (lib/validation/lms.ts). Answers
 * { results: [{ index, status: "applied" | "ignored", reason? }] }.
 */
export async function POST(request: Request) {
  const signed = await readSignedRequest(request, "lms-webhook");
  if (!signed.ok) return signed.response;
  const parsed = webhookSchema.safeParse(signed.body);
  if (!parsed.success) {
    return jsonResponse({ error: "invalid", fields: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, 422);
  }
  try {
    return jsonResponse({ results: await applyWebhookEvents(parsed.data.events) });
  } catch (error) {
    await reportError(error, { source: "lms.webhook" });
    return jsonResponse({ error: "server" }, 500);
  }
}
