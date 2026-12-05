-- AlterTable
ALTER TABLE "TeacherProfile" ADD COLUMN     "heroBadge" JSONB,
ADD COLUMN     "stats" JSONB NOT NULL DEFAULT '[]';
