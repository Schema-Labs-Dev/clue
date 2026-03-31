import { expect } from "chai";
import { ethers } from "hardhat";
import { MockBUSD, KYCRegistry, ClueRWA, ClueMarketplace } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

/**
 * Integration Test: Full RWA Asset Lifecycle
 *
 * Scenario: A 1,000-share property is tokenized.
 *   - Creator retains 300 shares, lists 700 for primary sale
 *   - Alice buys 200 shares from primary sale
 *   - Bob buys 100 shares from primary sale
 *   - Creator uploads $500 dividend (rental income)
 *   - Alice lists 100 of her shares on the secondary market
 *   - Charlie buys 50 of Alice's listed shares
 *   - Creator uploads another $500 dividend
 *   - All parties claim their dividends
 */
describe("Integration: Full Asset Lifecycle", () => {
  let busd:   MockBUSD;
  let kyc:    KYCRegistry;
  let rwa:    ClueRWA;
  let market: ClueMarketplace;

  let owner:   SignerWithAddress; // platform
  let creator: SignerWithAddress; // asset tokenizer
  let alice:   SignerWithAddress; // primary buyer, then secondary seller
  let bob:     SignerWithAddress; // primary buyer
  let charlie: SignerWithAddress; // secondary buyer

  const PRICE     = ethers.parseEther("100"); // $100/share
  const TOTAL     = 1000n;
  const FOR_SALE  = 700n;
  const RETAINED  = 300n;

  let rwaAddr: string;
  let mktAddr: string;
  let tokenId: bigint;

  before(async () => {
    [owner, creator, alice, bob, charlie] = await ethers.getSigners();

    // ── Deploy ──────────────────────────────────────────────────────────────
    const BUSDf = await ethers.getContractFactory("MockBUSD");
    busd = await BUSDf.deploy();

    const KYCf = await ethers.getContractFactory("KYCRegistry");
    kyc  = await KYCf.deploy(owner.address);

    const RWAf = await ethers.getContractFactory("ClueRWA");
    rwa = await RWAf.deploy(await busd.getAddress(), await kyc.getAddress(), owner.address);
    rwaAddr = await rwa.getAddress();

    const Mktf = await ethers.getContractFactory("ClueMarketplace");
    market = await Mktf.deploy(await busd.getAddress(), rwaAddr, owner.address);
    mktAddr = await market.getAddress();

    await rwa.connect(owner).setMarketplace(mktAddr);

    // ── Fund accounts ───────────────────────────────────────────────────────
    const fund = ethers.parseEther("10000000");
    for (const acc of [creator, alice, bob, charlie]) {
      await busd.mint(acc.address, fund);
      await busd.connect(acc).approve(rwaAddr,  ethers.MaxUint256);
      await busd.connect(acc).approve(mktAddr,  ethers.MaxUint256);
    }
  });

  // ── Step 1: Tokenize the asset ───────────────────────────────────────────

  it("Step 1: Creator tokenizes a property asset with 0G document hashes", async () => {
    await rwa.connect(creator).createAsset(
      "Amsterdam Canal House", "property",
      TOTAL, FOR_SALE, PRICE, false,
      {
        titleDeed:       "0x0g_rootHash_titleDeed_encrypted",
        ownershipCert:   "0x0g_rootHash_ownershipCert_encrypted",
        valuationReport: "0x0g_rootHash_valuation_encrypted",
        additionalDocs:  []
      }
    );
    tokenId = 1n;

    // Contract holds 700 sale shares; creator retains 300
    expect(await rwa.balanceOf(rwaAddr,           tokenId)).to.equal(FOR_SALE);
    expect(await rwa.balanceOf(creator.address,   tokenId)).to.equal(RETAINED);

    const docs = await rwa.getDocuments(tokenId);
    expect(docs.titleDeed).to.equal("0x0g_rootHash_titleDeed_encrypted");

    console.log("    ✓ Asset tokenized — tokenId:", tokenId.toString());
    console.log("    ✓ 0G document rootHashes stored on-chain");
  });

  // ── Step 2: Primary sale ─────────────────────────────────────────────────

  it("Step 2: Alice and Bob buy shares from primary sale", async () => {
    await rwa.connect(alice).buyPrimaryShares(tokenId, 200n);
    await rwa.connect(bob).buyPrimaryShares(tokenId,   100n);

    expect(await rwa.balanceOf(alice.address, tokenId)).to.equal(200n);
    expect(await rwa.balanceOf(bob.address,   tokenId)).to.equal(100n);

    const asset = await rwa.assets(tokenId);
    expect(asset.primarySaleShares).to.equal(700n - 200n - 100n); // 400 remaining

    console.log("    ✓ Alice: 200 shares, Bob: 100 shares");
  });

  // ── Step 3: First dividend upload ────────────────────────────────────────

  it("Step 3: Creator uploads $600 rental income dividend", async () => {
    // Eligible shares at this point:
    //   Alice: 200, Bob: 100, Creator: 300 = 600
    //   Primary escrow: 400 (not eligible)
    //   Marketplace: 0
    const dividendAmount = ethers.parseEther("600"); // $1 per eligible share
    await rwa.connect(creator).uploadDividend(tokenId, dividendAmount);

    // Each eligible share earns $1
    expect(await rwa.pendingDividend(tokenId, alice.address)).to.equal(
      ethers.parseEther("200")   // 200 shares × $1
    );
    expect(await rwa.pendingDividend(tokenId, bob.address)).to.equal(
      ethers.parseEther("100")   // 100 shares × $1
    );
    expect(await rwa.pendingDividend(tokenId, creator.address)).to.equal(
      ethers.parseEther("300")   // 300 shares × $1
    );

    console.log("    ✓ $600 distributed: Alice $200, Bob $100, Creator $300");
  });

  // ── Step 4: Alice lists shares on secondary market ────────────────────────

  it("Step 4: Alice lists 100 shares on secondary market (at $120/share)", async () => {
    await rwa.connect(alice).setApprovalForAll(mktAddr, true);
    await market.connect(alice).createListing(tokenId, 100n, ethers.parseEther("120"));

    expect(await rwa.balanceOf(alice.address, tokenId)).to.equal(100n); // 100 left after listing
    expect(await rwa.balanceOf(mktAddr,       tokenId)).to.equal(100n); // in escrow

    // Alice's $200 dividend was settled when she transferred to marketplace
    // (ClueRWA._update hook fires)
    const pending = await rwa.pendingDividend(tokenId, alice.address);
    expect(pending).to.equal(ethers.parseEther("200")); // still unclaimed, settled

    console.log("    ✓ Alice listed 100 shares @ $120; 100 shares still in her wallet");
    console.log("    ✓ Alice's $200 dividend preserved (settled in _update hook)");
  });

  // ── Step 5: Charlie buys from Alice's listing ─────────────────────────────

  it("Step 5: Charlie buys 50 shares from Alice's listing", async () => {
    const listingId = 1n;
    const shares    = 50n;
    const price     = ethers.parseEther("120");
    const subtotal  = shares * price;
    const fee       = (subtotal * 250n) / 10_000n;
    const total     = subtotal + fee;

    const aliceBefore   = await busd.balanceOf(alice.address);
    const charlieBefore = await busd.balanceOf(charlie.address);

    await market.connect(charlie).buyListing(listingId, shares);

    const aliceAfter   = await busd.balanceOf(alice.address);
    const charlieAfter = await busd.balanceOf(charlie.address);

    expect(charlieBefore - charlieAfter).to.equal(total);    // Charlie paid total
    expect(aliceAfter - aliceBefore).to.equal(subtotal);     // Alice received subtotal
    expect(await rwa.balanceOf(charlie.address, tokenId)).to.equal(50n);

    console.log("    ✓ Charlie bought 50 shares for", ethers.formatEther(total), "BUSD");
    console.log("    ✓ Alice received", ethers.formatEther(subtotal), "BUSD from sale");
  });

  // ── Step 6: Second dividend upload ───────────────────────────────────────

  it("Step 6: Creator uploads second $550 dividend", async () => {
    // Eligible shares after Step 5:
    //   Alice: 100 (she kept 100, 50 remaining in marketplace)
    //   Bob: 100
    //   Charlie: 50
    //   Creator: 300
    //   Marketplace (listing remaining): 50 (excluded)
    //   Primary escrow: 400 (excluded)
    //   ELIGIBLE = 100 + 100 + 50 + 300 = 550

    const dividendAmount = ethers.parseEther("550"); // $1 per eligible share
    await rwa.connect(creator).uploadDividend(tokenId, dividendAmount);

    const alicePending   = await rwa.pendingDividend(tokenId, alice.address);
    const bobPending     = await rwa.pendingDividend(tokenId, bob.address);
    const charliePending = await rwa.pendingDividend(tokenId, charlie.address);

    // Alice: $200 (from div1) + $100 (from div2 on 100 shares) = $300
    expect(alicePending).to.equal(ethers.parseEther("300"));
    // Bob: $100 (from div1) + $100 (from div2) = $200
    expect(bobPending).to.equal(ethers.parseEther("200"));
    // Charlie: $0 (div1 before purchase) + $50 (div2 on 50 shares) = $50
    expect(charliePending).to.equal(ethers.parseEther("50"));

    console.log("    ✓ Second dividend distributed:");
    console.log("      Alice: $300 total | Bob: $200 total | Charlie: $50 total");
  });

  // ── Step 7: All parties claim ─────────────────────────────────────────────

  it("Step 7: All shareholders claim their dividends", async () => {
    const aliceBefore   = await busd.balanceOf(alice.address);
    const bobBefore     = await busd.balanceOf(bob.address);
    const charlieBefore = await busd.balanceOf(charlie.address);
    const creatorBefore = await busd.balanceOf(creator.address);

    await rwa.connect(alice).claimDividend(tokenId);
    await rwa.connect(bob).claimDividend(tokenId);
    await rwa.connect(charlie).claimDividend(tokenId);
    await rwa.connect(creator).claimDividend(tokenId);

    expect((await busd.balanceOf(alice.address))   - aliceBefore).to.equal(ethers.parseEther("300"));
    expect((await busd.balanceOf(bob.address))     - bobBefore).to.equal(ethers.parseEther("200"));
    expect((await busd.balanceOf(charlie.address)) - charlieBefore).to.equal(ethers.parseEther("50"));
    // Creator: 300×$1 (div1) + 300×$1 (div2) = $600
    expect((await busd.balanceOf(creator.address)) - creatorBefore).to.equal(ethers.parseEther("600"));

    console.log("    ✓ Claims: Alice $300 | Bob $200 | Charlie $50 | Creator $600");
    console.log("    ✓ Total claimed: $1,150 of $1,150 distributed");
  });

  // ── Step 8: Charlie cancels remaining listing + post-cancel dividend ───────

  it("Step 8: Alice cancels the remaining 50-share listing", async () => {
    await market.connect(alice).cancelListing(1n);

    // 50 shares return to Alice
    expect(await rwa.balanceOf(alice.address, tokenId)).to.equal(150n); // 100 + 50 back
    expect(await rwa.balanceOf(mktAddr,       tokenId)).to.equal(0n);

    console.log("    ✓ Alice recovered 50 shares; now holds 150 total");
  });

  it("Step 9: Creator adds a valuation update to 0G Storage", async () => {
    await rwa.connect(creator).setValuationReport(
      tokenId,
      "0x0g_rootHash_updated_valuation_Q2_2026_encrypted"
    );
    const docs = await rwa.getDocuments(tokenId);
    expect(docs.valuationReport).to.equal(
      "0x0g_rootHash_updated_valuation_Q2_2026_encrypted"
    );
    console.log("    ✓ Updated valuation rootHash stored — verifiable on 0G Storage");
  });

  it("Step 10: Final share distribution check", async () => {
    // Alice: 150 (she got 50 back from listing)
    // Bob: 100
    // Charlie: 50
    // Creator: 300
    // Primary escrow: 400
    expect(await rwa.balanceOf(alice.address,   tokenId)).to.equal(150n);
    expect(await rwa.balanceOf(bob.address,     tokenId)).to.equal(100n);
    expect(await rwa.balanceOf(charlie.address, tokenId)).to.equal(50n);
    expect(await rwa.balanceOf(creator.address, tokenId)).to.equal(300n);
    expect(await rwa.balanceOf(rwaAddr,         tokenId)).to.equal(400n);
    expect(
      150n + 100n + 50n + 300n + 400n
    ).to.equal(TOTAL);

    console.log("    ✓ All shares accounted for — total:", TOTAL.toString());
    console.log("\n    ════════════════════════════════════════");
    console.log("    LIFECYCLE COMPLETE — All checks passed ✓");
    console.log("    ════════════════════════════════════════");
  });
});
