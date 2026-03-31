import { expect } from "chai";
import { ethers } from "hardhat";
import { KYCRegistry } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("KYCRegistry", () => {
  let kyc: KYCRegistry;
  let admin: SignerWithAddress;
  let verifier: SignerWithAddress;
  let user1: SignerWithAddress;
  let user2: SignerWithAddress;
  let stranger: SignerWithAddress;

  const ONE_YEAR   = 365 * 24 * 3600;
  const rootHash   = "0xabc123def456000000000000000000000000000000000000000000000000abcd";
  const docHash    = ethers.keccak256(ethers.toUtf8Bytes("kyc-document-bundle"));

  const KYCLevel = { NONE: 0, BASIC: 1, ENHANCED: 2, FULL: 3 };

  beforeEach(async () => {
    [admin, verifier, user1, user2, stranger] = await ethers.getSigners();
    const KYCRegistryFactory = await ethers.getContractFactory("KYCRegistry");
    kyc = await KYCRegistryFactory.deploy(admin.address);
  });

  // ─── Deployment ──────────────────────────────────────────────────────────

  describe("deployment", () => {
    it("grants DEFAULT_ADMIN_ROLE to admin", async () => {
      const role = await kyc.DEFAULT_ADMIN_ROLE();
      expect(await kyc.hasRole(role, admin.address)).to.be.true;
    });

    it("grants KYC_VERIFIER_ROLE to admin by default", async () => {
      const role = await kyc.KYC_VERIFIER_ROLE();
      expect(await kyc.hasRole(role, admin.address)).to.be.true;
    });
  });

  // ─── Role Management ─────────────────────────────────────────────────────

  describe("role management", () => {
    it("admin can add a verifier", async () => {
      await kyc.connect(admin).addVerifier(verifier.address);
      const role = await kyc.KYC_VERIFIER_ROLE();
      expect(await kyc.hasRole(role, verifier.address)).to.be.true;
    });

    it("admin can remove a verifier", async () => {
      await kyc.connect(admin).addVerifier(verifier.address);
      await kyc.connect(admin).removeVerifier(verifier.address);
      const role = await kyc.KYC_VERIFIER_ROLE();
      expect(await kyc.hasRole(role, verifier.address)).to.be.false;
    });

    it("non-admin cannot add verifier", async () => {
      await expect(
        kyc.connect(stranger).addVerifier(verifier.address)
      ).to.be.reverted;
    });
  });

  // ─── Verify ──────────────────────────────────────────────────────────────

  describe("verify()", () => {
    it("verifier can verify a user at BASIC level", async () => {
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.BASIC, ONE_YEAR,
        docHash, rootHash, true, true
      );
      expect(await kyc.isVerified(user1.address)).to.be.true;
      expect(await kyc.getLevel(user1.address)).to.equal(KYCLevel.BASIC);
    });

    it("stores 0G rootHash in the record", async () => {
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.FULL, ONE_YEAR,
        docHash, rootHash, true, true
      );
      const record = await kyc.getRecord(user1.address);
      expect(record.storageRootHash).to.equal(rootHash);
      expect(record.documentHash).to.equal(docHash);
    });

    it("emits KYCVerified event with correct args", async () => {
      const tx = await kyc.connect(admin).verify(
        user1.address, KYCLevel.ENHANCED, ONE_YEAR,
        docHash, rootHash, true, false
      );
      const receipt = await tx.wait();
      const block   = await ethers.provider.getBlock(receipt!.blockNumber);
      const expectedExpiry = block!.timestamp + ONE_YEAR;

      await expect(tx)
        .to.emit(kyc, "KYCVerified")
        .withArgs(user1.address, KYCLevel.ENHANCED, rootHash, expectedExpiry);
    });

    it("reverts if sanctions not cleared", async () => {
      await expect(
        kyc.connect(admin).verify(
          user1.address, KYCLevel.BASIC, ONE_YEAR,
          docHash, rootHash, false, true  // sanctionsCleared = false
        )
      ).to.be.revertedWith("Sanctions check required");
    });

    it("reverts if rootHash is empty", async () => {
      await expect(
        kyc.connect(admin).verify(
          user1.address, KYCLevel.BASIC, ONE_YEAR,
          docHash, "", true, true
        )
      ).to.be.revertedWith("Missing 0G rootHash");
    });

    it("reverts if caller is not a verifier", async () => {
      await expect(
        kyc.connect(stranger).verify(
          user1.address, KYCLevel.BASIC, ONE_YEAR,
          docHash, rootHash, true, true
        )
      ).to.be.reverted;
    });

    it("emits KYCLevelChanged when upgrading level", async () => {
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.BASIC, ONE_YEAR,
        docHash, rootHash, true, true
      );
      await expect(
        kyc.connect(admin).verify(
          user1.address, KYCLevel.FULL, ONE_YEAR,
          docHash, rootHash, true, true
        )
      ).to.emit(kyc, "KYCLevelChanged").withArgs(
        user1.address, KYCLevel.BASIC, KYCLevel.FULL
      );
    });
  });

  // ─── isVerified ──────────────────────────────────────────────────────────

  describe("isVerified()", () => {
    it("returns false for unverified users", async () => {
      expect(await kyc.isVerified(user1.address)).to.be.false;
    });

    it("returns true for valid, unexpired verification", async () => {
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.BASIC, ONE_YEAR,
        docHash, rootHash, true, true
      );
      expect(await kyc.isVerified(user1.address)).to.be.true;
    });

    it("returns false after expiry", async () => {
      // Verify with 1-second validity
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.BASIC, 1,
        docHash, rootHash, true, true
      );
      // Fast-forward 2 seconds
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine", []);
      expect(await kyc.isVerified(user1.address)).to.be.false;
    });
  });

  // ─── Revoke ──────────────────────────────────────────────────────────────

  describe("revoke()", () => {
    it("verifier can revoke a user", async () => {
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.BASIC, ONE_YEAR,
        docHash, rootHash, true, true
      );
      await kyc.connect(admin).revoke(user1.address, "Sanctions hit");
      expect(await kyc.isVerified(user1.address)).to.be.false;
    });

    it("emits KYCRevoked event", async () => {
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.BASIC, ONE_YEAR,
        docHash, rootHash, true, true
      );
      await expect(
        kyc.connect(admin).revoke(user1.address, "Fraud detected")
      ).to.emit(kyc, "KYCRevoked").withArgs(user1.address, "Fraud detected");
    });

    it("reverts revoking an unverified user", async () => {
      await expect(
        kyc.connect(admin).revoke(user2.address, "test")
      ).to.be.revertedWith("Not verified");
    });
  });

  // ─── requireKYC ──────────────────────────────────────────────────────────

  describe("requireKYC()", () => {
    it("does not revert for verified user meeting minimum level", async () => {
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.ENHANCED, ONE_YEAR,
        docHash, rootHash, true, true
      );
      await expect(
        kyc.requireKYC(user1.address, KYCLevel.BASIC)
      ).to.not.be.reverted;
    });

    it("reverts for insufficient level", async () => {
      await kyc.connect(admin).verify(
        user1.address, KYCLevel.BASIC, ONE_YEAR,
        docHash, rootHash, true, true
      );
      await expect(
        kyc.requireKYC(user1.address, KYCLevel.FULL)
      ).to.be.revertedWith("Insufficient KYC level");
    });

    it("reverts for unverified user", async () => {
      await expect(
        kyc.requireKYC(user2.address, KYCLevel.BASIC)
      ).to.be.revertedWith("Not KYC verified");
    });
  });
});
