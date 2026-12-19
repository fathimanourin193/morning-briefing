-- CreateEnum
CREATE TYPE "RuleAction" AS ENUM ('important', 'mute');

-- CreateTable
CREATE TABLE "Rule" (
    "id" SERIAL NOT NULL,
    "sender" TEXT NOT NULL,
    "action" "RuleAction" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Rule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Rule_sender_key" ON "Rule"("sender");
