import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { env } from "@/lib/env";

/**
 * Where uploaded files live (CLAUDE.md stack): Cloudflare R2 in production, the local
 * `.uploads/` folder in development. Keys are `sites/{siteId}/{kind}/{id}.{ext}`; public URLs
 * come from lib/storage/url.ts (R2_PUBLIC_URL, or /media/* served by app/media in dev).
 */
export interface StorageProvider {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
}

export const LOCAL_UPLOADS_DIR = resolve(process.cwd(), ".uploads");

/** A key's file inside .uploads, or null if the key tries to leave it. */
export function localPath(key: string): string | null {
  if (!/^[\w\-./]+$/.test(key) || key.split("/").some((part) => part === "" || part === "." || part === "..")) return null;
  const file = resolve(LOCAL_UPLOADS_DIR, key);
  return file.startsWith(LOCAL_UPLOADS_DIR + sep) ? file : null;
}

// The local driver is for development (production uses R2): its paths are runtime values, so tell
// Turbopack not to trace the whole project into the server bundle because of them.
const local: StorageProvider = {
  async put(key, body) {
    const file = localPath(key);
    if (!file) throw new Error(`Invalid storage key: ${key}`);
    await mkdir(/*turbopackIgnore: true*/ dirname(file), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ file, body);
  },
  async get(key) {
    const file = localPath(key);
    if (!file) return null;
    try {
      return new Uint8Array(await readFile(/*turbopackIgnore: true*/ file));
    } catch {
      return null;
    }
  },
  async delete(key) {
    const file = localPath(key);
    if (file) await rm(/*turbopackIgnore: true*/ file, { force: true });
  },
};

/** R2 through its S3 API. The SDK is loaded only when the r2 driver is used. */
function r2(): StorageProvider {
  const e = env();
  const bucket = e.R2_BUCKET!;
  const client = import("@aws-sdk/client-s3").then(
    ({ S3Client }) =>
      new S3Client({
        region: "auto",
        endpoint: `https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId: e.R2_ACCESS_KEY_ID!, secretAccessKey: e.R2_SECRET_ACCESS_KEY! },
      }),
  );
  return {
    async put(key, body, contentType) {
      const { PutObjectCommand } = await import("@aws-sdk/client-s3");
      // Keys never change content (a new upload gets a new key), so browsers may keep them forever.
      await (await client).send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }));
    },
    async get(key) {
      const { GetObjectCommand } = await import("@aws-sdk/client-s3");
      try {
        const out = await (await client).send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        return out.Body ? await out.Body.transformToByteArray() : null;
      } catch {
        return null;
      }
    },
    async delete(key) {
      const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
      await (await client).send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
  };
}

let provider: StorageProvider | null = null;

export function storage(): StorageProvider {
  provider ??= env().STORAGE_DRIVER === "r2" ? r2() : local;
  return provider;
}
