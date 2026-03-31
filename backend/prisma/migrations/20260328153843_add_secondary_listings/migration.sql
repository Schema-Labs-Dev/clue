-- CreateEnum
CREATE TYPE "SecondaryListingStatus" AS ENUM ('ACTIVE', 'SOLD', 'CANCELLED');

-- CreateTable
CREATE TABLE "SecondaryListing" (
    "id" TEXT NOT NULL,
    "onChainId" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "sellerAddress" TEXT NOT NULL,
    "totalShares" INTEGER NOT NULL,
    "remaining" INTEGER NOT NULL,
    "pricePerShare" DOUBLE PRECISION NOT NULL,
    "status" "SecondaryListingStatus" NOT NULL DEFAULT 'ACTIVE',
    "txHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SecondaryListing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SecondaryListing_onChainId_key" ON "SecondaryListing"("onChainId");

-- CreateIndex
CREATE INDEX "SecondaryListing_tokenId_idx" ON "SecondaryListing"("tokenId");

-- CreateIndex
CREATE INDEX "SecondaryListing_sellerAddress_idx" ON "SecondaryListing"("sellerAddress");

-- CreateIndex
CREATE INDEX "SecondaryListing_status_idx" ON "SecondaryListing"("status");

-- AddForeignKey
ALTER TABLE "SecondaryListing" ADD CONSTRAINT "SecondaryListing_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Asset"("tokenId") ON DELETE RESTRICT ON UPDATE CASCADE;
