-- CreateEnum
CREATE TYPE "ItemCondition" AS ENUM ('NEW', 'LIKE_NEW', 'USED', 'WORN');

-- AlterTable
ALTER TABLE "listings" ADD COLUMN     "condition" "ItemCondition" NOT NULL DEFAULT 'USED';
