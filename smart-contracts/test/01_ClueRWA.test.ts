import { expect } from "chai";
import { ethers } from "hardhat";
import { MockBUSD, KYCRegistry, ClueRWA } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("ClueRWA", () => {
  let busd:        MockBUSD;
  let kyc:         KYCRegistry;
  let rwa:         ClueRWA;

  let owner:    SignerWithAddress; // platform deployer / fee recipient
  let creator:  SignerWithAddress; // asset tokenizer
  let buyer1:   SignerWithAddress;
  let buyer2:   SignerWithAddress;
  let stranger: SignerWithAddress;

  const ONE_YEAR     = 365 * 24 * 3600;
  const PRICE        = ethers.parseEther("100");  // $100 per share
  const TOTAL_SHARES = 1000n;
  const FOR_SALE     = 700n;
  const RETAINED     = TOTAL_SHARES - FOR_SALE;   // 300
  const FEE_BPS      = 250n;                       // 2.5%

  const kycRootHash = "0xkyc_root_hash_from_0g_storage";
  const kycDocHash  = ethers.keccak256(ethers.toUtf8Bytes("kyc-docs"));

  // Helper: verify a user via KYC
  async function verifyUser(user: SignerWithAddress) {
    await kyc.connect(owner).verify(
      user.address, 1 /* BASIC */, ONE_YEAR,
      kycDocHash, kycRootHash, true, true
    );
  }

  // Helper: create a standard property asset (returns tokenId = 1)
  async function createStandardAsset(kycRequired = false) {
    await rwa.connect(creator).createAsset(
      "Zurich Office Block A",
      "property",
      TOTAL_SHARES,
      FOR_SALE,
      PRICE,
      kycRequired,
      { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
    );
    return 1n;
  }

  beforeEach(async () => {
    [owner, creator, buyer1, buyer2, stranger] = await ethers.getSigners();

    // Deploy MockBUSD
    const BUSDFactory = await ethers.getContractFactory("MockBUSD");
    busd = await BUSDFactory.deploy();

    // Deploy KYCRegistry
    const KYCFactory = await ethers.getContractFactory("KYCRegistry");
    kyc = await KYCFactory.deploy(owner.address);

    // Deploy ClueRWA
    const RWAFactory = await ethers.getContractFactory("ClueRWA");
    rwa = await RWAFactory.deploy(
      await busd.getAddress(),
      await kyc.getAddress(),
      owner.address
    );

    // Fund accounts with test BUSD
    const fund = ethers.parseEther("1000000");
    await busd.mint(buyer1.address,  fund);
    await busd.mint(buyer2.address,  fund);
    await busd.mint(creator.address, fund);

    // Approve ClueRWA to spend BUSD
    await busd.connect(buyer1).approve(await rwa.getAddress(), ethers.MaxUint256);
    await busd.connect(buyer2).approve(await rwa.getAddress(), ethers.MaxUint256);
    await busd.connect(creator).approve(await rwa.getAddress(), ethers.MaxUint256);
  });

  // ─── createAsset ─────────────────────────────────────────────────────────

  describe("createAsset()", () => {
    it("mints sale shares to contract and retained shares to creator", async () => {
      const tokenId = await createStandardAsset();
      expect(await rwa.balanceOf(await rwa.getAddress(), tokenId)).to.equal(FOR_SALE);
      expect(await rwa.balanceOf(creator.address, tokenId)).to.equal(RETAINED);
    });

    it("stores correct asset metadata", async () => {
      const tokenId = await createStandardAsset();
      const asset   = await rwa.assets(tokenId);
      expect(asset.creator).to.equal(creator.address);
      expect(asset.name).to.equal("Zurich Office Block A");
      expect(asset.assetType).to.equal("property");
      expect(asset.totalShares).to.equal(TOTAL_SHARES);
      expect(asset.primarySaleShares).to.equal(FOR_SALE);
      expect(asset.pricePerShare).to.equal(PRICE);
      expect(asset.active).to.be.true;
    });

    it("assigns sequential token IDs", async () => {
      await createStandardAsset();
      await rwa.connect(creator).createAsset(
        "Berlin HQ", "business", 500n, 500n, PRICE, false,
        { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
      );
      expect(await rwa.balanceOf(creator.address, 1n)).to.equal(RETAINED);
      expect(await rwa.balanceOf(creator.address, 2n)).to.equal(0n);
    });

    it("allows 0 shares for sale (creator keeps all)", async () => {
      await rwa.connect(creator).createAsset(
        "Private Asset", "investment", 100n, 0n, PRICE, false,
        { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
      );
      expect(await rwa.balanceOf(creator.address, 1n)).to.equal(100n);
      expect(await rwa.balanceOf(await rwa.getAddress(), 1n)).to.equal(0n);
    });

    it("stores 0G document rootHashes", async () => {
      await rwa.connect(creator).createAsset(
        "London Flat", "property", 100n, 50n, PRICE, false,
        {
          titleDeed: "0xrootHash_titleDeed",
          ownershipCert: "0xrootHash_ownershipCert",
          valuationReport: "",
          additionalDocs: []
        }
      );
      const docs = await rwa.getDocuments(1n);
      expect(docs.titleDeed).to.equal("0xrootHash_titleDeed");
      expect(docs.ownershipCert).to.equal("0xrootHash_ownershipCert");
    });

    it("emits AssetCreated event", async () => {
      await expect(
        rwa.connect(creator).createAsset(
          "Test Asset", "property", 100n, 50n, PRICE, false,
          { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
        )
      ).to.emit(rwa, "AssetCreated").withArgs(
        1n, creator.address, "Test Asset", "property", 100n, 50n, PRICE, false
      );
    });

    it("reverts for invalid asset type", async () => {
      await expect(
        rwa.connect(creator).createAsset(
          "Bad", "real-estate", 100n, 50n, PRICE, false,
          { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
        )
      ).to.be.revertedWith("Type: property|business|investment");
    });

    it("reverts for fewer than 10 shares", async () => {
      await expect(
        rwa.connect(creator).createAsset(
          "Tiny", "property", 5n, 5n, PRICE, false,
          { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
        )
      ).to.be.revertedWith("Min 10 shares");
    });
  });

  // ─── buyPrimaryShares ────────────────────────────────────────────────────

  describe("buyPrimaryShares()", () => {
    beforeEach(async () => { await createStandardAsset(); });

    it("transfers shares to buyer", async () => {
      await rwa.connect(buyer1).buyPrimaryShares(1n, 100n);
      expect(await rwa.balanceOf(buyer1.address, 1n)).to.equal(100n);
    });

    it("reduces primary sale escrow", async () => {
      await rwa.connect(buyer1).buyPrimaryShares(1n, 100n);
      const asset = await rwa.assets(1n);
      expect(asset.primarySaleShares).to.equal(FOR_SALE - 100n);
    });

    it("charges buyer the correct total (subtotal + 2.5% fee)", async () => {
      const shares   = 100n;
      const subtotal = shares * PRICE;
      const fee      = (subtotal * FEE_BPS) / 10_000n;
      const total    = subtotal + fee;

      const before = await busd.balanceOf(buyer1.address);
      await rwa.connect(buyer1).buyPrimaryShares(1n, shares);
      const after = await busd.balanceOf(buyer1.address);
      expect(before - after).to.equal(total);
    });

    it("pays creator the subtotal (no fee)", async () => {
      const shares   = 100n;
      const subtotal = shares * PRICE;
      const before   = await busd.balanceOf(creator.address);
      await rwa.connect(buyer1).buyPrimaryShares(1n, shares);
      const after = await busd.balanceOf(creator.address);
      expect(after - before).to.equal(subtotal);
    });

    it("pays platform the fee", async () => {
      const shares   = 100n;
      const subtotal = shares * PRICE;
      const fee      = (subtotal * FEE_BPS) / 10_000n;
      const before   = await busd.balanceOf(owner.address);
      await rwa.connect(buyer1).buyPrimaryShares(1n, shares);
      const after = await busd.balanceOf(owner.address);
      expect(after - before).to.equal(fee);
    });

    it("emits PrimarySharesPurchased", async () => {
      const shares   = 50n;
      const subtotal = shares * PRICE;
      const fee      = (subtotal * FEE_BPS) / 10_000n;
      await expect(
        rwa.connect(buyer1).buyPrimaryShares(1n, shares)
      ).to.emit(rwa, "PrimarySharesPurchased")
       .withArgs(1n, buyer1.address, shares, subtotal + fee, fee);
    });

    it("reverts when not enough shares left", async () => {
      await expect(
        rwa.connect(buyer1).buyPrimaryShares(1n, FOR_SALE + 1n)
      ).to.be.revertedWith("Not enough shares");
    });

    it("reverts when KYC required and buyer not verified", async () => {
      await rwa.connect(creator).createAsset(
        "KYC Asset", "property", 100n, 100n, PRICE, true,
        { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
      );
      await expect(
        rwa.connect(buyer1).buyPrimaryShares(2n, 10n)
      ).to.be.revertedWith("KYC required");
    });

    it("allows KYC-gated purchase when user is verified", async () => {
      await rwa.connect(creator).createAsset(
        "KYC Asset", "property", 100n, 100n, PRICE, true,
        { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
      );
      await verifyUser(buyer1);
      await expect(
        rwa.connect(buyer1).buyPrimaryShares(2n, 10n)
      ).to.not.be.reverted;
    });

    it("reverts on deactivated asset", async () => {
      await rwa.connect(creator).deactivateAsset(1n);
      await expect(
        rwa.connect(buyer1).buyPrimaryShares(1n, 10n)
      ).to.be.revertedWith("Asset not active");
    });
  });

  // ─── listAdditionalShares ────────────────────────────────────────────────

  describe("listAdditionalShares()", () => {
    beforeEach(async () => {
      await createStandardAsset();
      // Approve rwa to move creator's tokens
      await rwa.connect(creator).setApprovalForAll(await rwa.getAddress(), true);
    });

    it("moves creator shares into primary escrow", async () => {
      const list = 50n;
      await rwa.connect(creator).listAdditionalShares(1n, list);
      const asset = await rwa.assets(1n);
      expect(asset.primarySaleShares).to.equal(FOR_SALE + list);
      expect(await rwa.balanceOf(creator.address, 1n)).to.equal(RETAINED - list);
    });

    it("reverts if not creator", async () => {
      await expect(
        rwa.connect(stranger).listAdditionalShares(1n, 10n)
      ).to.be.revertedWith("Not creator");
    });
  });

  // ─── uploadDividend / claimDividend ──────────────────────────────────────

  describe("dividends", () => {
    const SHARES_BOUGHT = 100n;
    let tokenId: bigint;

    beforeEach(async () => {
      tokenId = await createStandardAsset();
      await rwa.connect(buyer1).buyPrimaryShares(tokenId, SHARES_BOUGHT);
    });

    it("reverts uploadDividend when no eligible shareholders", async () => {
      // No one bought from a fresh asset with all shares for sale
      await rwa.connect(creator).createAsset(
        "Empty", "property", 100n, 100n, PRICE, false,
        { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
      );
      await expect(
        rwa.connect(creator).uploadDividend(2n, ethers.parseEther("100"))
      ).to.be.revertedWith("No eligible shareholders");
    });

    it("accumulates dividend correctly", async () => {
      // Eligible: buyer1(100) + creator(300) = 400 shares
      // primary escrow: 700 - 100 = 600 still unsold → excluded
      // eligible = 1000 - 600 (primary) - 0 (marketplace) = 400
      const dividendAmount = ethers.parseEther("400"); // $400 → $1 BUSD per eligible share

      await rwa.connect(creator).uploadDividend(tokenId, dividendAmount);

      const state = await rwa.dividendState(tokenId);

      // Accumulator stores: (amount_wei × 1e18) / eligibleShares
      // = (400e18 × 1e18) / 400 = 1e36  (= "1 BUSD per share" in X18 units)
      // Claim math: balance × accumulatedX18 / 1e18 → 1 × 1e36 / 1e18 = 1e18 = 1 BUSD ✓
      const expectedAccX18 = ethers.parseEther("400") * 10n ** 18n / 400n;
      expect(state.accumulatedX18).to.equal(expectedAccX18);
      expect(state.totalDistributed).to.equal(dividendAmount);
    });

    it("buyer earns correct dividend proportional to their shares", async () => {
      // buyer1 has 100 shares out of 400 eligible = 25%
      const dividendAmount = ethers.parseEther("400");
      await rwa.connect(creator).uploadDividend(tokenId, dividendAmount);

      const pending = await rwa.pendingDividend(tokenId, buyer1.address);
      expect(pending).to.equal(ethers.parseEther("100")); // 25% of $400
    });

    it("creator earns dividend on retained shares", async () => {
      // creator retained 300 shares = 75% of 400 eligible
      const dividendAmount = ethers.parseEther("400");
      await rwa.connect(creator).uploadDividend(tokenId, dividendAmount);

      const pending = await rwa.pendingDividend(tokenId, creator.address);
      expect(pending).to.equal(ethers.parseEther("300")); // 75% of $400
    });

    it("claimDividend transfers BUSD to holder", async () => {
      const dividendAmount = ethers.parseEther("400");
      await rwa.connect(creator).uploadDividend(tokenId, dividendAmount);

      const before = await busd.balanceOf(buyer1.address);
      await rwa.connect(buyer1).claimDividend(tokenId);
      const after  = await busd.balanceOf(buyer1.address);
      expect(after - before).to.equal(ethers.parseEther("100"));
    });

    it("cannot claim twice without new dividends", async () => {
      await rwa.connect(creator).uploadDividend(tokenId, ethers.parseEther("400"));
      await rwa.connect(buyer1).claimDividend(tokenId);
      await expect(
        rwa.connect(buyer1).claimDividend(tokenId)
      ).to.be.revertedWith("Nothing to claim");
    });

    it("accumulated across multiple uploads", async () => {
      await rwa.connect(creator).uploadDividend(tokenId, ethers.parseEther("400"));
      await rwa.connect(creator).uploadDividend(tokenId, ethers.parseEther("400"));

      const pending = await rwa.pendingDividend(tokenId, buyer1.address);
      expect(pending).to.equal(ethers.parseEther("200")); // 2 × 25% × 400
    });

    it("new buyer does NOT earn dividends from before their purchase", async () => {
      // Upload dividend before buyer2 purchases
      await rwa.connect(creator).uploadDividend(tokenId, ethers.parseEther("400"));

      // buyer2 buys AFTER dividend upload
      await rwa.connect(buyer2).buyPrimaryShares(tokenId, 50n);

      // buyer2 should have 0 pending (checkpoint set at purchase time)
      const pending = await rwa.pendingDividend(tokenId, buyer2.address);
      expect(pending).to.equal(0n);
    });

    it("buyer earns dividends uploaded AFTER their purchase", async () => {
      // buyer2 buys first
      await rwa.connect(buyer2).buyPrimaryShares(tokenId, 50n);

      // Upload after both purchases
      // eligible: buyer1(100) + buyer2(50) + creator(300) = 450
      const dividendAmount = ethers.parseEther("450");
      await rwa.connect(creator).uploadDividend(tokenId, dividendAmount);

      const pending2 = await rwa.pendingDividend(tokenId, buyer2.address);
      expect(pending2).to.equal(ethers.parseEther("50")); // 50/450 × 450 = 50
    });

    it("dividends settle correctly on share transfer", async () => {
      // Upload dividend — buyer1 earns $100
      await rwa.connect(creator).uploadDividend(tokenId, ethers.parseEther("400"));

      // buyer1 transfers all 100 shares to buyer2 (before claiming)
      await rwa.connect(buyer1).safeTransferFrom(
        buyer1.address, buyer2.address, tokenId, SHARES_BOUGHT, "0x"
      );

      // buyer1's dividends should be settled into pending (not lost on transfer)
      const pending1 = await rwa.pendingDividend(tokenId, buyer1.address);
      expect(pending1).to.equal(ethers.parseEther("100"));

      // buyer2 had no shares during the first dividend → earns nothing from it
      // (buyer2's checkpoint was set when they received shares)
      const pending2 = await rwa.pendingDividend(tokenId, buyer2.address);
      expect(pending2).to.equal(0n);

      // Upload another dividend — now buyer2 owns 100 shares
      await rwa.connect(creator).uploadDividend(tokenId, ethers.parseEther("400"));
      const pending2After = await rwa.pendingDividend(tokenId, buyer2.address);
      expect(pending2After).to.equal(ethers.parseEther("100"));
    });

    it("emits DividendUploaded event", async () => {
      const amount   = ethers.parseEther("400");
      const eligible = 400n; // 100 buyer + 300 creator
      await expect(
        rwa.connect(creator).uploadDividend(tokenId, amount)
      ).to.emit(rwa, "DividendUploaded");
    });

    it("emits DividendClaimed event", async () => {
      await rwa.connect(creator).uploadDividend(tokenId, ethers.parseEther("400"));
      await expect(
        rwa.connect(buyer1).claimDividend(tokenId)
      ).to.emit(rwa, "DividendClaimed")
       .withArgs(tokenId, buyer1.address, ethers.parseEther("100"));
    });

    it("claimDividendBatch claims across multiple assets", async () => {
      // Create second asset
      await rwa.connect(creator).createAsset(
        "Asset 2", "business", 100n, 0n, PRICE, false,
        { titleDeed: "", ownershipCert: "", valuationReport: "", additionalDocs: [] }
      );
      const tokenId2 = 2n;

      // Upload dividends to both
      await rwa.connect(creator).uploadDividend(tokenId, ethers.parseEther("400"));
      // asset2 has 100 retained by creator — buyer1 has none, can't claim
      // So only claim tokenId in batch for buyer1
      await expect(
        rwa.connect(buyer1).claimDividendBatch([tokenId])
      ).to.not.be.reverted;
    });
  });

  // ─── Documents ───────────────────────────────────────────────────────────

  describe("documents (0G Storage)", () => {
    beforeEach(async () => { await createStandardAsset(); });

    it("creator can set title deed rootHash", async () => {
      await rwa.connect(creator).setTitleDeed(1n, "0xRootHashTitleDeed");
      const docs = await rwa.getDocuments(1n);
      expect(docs.titleDeed).to.equal("0xRootHashTitleDeed");
    });

    it("creator can set ownership cert rootHash", async () => {
      await rwa.connect(creator).setOwnershipCert(1n, "0xRootHashOwnership");
      const docs = await rwa.getDocuments(1n);
      expect(docs.ownershipCert).to.equal("0xRootHashOwnership");
    });

    it("creator can set valuation report rootHash", async () => {
      await rwa.connect(creator).setValuationReport(1n, "0xRootHashValuation");
      const docs = await rwa.getDocuments(1n);
      expect(docs.valuationReport).to.equal("0xRootHashValuation");
    });

    it("creator can add additional docs", async () => {
      await rwa.connect(creator).addAdditionalDoc(1n, "0xRootHashExtra1");
      await rwa.connect(creator).addAdditionalDoc(1n, "0xRootHashExtra2");
      const docs = await rwa.getDocuments(1n);
      expect(docs.additionalDocs.length).to.equal(2);
      expect(docs.additionalDocs[0]).to.equal("0xRootHashExtra1");
    });

    it("reverts if non-creator tries to update documents", async () => {
      await expect(
        rwa.connect(stranger).setTitleDeed(1n, "0xFakeHash")
      ).to.be.revertedWith("Not creator");
    });

    it("emits DocumentUpdated event", async () => {
      await expect(
        rwa.connect(creator).setTitleDeed(1n, "0xRootHash")
      ).to.emit(rwa, "DocumentUpdated").withArgs(1n, "titleDeed", "0xRootHash");
    });

    it("reverts with empty rootHash", async () => {
      await expect(
        rwa.connect(creator).setTitleDeed(1n, "")
      ).to.be.revertedWith("Empty rootHash");
    });
  });

  // ─── Admin ───────────────────────────────────────────────────────────────

  describe("admin functions", () => {
    it("owner can update platform fee (max 10%)", async () => {
      await rwa.connect(owner).setPlatformFee(500); // 5%
      expect(await rwa.platformFeeBps()).to.equal(500);
    });

    it("reverts fee > 10%", async () => {
      await expect(rwa.connect(owner).setPlatformFee(1001)).to.be.revertedWith("Max 10%");
    });

    it("owner can set marketplace address", async () => {
      await rwa.connect(owner).setMarketplace(stranger.address);
      expect(await rwa.marketplace()).to.equal(stranger.address);
    });

    it("creator can deactivate their own asset", async () => {
      await createStandardAsset();
      await rwa.connect(creator).deactivateAsset(1n);
      expect((await rwa.assets(1n)).active).to.be.false;
    });

    it("non-creator/non-owner cannot deactivate", async () => {
      await createStandardAsset();
      await expect(
        rwa.connect(stranger).deactivateAsset(1n)
      ).to.be.revertedWith("Unauthorized");
    });
  });
});
