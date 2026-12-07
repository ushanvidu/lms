import { env } from "@/lib/env";
import { storage } from "@/lib/storage/provider";

/**
 * Uploaded files in development (STORAGE_DRIVER=local): /media/{key} on every host, so
 * next/image and the share-image renderer can read them. In production files are served by R2
 * from R2_PUBLIC_URL and this route answers 404. proxy.ts leaves /media/* alone.
 */
const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png", pdf: "application/pdf" };

export async function GET(_request: Request, { params }: RouteContext<"/media/[...key]">) {
  if (env().STORAGE_DRIVER !== "local") return new Response("Not found", { status: 404 });
  const key = (await params).key.join("/");
  const type = TYPES[key.split(".").pop() ?? ""];
  const bytes = type ? await storage().get(key) : null;
  if (!bytes || !type) return new Response("Not found", { status: 404 });
  return new Response(new Blob([new Uint8Array(bytes)]), {
    headers: {
      "content-type": type,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
