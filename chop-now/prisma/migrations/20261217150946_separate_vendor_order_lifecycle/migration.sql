-- CreateEnum
CREATE TYPE "VendorStatus" AS ENUM (
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'CANCELLED'
);

-- AlterTable
ALTER TABLE "Order"
ADD COLUMN "vendorStatus" "VendorStatus" NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE "VendorStatusHistory" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "status" "VendorStatus" NOT NULL,
  "note" TEXT,
  "changedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "VendorStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VendorStatusHistory_orderId_createdAt_idx"
ON "VendorStatusHistory"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "VendorStatusHistory"
ADD CONSTRAINT "VendorStatusHistory_orderId_fkey"
FOREIGN KEY ("orderId") REFERENCES "Order"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
