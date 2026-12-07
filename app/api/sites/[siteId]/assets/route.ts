import { randomUUID } from "node:crypto";
import { ANY_SITE_ROLE, siteAccess } from "@/lib/auth/access";
import { createAsset } from "@/lib/db/assets";
import { writeAudit } from "@/lib/db/site-content";
import { env, platformOrigins } from "@/lib/env";
import { checkPdf, isImageUse, MAX_UPLOAD_BYTES, MediaError, processImage } from "@/lib/media/process";
import { storage } from "@/lib/storage/provider";
import { assetUrl } from "@/lib/storage/url";

/**
 * Upload one file for a site (dashboard, phase 6). multipart/form-data:
 *   file  the image (already cropped and shrunk in the browser) or a PDF
 *   use   portrait | cover | gallery | result | document
 * Images are re-encoded by lib/media/process.ts; PDFs are checked by signature. Answers JSON:
 *   { id, url, width, height, blurDataUrl } or { error }.
 */
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(request: Request, { params }: RouteContext<"/api/sites/[siteId]/assets">) {
  const { siteId } = await params;
  // Same-origin only: the session cookie is Lax, and this checks it really is the dashboard.
  if (request.headers.get("origin") !== platformOrigins(env().PLATFORM_DOMAIN).app) return json({ error: "Forbidden" }, 403);
  const actor = await siteAccess(siteId, ANY_SITE_ROLE);
  if (!actor) return json({ error: "Not found" }, 404);
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) return json({ error: "That file is too large (4 MB at most)." }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Upload failed. Please try again." }, 400);
  }
  const file = form.get("file");
  const use = form.get("use");
  if (!(file instanceof File)) return json({ error: "Choose a file to upload." }, 400);
  const input = new Uint8Array(await file.arrayBuffer());

  try {
    if (use === "document") {
      checkPdf(input);
      const key = `sites/${siteId}/documents/${randomUUID()}.pdf`;
      await storage().put(key, input, "application/pdf");
      const asset = await createAsset(siteId, { key, mime: "application/pdf", size: input.byteLength });
      await writeAudit(siteId, { actorId: actor.userId, impersonatorId: actor.impersonatorId, action: "asset.upload", entity: "Asset", entityId: asset.id, diff: { use, size: asset.size } });
      return json({ id: asset.id, url: assetUrl(key), width: null, height: null, blurDataUrl: null, size: asset.size });
    }
    if (!isImageUse(use)) return json({ error: "Unknown upload type." }, 400);
    const image = await processImage(input, use);
    const key = `sites/${siteId}/${use}/${randomUUID()}.webp`;
    await storage().put(key, image.bytes, image.mime);
    const asset = await createAsset(siteId, { key, mime: image.mime, size: image.bytes.byteLength, width: image.width, height: image.height, blurDataUrl: image.blurDataUrl });
    await writeAudit(siteId, { actorId: actor.userId, impersonatorId: actor.impersonatorId, action: "asset.upload", entity: "Asset", entityId: asset.id, diff: { use, size: asset.size } });
    return json({ id: asset.id, url: assetUrl(key), width: image.width, height: image.height, blurDataUrl: image.blurDataUrl, size: asset.size });
  } catch (error) {
    if (error instanceof MediaError) return json({ error: error.message }, 422);
    console.error("[assets] upload failed", error);
    return json({ error: "Upload failed. Please try again." }, 500);
  }
}
