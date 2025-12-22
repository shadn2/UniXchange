-- AlterTable
ALTER TABLE "reservations" ADD COLUMN     "reminder1hSent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reminder24hSent" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "reservations_meetingTime_idx" ON "reservations"("meetingTime");
