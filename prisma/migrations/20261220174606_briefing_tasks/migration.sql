/*
  Warnings:

  - A unique constraint covering the columns `[date]` on the table `Briefing` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Briefing" ADD COLUMN     "tasks" JSONB NOT NULL DEFAULT '[]';

-- CreateIndex
CREATE UNIQUE INDEX "Briefing_date_key" ON "Briefing"("date");
