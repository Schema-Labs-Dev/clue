import { expect } from "chai";
import { ethers } from "hardhat";
import { MockBUSD, ClueRWA, ClueMarketplace } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("ClueMarketplace", () => {
  let busd:        MockBUSD;
  let rwa:         ClueRWA;
  let market:      ClueMarketplace;

  let owner:   SignerWithAddress;
  let creator: SignerWithAddress;
  let seller:  SignerWithAddress;
  let buyer:   SignerWithAddress;
  let third:   SignerWithAddress;

  const PRICE        = ethers.parseEther("100");
  const TOTAL_SHARES = 1000n;
  const FOR_SALE     = 700n;
  const FEE_BPS      = 250n;

  let tokenId: bigint;
  let rwaAddr: string;
  let mktAddr: string;

  async function setup() {
    [owner, creator, seller, buyer, third] = await ethers.getSigners();

    const BUSDf = await ethers.getContractFactory("MockBUSD");
    busd = await BUSDf.deploy();

    const KYCf = await ethers.getContractFactory("KYCRegistry");
    const kyc  = await KYCf.deploy(owner.address);

    const RWAf = await ethers.getContractFactory("ClueRWA");
    rwa = await RWAf.deploy(
      await busd.getAddress(),
      await kyc.getAddress(),
      owner.address
    );
    rwaAddr = await rwa.getAddress();

    const Mktf = await ethers.getContractFactory("ClueMarketplace");
    market = await Mktf.deploy(
      await busd.getAddress(),
      rwaAddr,
      owner.address
    );
    mktAddr = await market.getAddress();

    // Wire marketplace into ClueRWA for dividend exclusion
    await rwa.connect(owner).setMarketplace(mktAddr);

    // Fund all accounts
    const fund = ethers.parseEther("10000000");
    for (const acc of [creator, seller, buyer, third]) {
      await busd.mint(acc.address, fund);
      await busd.connect(acc).approve(rwaAddr,  ethers.MaxUint256);
      await busd.connect(acc).approve(mktAddr,  ethers.MaxUint256);
    }

    // Create asset; seller buys 200 shares from primary
    await rwa.connect(creator).createAsset(
      "Paris Apartment Complex", "property",
      TOTAL_SHARES, FOR_SALE, PRICE, false,
      { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
    );
    tokenId = 1n;
    await rwa.connect(seller).buyPrimaryShares(tokenId, 200n);

    // Seller approves marketplace to handle their tokens
    await rwa.connect(seller).setApprovalForAll(mktAddr, true);
  }

  beforeEach(setup);

  // ─── createListing ───────────────────────────────────────────────────────

  describe("createListing()", () => {
    it("creates a listing and escrows shares", async () => {
      await market.connect(seller).createListing(tokenId, 100n, PRICE);

      const listing = await market.getListing(1n);
      expect(listing.seller).to.equal(seller.address);
      expect(listing.tokenId).to.equal(tokenId);
      expect(listing.total).to.equal(100n);
      expect(listing.remaining).to.equal(100n);
      expect(listing.pricePerShare).to.equal(PRICE);
      expect(listing.active).to.be.true;

      // Shares moved from seller to marketplace
      expect(await rwa.balanceOf(seller.address, tokenId)).to.equal(100n);
      expect(await rwa.balanceOf(mktAddr,         tokenId)).to.equal(100n);
    });

    it("emits Listed event", async () => {
      await expect(
        market.connect(seller).createListing(tokenId, 100n, PRICE)
      ).to.emit(market, "Listed")
       .withArgs(1n, seller.address, tokenId, 100n, PRICE);
    });

    it("reverts if not approved", async () => {
      await rwa.connect(seller).setApprovalForAll(mktAddr, false);
      await expect(
        market.connect(seller).createListing(tokenId, 100n, PRICE)
      ).to.be.revertedWith("Approve marketplace first");
    });

    it("reverts with insufficient balance", async () => {
      await expect(
        market.connect(seller).createListing(tokenId, 300n, PRICE) // seller only has 200
      ).to.be.revertedWith("Insufficient shares");
    });

    it("assigns sequential listing IDs", async () => {
      await market.connect(seller).createListing(tokenId, 50n, PRICE);
      await market.connect(seller).createListing(tokenId, 50n, PRICE);
      expect((await market.getListing(1n)).total).to.equal(50n);
      expect((await market.getListing(2n)).total).to.equal(50n);
    });
  });

  // ─── buyListing ──────────────────────────────────────────────────────────

  describe("buyListing()", () => {
    beforeEach(async () => {
      // Create listing: 100 shares at $100
      await market.connect(seller).createListing(tokenId, 100n, PRICE);
    });

    it("transfers shares to buyer", async () => {
      await market.connect(buyer).buyListing(1n, 100n);
      expect(await rwa.balanceOf(buyer.address, tokenId)).to.equal(100n);
    });

    it("charges buyer subtotal + 2.5% fee", async () => {
      const shares   = 100n;
      const subtotal = shares * PRICE;
      const fee      = (subtotal * FEE_BPS) / 10_000n;
      const total    = subtotal + fee;

      const before = await busd.balanceOf(buyer.address);
      await market.connect(buyer).buyListing(1n, shares);
      const after  = await busd.balanceOf(buyer.address);
      expect(before - after).to.equal(total);
    });

    it("pays seller the subtotal", async () => {
      const shares   = 100n;
      const subtotal = shares * PRICE;
      const before   = await busd.balanceOf(seller.address);
      await market.connect(buyer).buyListing(1n, shares);
      const after    = await busd.balanceOf(seller.address);
      expect(after - before).to.equal(subtotal);
    });

    it("pays platform the fee", async () => {
      const shares   = 100n;
      const subtotal = shares * PRICE;
      const fee      = (subtotal * FEE_BPS) / 10_000n;
      const before   = await busd.balanceOf(owner.address);
      await market.connect(buyer).buyListing(1n, shares);
      const after    = await busd.balanceOf(owner.address);
      expect(after - before).to.equal(fee);
    });

    it("supports partial fills", async () => {
      await market.connect(buyer).buyListing(1n, 40n);

      const listing = await market.getListing(1n);
      expect(listing.remaining).to.equal(60n);
      expect(listing.active).to.be.true;
      expect(await rwa.balanceOf(buyer.address, tokenId)).to.equal(40n);
    });

    it("deactivates listing when fully filled", async () => {
      await market.connect(buyer).buyListing(1n, 100n);
      const listing = await market.getListing(1n);
      expect(listing.active).to.be.false;
    });

    it("reverts on inactive listing", async () => {
      await market.connect(buyer).buyListing(1n, 100n); // fully fill it
      await expect(
        market.connect(buyer).buyListing(1n, 1n)
      ).to.be.revertedWith("Listing not active");
    });

    it("reverts when buying more than remaining", async () => {
      await expect(
        market.connect(buyer).buyListing(1n, 101n)
      ).to.be.revertedWith("Exceeds available");
    });

    it("reverts when seller tries to buy their own listing", async () => {
      await busd.connect(seller).approve(mktAddr, ethers.MaxUint256);
      await expect(
        market.connect(seller).buyListing(1n, 10n)
      ).to.be.revertedWith("Cannot buy own listing");
    });

    it("emits SharesSold event", async () => {
      const shares   = 100n;
      const subtotal = shares * PRICE;
      const fee      = (subtotal * FEE_BPS) / 10_000n;
      await expect(
        market.connect(buyer).buyListing(1n, shares)
      ).to.emit(market, "SharesSold")
       .withArgs(1n, buyer.address, seller.address, tokenId, shares, subtotal, fee);
    });

    it("multiple buyers can fill the same listing", async () => {
      await market.connect(buyer).buyListing(1n, 50n);
      await market.connect(third).buyListing(1n, 50n);

      const listing = await market.getListing(1n);
      expect(listing.remaining).to.equal(0n);
      expect(listing.active).to.be.false;
      expect(await rwa.balanceOf(buyer.address, tokenId)).to.equal(50n);
      expect(await rwa.balanceOf(third.address,  tokenId)).to.equal(50n);
    });
  });

  // ─── cancelListing ───────────────────────────────────────────────────────

  describe("cancelListing()", () => {
    beforeEach(async () => {
      await market.connect(seller).createListing(tokenId, 100n, PRICE);
    });

    it("returns remaining shares to seller", async () => {
      const before = await rwa.balanceOf(seller.address, tokenId);
      await market.connect(seller).cancelListing(1n);
      const after  = await rwa.balanceOf(seller.address, tokenId);
      expect(after - before).to.equal(100n);
    });

    it("deactivates the listing", async () => {
      await market.connect(seller).cancelListing(1n);
      expect((await market.getListing(1n)).active).to.be.false;
    });

    it("only returns remaining shares (after partial fill)", async () => {
      await market.connect(buyer).buyListing(1n, 60n);
      const before = await rwa.balanceOf(seller.address, tokenId);
      await market.connect(seller).cancelListing(1n);
      const after  = await rwa.balanceOf(seller.address, tokenId);
      expect(after - before).to.equal(40n); // only 40 remain
    });

    it("emits ListingCancelled event", async () => {
      await expect(
        market.connect(seller).cancelListing(1n)
      ).to.emit(market, "ListingCancelled")
       .withArgs(1n, seller.address, 100n);
    });

    it("reverts when non-seller/non-owner tries to cancel", async () => {
      await expect(
        market.connect(third).cancelListing(1n)
      ).to.be.revertedWith("Unauthorized");
    });

    it("owner (admin) can cancel any listing", async () => {
      await expect(
        market.connect(owner).cancelListing(1n)
      ).to.not.be.reverted;
    });

    it("reverts on already cancelled listing", async () => {
      await market.connect(seller).cancelListing(1n);
      await expect(
        market.connect(seller).cancelListing(1n)
      ).to.be.revertedWith("Not active");
    });
  });

  // ─── updateListingPrice ──────────────────────────────────────────────────

  describe("updateListingPrice()", () => {
    it("seller can update listing price", async () => {
      await market.connect(seller).createListing(tokenId, 100n, PRICE);
      const newPrice = ethers.parseEther("150");
      await market.connect(seller).updateListingPrice(1n, newPrice);
      expect((await market.getListing(1n)).pricePerShare).to.equal(newPrice);
    });

    it("emits ListingPriceUpdated event", async () => {
      await market.connect(seller).createListing(tokenId, 100n, PRICE);
      const newPrice = ethers.parseEther("150");
      await expect(
        market.connect(seller).updateListingPrice(1n, newPrice)
      ).to.emit(market, "ListingPriceUpdated").withArgs(1n, PRICE, newPrice);
    });

    it("non-seller cannot update price", async () => {
      await market.connect(seller).createListing(tokenId, 100n, PRICE);
      await expect(
        market.connect(buyer).updateListingPrice(1n, ethers.parseEther("50"))
      ).to.be.revertedWith("Not seller");
    });
  });

  // ─── Admin ───────────────────────────────────────────────────────────────

  describe("admin", () => {
    it("owner can update platform fee", async () => {
      await market.connect(owner).setPlatformFee(100); // 1%
      expect(await market.platformFeeBps()).to.equal(100);
    });

    it("reverts fee > 10%", async () => {
      await expect(
        market.connect(owner).setPlatformFee(1001)
      ).to.be.revertedWith("Max 10%");
    });

    it("non-owner cannot update fee", async () => {
      await expect(
        market.connect(third).setPlatformFee(100)
      ).to.be.reverted;
    });
  });
});
