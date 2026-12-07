import { forSite, type Prisma } from "@/lib/db/tenant";

/** Uploaded files of one site (lib/storage). Rows are scoped by forSite like all site data. */

export const assetSelect = { id: true, key: true, mime: true, size: true, width: true, height: true, alt: true, blurDataUrl: true, createdAt: true } as const;

export async function createAsset(siteId: string, data: Omit<Prisma.AssetUncheckedCreateInput, "siteId" | "id">) {
  return forSite(siteId).asset.create({ data: { ...data, siteId }, select: assetSelect });
}

export async function findAsset(siteId: string, id: string) {
  return forSite(siteId).asset.findFirst({ where: { id }, select: assetSelect });
}

export async function listImageAssets(siteId: string, take = 60) {
  return forSite(siteId).asset.findMany({ where: { mime: { startsWith: "image/" } }, orderBy: { createdAt: "desc" }, take, select: assetSelect });
}

/** Storage used by a site: files and bytes (upload quota, app/api/sites/[siteId]/assets). */
export async function assetUsage(siteId: string): Promise<{ files: number; bytes: number }> {
  const r = await forSite(siteId).asset.aggregate({ _count: { _all: true }, _sum: { size: true } });
  return { files: r._count._all, bytes: r._sum.size ?? 0 };
}
