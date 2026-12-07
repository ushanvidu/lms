-- CreateTable
CREATE TABLE "PageViewDaily" (
    "siteId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "path" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PageViewDaily_pkey" PRIMARY KEY ("siteId","day","path")
);

-- CreateIndex
CREATE INDEX "PageViewDaily_siteId_day_idx" ON "PageViewDaily"("siteId", "day");

-- AddForeignKey
ALTER TABLE "PageViewDaily" ADD CONSTRAINT "PageViewDaily_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;
