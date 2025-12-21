/*
  Warnings:

  - You are about to drop the column `expiresAt` on the `reservations` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[chatId]` on the table `reservations` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `updatedAt` to the `reports` table without a default value. This is not possible if the table is not empty.
  - Added the required column `chatId` to the `reservations` table without a default value. This is not possible if the table is not empty.
  - Added the required column `offeredPrice` to the `reservations` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `reservations` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('STUDENT', 'ADMIN', 'MODERATOR');

-- CreateEnum
CREATE TYPE "ModerationActionType" AS ENUM ('HIDE_LISTING', 'RESTORE_LISTING', 'WARN_USER', 'SUSPEND_USER', 'UNSUSPEND_USER', 'DELETE_MESSAGE', 'DISMISS_REPORT', 'ESCALATE');

-- AlterTable
ALTER TABLE "reports" ADD COLUMN     "description" TEXT,
ADD COLUMN     "evidenceUrl" TEXT,
ADD COLUMN     "messageId" TEXT,
ADD COLUMN     "riskScore" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "reservations" DROP COLUMN "expiresAt",
ADD COLUMN     "chatId" TEXT NOT NULL,
ADD COLUMN     "offeredPrice" DECIMAL(10,2) NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "meetingTime" DROP NOT NULL,
ALTER COLUMN "meetingLocation" DROP NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'STUDENT';

-- CreateTable
CREATE TABLE "moderation_actions" (
    "id" TEXT NOT NULL,
    "action" "ModerationActionType" NOT NULL,
    "reason" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reportId" TEXT,
    "moderatorId" TEXT NOT NULL,
    "targetUserId" TEXT,
    "listingId" TEXT,

    CONSTRAINT "moderation_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "moderation_actions_moderatorId_idx" ON "moderation_actions"("moderatorId");

-- CreateIndex
CREATE INDEX "moderation_actions_reportId_idx" ON "moderation_actions"("reportId");

-- CreateIndex
CREATE INDEX "moderation_actions_createdAt_idx" ON "moderation_actions"("createdAt");

-- CreateIndex
CREATE INDEX "reports_riskScore_idx" ON "reports"("riskScore");

-- CreateIndex
CREATE UNIQUE INDEX "reservations_chatId_key" ON "reservations"("chatId");

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "chats"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_moderatorId_fkey" FOREIGN KEY ("moderatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
