-- CreateEnum
CREATE TYPE "EmailPriority" AS ENUM ('high', 'medium', 'low');

-- AlterTable
ALTER TABLE "Email" ADD COLUMN     "priority" "EmailPriority",
ADD COLUMN     "summary" TEXT;
