-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "buyerAddress" TEXT NOT NULL,
    "shares" INTEGER NOT NULL,
    "pricePerShare" DOUBLE PRECISION NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'PRIMARY',
    "txHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DividendClaim" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "holderAddress" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "txHash" TEXT,
    "claimedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DividendClaim_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Purchase_buyerAddress_idx" ON "Purchase"("buyerAddress");

-- CreateIndex
CREATE INDEX "Purchase_tokenId_idx" ON "Purchase"("tokenId");

-- CreateIndex
CREATE INDEX "DividendClaim_holderAddress_idx" ON "DividendClaim"("holderAddress");

-- CreateIndex
CREATE INDEX "DividendClaim_tokenId_idx" ON "DividendClaim"("tokenId");

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Asset"("tokenId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DividendClaim" ADD CONSTRAINT "DividendClaim_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Asset"("tokenId") ON DELETE RESTRICT ON UPDATE CASCADE;
