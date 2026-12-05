-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN     "copyOverrides" JSONB NOT NULL DEFAULT '{}';
