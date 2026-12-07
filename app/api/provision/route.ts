import { jsonResponse, readSignedRequest } from "@/lib/lms/signed-request";
import { ProvisionConflict, provisionTeacher } from "@/lib/lms/provision";
import { provisionSchema } from "@/lib/validation/lms";
import { reportError } from "@/lib/monitoring/report";

/**
 * POST /api/provision: the LMS creates (or re-sends) a teacher account. Signed with
 * LMS_HMAC_SECRET (lib/lms/signature.ts). 201 when a site was created, 200 for a repeat call;
 * both return { siteId, slug, plan, dashboardUrl, siteUrl, loginUrl, loginExpiresAt }.
 */
export async function POST(request: Request) {
  const signed = await readSignedRequest(request, "provision");
  if (!signed.ok) return signed.response;
  const parsed = provisionSchema.safeParse(signed.body);
  if (!parsed.success) {
    return jsonResponse({ error: "invalid", fields: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, 422);
  }
  try {
    const result = await provisionTeacher(parsed.data);
    return jsonResponse(result, result.created ? 201 : 200);
  } catch (error) {
    if (error instanceof ProvisionConflict) return jsonResponse({ error: "conflict", message: error.message }, 409);
    await reportError(error, { source: "lms.provision" });
    return jsonResponse({ error: "server" }, 500);
  }
}
