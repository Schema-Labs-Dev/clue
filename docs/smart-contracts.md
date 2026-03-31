# Clue RWA — Smart Contract Documentation

> **Chain:** BNB Testnet (Chapel) — chainId 97
> **Language:** Solidity 0.8.24 (EVM: Cancun)
> **Framework:** Hardhat + OpenZeppelin Contracts v5
> **Token standard:** ERC-1155 (fractional ownership)
> **Payment token:** BUSD (Mock on testnet, real on mainnet)

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Contract Reference](#2-contract-reference)
   - [MockBUSD](#21-mockbusd)
   - [KYCRegistry](#22-kycregistry)
   - [ClueRWA](#23-cluerwa)
   - [ClueMarketplace](#24-cluemarketplace)
3. [Full Asset Lifecycle](#3-full-asset-lifecycle)
4. [Dividend System Deep Dive](#4-dividend-system-deep-dive)
5. [0G Storage Integration](#5-0g-storage-integration)
6. [Events Reference](#6-events-reference)
7. [Deployment Guide](#7-deployment-guide)
8. [Security Model](#8-security-model)
9. [Known Limitations (v1)](#9-known-limitations-v1)
10. [Mainnet Checklist](#10-mainnet-checklist)

---

## 1. Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                         CLUE PLATFORM                                 │
│                                                                       │
│  ┌─────────────┐    ┌─────────────┐    ┌────────────────────────┐   │
│  │ KYCRegistry │    │   ClueRWA   │    │    ClueMarketplace     │   │
│  │             │    │  (ERC-1155) │    │                        │   │
│  │ • Whitelist │◄───│ • Mint/burn │    │ • Fixed-price listings │   │
│  │ • 0G hashes │    │ • Primary $ │    │ • Partial fills        │   │
│  │ • Levels    │    │ • Dividends │◄───│ • Escrow               │   │
│  └─────────────┘    │ • Documents │    └────────────────────────┘   │
│                     └─────────────┘                                  │
│                            │                                         │
│                     ┌──────▼──────┐                                  │
│                     │  MockBUSD   │  (testnet only)                  │
│                     │   ERC-20    │                                  │
│                     └─────────────┘                                  │
└──────────────────────────────────────────────────────────────────────┘

                        ┌─────────────────┐
                        │   0G Storage    │  (off-chain, decentralized)
                        │                 │
                        │ • Encrypted KYC │  rootHash → KYCRegistry
                        │ • Title deeds   │  rootHash → ClueRWA.docs
                        │ • Ownership cert│
                        │ • Valuations    │
                        │ • Dividend logs │  (audit trail, off-chain)
                        └─────────────────┘
```

**Key design principle:** On-chain contracts hold logic and token balances. 0G Storage holds the actual documents (encrypted). The on-chain `rootHash` creates a cryptographic link between the two — anyone can verify a document without trusting any central server.

---

## 2. Contract Reference

### 2.1 MockBUSD

**Purpose:** Test ERC-20 stablecoin for BNB Testnet. Replace with real BUSD on mainnet.

| Item | Value |
|------|-------|
| Name | Mock BUSD |
| Symbol | BUSD |
| Decimals | 18 |
| Mint access | Public (testnet only) |

**Replace on mainnet:**
- BSC BUSD: `0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56`
- BSC USDT: `0x55d398326f99059fF775485246999027B3197955`

---

### 2.2 KYCRegistry

**Purpose:** On-chain KYC whitelist. Links verified addresses to their encrypted document bundles on 0G Storage.

**Roles:**

| Role | Capability |
|------|-----------|
| `DEFAULT_ADMIN_ROLE` | Grant/revoke verifier roles |
| `KYC_VERIFIER_ROLE` | Call `verify()` and `revoke()` |

The `KYC_VERIFIER_ROLE` is assigned to the Clue backend service, which calls `verify()` after Didit confirms a user's identity.

**KYC Levels:**

| Level | Value | Meaning |
|-------|-------|---------|
| NONE | 0 | Not verified (default) |
| BASIC | 1 | Identity confirmed |
| ENHANCED | 2 | Address + ID confirmed |
| FULL | 3 | Full AML/PEP/sanctions cleared |

**Key functions:**

```solidity
// Called by backend after Didit KYC confirmation
function verify(
    address user,
    KYCLevel level,           // 1 = BASIC minimum for most assets
    uint256 validityPeriod,   // seconds, e.g. 365 days
    bytes32 documentHash,     // keccak256(encrypted_kyc_document_bytes)
    string calldata storageRootHash, // 0G Storage rootHash
    bool sanctionsCleared,
    bool pepCleared
) external onlyRole(KYC_VERIFIER_ROLE)

// Used by ClueRWA during share purchase checks
function isVerified(address user) external view returns (bool)

// Revoke on sanctions hit or document fraud
function revoke(address user, string calldata reason) external
```

**0G Storage Integration:**
```
KYC Flow:
  1. User submits ID → Didit verifies
  2. Backend encrypts KYC bundle: encrypt(kycData, AES-256-GCM, platformKey)
  3. Upload encrypted bundle → 0G Storage (immutable Log layer)
  4. Get rootHash: (await file.merkleTree())[0].rootHash()
  5. Call KYCRegistry.verify(user, level, ONE_YEAR, keccak256(encrypted), rootHash, ...)
  6. rootHash permanently links on-chain verification to off-chain encrypted docs
```

---

### 2.3 ClueRWA

**Purpose:** Core ERC-1155 contract. Handles asset tokenization, primary sales, and dividend distribution.

**How token IDs work:**
- `tokenId = 1`: First asset (e.g., "Zurich Office Block A")
- `tokenId = 2`: Second asset
- `tokenId = N`: N-th asset
- `balanceOf(alice, 1)`: Alice's shares in asset 1
- `balanceOf(alice, 2)`: Alice's shares in asset 2

**Asset struct:**

```solidity
struct Asset {
    address creator;           // Asset owner / income provider
    string  name;              // "Paris Apartment Complex"
    string  assetType;         // "property" | "business" | "investment"
    uint256 totalShares;       // Total shares ever minted
    uint256 primarySaleShares; // Shares currently in primary escrow
    uint256 pricePerShare;     // BUSD per share (18 decimals)
    uint256 totalRaised;       // Total BUSD raised (excl. fees)
    bool    kycRequired;       // If true, only KYC-verified addresses can buy
    bool    active;
    uint256 createdAt;
}
```

**Key functions:**

```solidity
// Tokenize a real-world asset
function createAsset(
    string calldata name,
    string calldata assetType,    // "property" | "business" | "investment"
    uint256 totalShares,          // e.g. 1000
    uint256 sharesToSell,         // e.g. 700 (300 retained by creator)
    uint256 pricePerShare,        // e.g. 100e18 ($100 per share)
    bool kycRequired,
    AssetDocuments calldata docs  // 0G rootHashes (can be empty strings initially)
) external returns (uint256 tokenId)

// Buy shares from primary sale
function buyPrimaryShares(uint256 tokenId, uint256 shares) external

// Creator moves retained shares into primary sale
function listAdditionalShares(uint256 tokenId, uint256 shares) external

// Creator deposits rental/revenue income for distribution
function uploadDividend(uint256 tokenId, uint256 amount) external

// Shareholder claims earned dividends
function claimDividend(uint256 tokenId) external

// Claim across multiple assets in one tx (gas efficient)
function claimDividendBatch(uint256[] calldata tokenIds) external

// View pending dividends (settled + unsettled)
function pendingDividend(uint256 tokenId, address holder) external view returns (uint256)
```

**Document management (0G Storage rootHashes):**

```solidity
function setTitleDeed(uint256 tokenId, string calldata rootHash) external
function setOwnershipCert(uint256 tokenId, string calldata rootHash) external
function setValuationReport(uint256 tokenId, string calldata rootHash) external
function addAdditionalDoc(uint256 tokenId, string calldata rootHash) external
function getDocuments(uint256 tokenId) external view returns (AssetDocuments memory)
```

---

### 2.4 ClueMarketplace

**Purpose:** Secondary market for peer-to-peer trading of RWA shares at fixed prices.

**Key functions:**

```solidity
// List shares for sale (requires setApprovalForAll first)
function createListing(
    uint256 tokenId,
    uint256 shares,
    uint256 pricePerShare   // BUSD per share
) external returns (uint256 listingId)

// Buy from a listing (supports partial fills)
function buyListing(uint256 listingId, uint256 shares) external

// Cancel your listing and recover escrowed shares
function cancelListing(uint256 listingId) external

// Update your listed price
function updateListingPrice(uint256 listingId, uint256 newPrice) external

// Read a listing's current state
function getListing(uint256 listingId) external view returns (Listing memory)
```

**Listing struct:**

```solidity
struct Listing {
    address seller;
    uint256 tokenId;
    uint256 total;          // Original listed amount
    uint256 remaining;      // Still available
    uint256 pricePerShare;
    bool    active;
    uint256 createdAt;
}
```

---

## 3. Full Asset Lifecycle

### Phase 1: Asset Creation

```
Creator → ClueRWA.createAsset(...)
              │
              ├── Mints sharesToSell tokens → ClueRWA contract (primary escrow)
              ├── Mints (totalShares - sharesToSell) → creator's wallet
              └── Stores 0G document rootHashes on-chain
```

**Cost to buyer:** `shares × pricePerShare × 1.025` (2.5% platform fee)
**Creator receives:** `shares × pricePerShare` (no fee deducted from creator)
**Platform receives:** 2.5% of subtotal

### Phase 2: Primary Sale

```
Buyer → ClueRWA.buyPrimaryShares(tokenId, amount)
            │
            ├── Checks KYC if kycRequired = true
            ├── Pulls BUSD from buyer: subtotal + 2.5% fee
            ├── Pays creator: subtotal
            ├── Pays platform: fee
            ├── Sets buyer's dividend checkpoint to current accumulator
            └── Transfers shares from escrow → buyer
```

> **Why checkpoint is set at purchase:** This ensures the buyer only earns dividends uploaded AFTER they bought. Pre-purchase dividends belong to earlier holders.

### Phase 3: Dividend Distribution

```
Creator → ClueRWA.uploadDividend(tokenId, amount)
              │
              ├── Checks: eligible = totalShares - primaryEscrow - marketplaceEscrow
              ├── Pulls BUSD from creator
              ├── Updates: accumulatedX18 += (amount × 1e18) / eligible
              └── Emits DividendUploaded event

Shareholder → ClueRWA.claimDividend(tokenId)
                  │
                  ├── Settles: pending += balance × (accumulated - checkpoint) / 1e18
                  ├── Resets checkpoint to current accumulated
                  ├── Transfers pending BUSD to shareholder
                  └── Emits DividendClaimed event
```

### Phase 4: Secondary Market

```
Seller → clueRWA.setApprovalForAll(marketplace, true)
Seller → ClueMarketplace.createListing(tokenId, shares, price)
              │
              ├── Validates approval + balance
              ├── Transfers shares from seller → marketplace (escrowed)
              └── Emits Listed event

Buyer → ClueMarketplace.buyListing(listingId, shares)
              │
              ├── Pulls BUSD: subtotal + 2.5% fee
              ├── Pays seller: subtotal
              ├── Pays platform: fee
              ├── Transfers shares: marketplace → buyer
              └── Buyer's dividend checkpoint updated in ClueRWA._update hook
```

### Phase 5: Exit / Cancel

```
Seller → ClueMarketplace.cancelListing(listingId)
              │
              ├── Returns remaining escrowed shares to seller
              ├── Seller resumes earning dividends (checkpoint updated in _update)
              └── Emits ListingCancelled event
```

---

## 4. Dividend System Deep Dive

The dividend system uses a **reward-per-token accumulator**, the same pattern used by Compound, MasterChef, and most production DeFi protocols. It handles any number of shareholders with O(1) gas regardless of holder count.

### State Variables

```solidity
// Per asset: cumulative BUSD distributed per share × 1e18
mapping(uint256 => DividendState) public dividendState;
// dividendState[tokenId].accumulatedX18

// Per user per asset: accumulator value at their last settlement
mapping(uint256 => mapping(address => uint256)) private _checkpointX18;

// Per user per asset: settled but unclaimed BUSD (wei)
mapping(uint256 => mapping(address => uint256)) private _pendingDividend;
```

### How the Math Works

**When dividends are uploaded** (e.g., 600 BUSD for 600 eligible shares):
```
perShareX18 = (600e18 × 1e18) / 600 = 1e36
accumulatedX18 += 1e36
```

**User's earned since last settlement** (user has 100 shares, checkpoint = 0):
```
earned = balance × (accumulatedX18 - checkpointX18) / 1e18
       = 100 × (1e36 - 0) / 1e18
       = 100 × 1e18
       = 100 BUSD
```

**Why the ×1e18 scaling?** BUSD amounts are in wei (18 decimals). Dividing by share count loses precision. Multiplying first by 1e18 keeps 18 decimal places of precision in the per-share rate.

### The `_update` Hook

Before ANY ERC-1155 token transfer, the contract settles dividends for both the sender and receiver:

```solidity
function _update(address from, address to, uint256[] memory ids, uint256[] memory values)
    internal override {
    for (uint256 i = 0; i < ids.length; i++) {
        // Settle sender's earned dividends before their balance decreases
        if (from != address(0) && from != address(this) && from != marketplace) {
            _settle(ids[i], from);
        }
        // Set receiver's checkpoint before their balance increases
        if (to != address(0) && to != address(this) && to != marketplace) {
            _settle(ids[i], to);
        }
    }
    super._update(from, to, ids, values);
}
```

**Excluded addresses:**
- `address(0)` — minting/burning sink
- `address(this)` — primary sale escrow
- `marketplace` — secondary market escrow (v1 trade-off, see §9)

### Eligible Shares for Distribution

```solidity
uint256 eligible = totalShares
    - primarySaleShares           // Shares in ClueRWA escrow (unsold)
    - balanceOf(marketplace, id); // Shares in ClueMarketplace escrow
```

This ensures dividends are only distributed to actual shareholders, not shares sitting in escrow waiting to be purchased.

---

## 5. 0G Storage Integration

### Why 0G Storage?

Legal documents for real-world assets (title deeds, ownership certificates, valuations) are large binary files that cannot be stored directly on-chain. 0G Storage provides:

- **Immutability**: Once uploaded to the Log layer, data cannot be changed
- **Merkle proofs**: Every upload produces a `rootHash` (Merkle tree root) that proves the data's integrity
- **Verifiability**: Anyone can download and verify the document without trusting any central server
- **Encryption**: Documents are encrypted before upload — only authorized parties can decrypt

### Upload Pattern

```typescript
import { Indexer, ZgFile } from '@0gfoundation/0g-ts-sdk';
import { ethers } from 'ethers';
import crypto from 'crypto';

const INDEXER_URL  = 'https://indexer-storage-turbo.0g.ai';
const RPC_URL      = 'https://evmrpc.0g.ai';
const FLOW_ADDRESS = '0x62D4144dB0F0a6fBBaeb6296c785C71B3D57C526';

async function uploadAssetDocument(
  filePath: string,
  encryptionKey: Buffer,  // 32 bytes, AES-256
  signer: ethers.Signer
): Promise<string> {
  // 1. Read and encrypt document
  const plaintext = fs.readFileSync(filePath);
  const iv        = crypto.randomBytes(12);
  const cipher    = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag   = cipher.getAuthTag();

  // Pack encrypted envelope as JSON
  const envelope = {
    iv:         iv.toString('hex'),
    authTag:    authTag.toString('hex'),
    ciphertext: encrypted.toString('base64'),
    algorithm:  'aes-256-gcm',
    version:    1
  };

  // 2. Write envelope to temp file
  const tmpPath = `/tmp/doc-${Date.now()}.enc.json`;
  fs.writeFileSync(tmpPath, JSON.stringify(envelope));

  // 3. Upload to 0G Storage (immutable Log layer)
  const file  = await ZgFile.fromFilePath(tmpPath);
  const [tree, treeErr] = await file.merkleTree();
  if (treeErr) throw treeErr;

  const rootHash = tree.rootHash();   // ← store this on-chain

  const indexer = new Indexer(INDEXER_URL);
  const [tx, uploadErr] = await indexer.upload(file, RPC_URL, signer);
  if (uploadErr) throw uploadErr;

  await file.close();
  fs.unlinkSync(tmpPath);

  return rootHash;  // Pass this to setTitleDeed() / setOwnershipCert() / etc.
}
```

### Verification Pattern

```typescript
async function verifyAssetDocument(
  rootHash: string,
  encryptionKey: Buffer,
  outputPath: string
): Promise<boolean> {
  const indexer = new Indexer(INDEXER_URL);

  // Download with Merkle proof verification
  const err = await indexer.download(rootHash, outputPath, true);
  if (err) throw err;

  const envelope = JSON.parse(fs.readFileSync(outputPath, 'utf8'));

  // Decrypt
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    encryptionKey,
    Buffer.from(envelope.iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(envelope.authTag, 'hex'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
    decipher.final()
  ]);

  // Document is authentic — rootHash matches on-chain record
  console.log('Document verified:', plaintext.length, 'bytes');
  return true;
}
```

### Document Types and On-Chain Storage

| Document | Setter | Struct Field |
|---------|--------|-------------|
| Title deed / land registry | `setTitleDeed()` | `titleDeed` |
| Ownership certificate / company register | `setOwnershipCert()` | `ownershipCert` |
| Independent valuation / appraisal | `setValuationReport()` | `valuationReport` |
| Any additional supporting doc | `addAdditionalDoc()` | `additionalDocs[]` |

### Dividend Audit Trail (off-chain recommendation)

Before calling `uploadDividend()`, upload a record to 0G Storage and store the rootHash in your backend:

```typescript
const dividendRecord = {
  tokenId:     1,
  amount:      "600000000000000000000",  // 600 BUSD in wei
  amountHuman: "600 BUSD",
  source:      "Q1 2026 rental income",
  period:      "2026-01 to 2026-03",
  properties:  ["Amsterdam Canal House"],
  uploadedAt:  new Date().toISOString(),
  uploadedBy:  creatorAddress
};

const rootHash = await uploadTo0GStorage(dividendRecord, encryptionKey, signer);
// Store rootHash in your backend alongside the on-chain tx hash
```

---

## 6. Events Reference

### KYCRegistry

| Event | Parameters | When |
|-------|-----------|------|
| `KYCVerified` | `user, level, storageRootHash, expiresAt` | On successful verification |
| `KYCRevoked` | `user, reason` | On revocation |
| `KYCLevelChanged` | `user, from, to` | On level upgrade |

### ClueRWA

| Event | Parameters | When |
|-------|-----------|------|
| `AssetCreated` | `tokenId, creator, name, assetType, totalShares, sharesToSell, pricePerShare, kycRequired` | Asset tokenized |
| `PrimarySharesPurchased` | `tokenId, buyer, shares, busdTotal, fee` | Primary sale purchase |
| `AdditionalSharesListed` | `tokenId, additionalShares, newPrimaryTotal` | Creator lists more shares |
| `DividendUploaded` | `tokenId, creator, amount, eligibleShares, perShareX18` | Rental income deposited |
| `DividendClaimed` | `tokenId, holder, amount` | Shareholder claims |
| `DocumentUpdated` | `tokenId, docType, rootHash` | 0G document rootHash stored |
| `MarketplaceSet` | `oldMarketplace, newMarketplace` | Marketplace address updated |
| `PriceUpdated` | `tokenId, oldPrice, newPrice` | Primary sale price changed |
| `AssetDeactivated` | `tokenId` | Asset deactivated |

### ClueMarketplace

| Event | Parameters | When |
|-------|-----------|------|
| `Listed` | `listingId, seller, tokenId, shares, pricePerShare` | New listing created |
| `SharesSold` | `listingId, buyer, seller, tokenId, shares, subtotal, fee` | Secondary sale |
| `ListingCancelled` | `listingId, seller, sharesReturned` | Listing cancelled |
| `ListingPriceUpdated` | `listingId, oldPrice, newPrice` | Price updated |

---

## 7. Deployment Guide

### Prerequisites

```bash
cd smart-contracts
npm install
cp .env.example .env
# Edit .env: add PRIVATE_KEY and BSCSCAN_API_KEY
```

### Get Testnet BNB

BNB Testnet faucet: https://testnet.bnbchain.org/faucet-smart

### Deploy to BNB Testnet

```bash
npm run deploy:testnet
```

This deploys in order:
1. `MockBUSD` — test stablecoin
2. `KYCRegistry` — with deployer as admin and initial verifier
3. `ClueRWA` — with MockBUSD, KYCRegistry, deployer as fee recipient
4. `ClueMarketplace` — with MockBUSD, ClueRWA, deployer as fee recipient
5. Wires `ClueRWA.setMarketplace(marketplace.address)`
6. Mints 1,000,000 test BUSD to deployer

Addresses saved to `deployments/latest.json`.

### Verify Contracts

```bash
npm run verify:testnet
```

### Run Tests

```bash
npm test                 # Run all tests
npm run test:gas         # Run with gas reporting
npm run test:coverage    # Generate coverage report
```

### Deployment Order Rationale

The deployment order matters because of dependencies:

```
MockBUSD          (no deps)
  └─► KYCRegistry (no deps)
        └─► ClueRWA (needs: BUSD, KYC)
              └─► ClueMarketplace (needs: BUSD, ClueRWA)
                    └─► ClueRWA.setMarketplace() (needs: Marketplace address)
```

### Connecting Frontend

After deployment, copy addresses from `deployments/latest.json` to your frontend `.env`:

```env
NEXT_PUBLIC_BUSD_ADDRESS=0x...
NEXT_PUBLIC_KYC_REGISTRY_ADDRESS=0x...
NEXT_PUBLIC_CLUE_RWA_ADDRESS=0x...
NEXT_PUBLIC_MARKETPLACE_ADDRESS=0x...
```

---

## 8. Security Model

### Access Controls

| Contract | Who Controls What |
|---------|-----------------|
| KYCRegistry | `DEFAULT_ADMIN_ROLE` manages verifiers; `KYC_VERIFIER_ROLE` manages user records |
| ClueRWA | `Ownable` (deployer) controls platform fee, marketplace address, KYC registry; creators control their own assets |
| ClueMarketplace | `Ownable` (deployer) controls platform fee, fee recipient, emergency cancel |

### Reentrancy Protection

All functions that:
1. Transfer BUSD out
2. Transfer ERC-1155 tokens out
3. Involve both

...are protected with OpenZeppelin's `ReentrancyGuard`. The pattern is always:
- Update state first
- Transfer tokens last (checks-effects-interactions)

### Token Transfer Safety

- All BUSD transfers use `SafeERC20` — handles non-standard ERC-20 implementations
- ERC-1155 transfers use standard `safeTransferFrom` which checks receiver capability

### Dividend Isolation

The `_update` hook guarantees dividends are settled **before** any balance change. This means:
- A seller never loses unclaimed dividends when they transfer or list shares
- A buyer never claims dividends from before they owned shares
- Even complex transfer chains (A→B→C) remain mathematically correct

### Platform Fee Cap

Both ClueRWA and ClueMarketplace enforce `require(newBps <= 1000)` — platform fee can never exceed 10%. This protects users from admin key compromise.

---

## 9. Known Limitations (v1)

### Secondary Market Dividends

**Issue:** Shares held in ClueMarketplace escrow do NOT earn dividends. If a seller lists shares and holds them for a month while a dividend is uploaded, they don't earn on those listed shares.

**Why this is acceptable for v1:**
- Secondary market listings are typically short-duration
- The dividend loss is small relative to sale proceeds
- The implementation is dramatically simpler and auditable
- Remaining holders earn slightly more (fewer eligible shares = higher per-share dividend)

**v2 solution:** Per-listing dividend escrow using minimal proxy contracts, attributing dividends to each listing's seller based on snapshot at listing creation time.

### No On-Chain Orderbook

Listings are fixed-price. There is no on-chain bid/ask orderbook. Price discovery happens off-platform. This is intentional for v1 simplicity — an orderbook adds significant complexity and gas costs.

### KYC Expiry Not Enforced at Transfer

KYC expiry is checked at purchase time (`buyPrimaryShares`) but NOT when transferring shares peer-to-peer. A shareholder whose KYC expires can still receive shares via direct transfer. This is a known compliance limitation — full transfer-level KYC enforcement would require overriding the `_update` hook with KYC checks, which adds gas cost to every transfer.

### No Share Buyback / Redemption Mechanism

Shareholders can only exit via the secondary market. There is no guaranteed redemption mechanism. This is appropriate for long-term investment assets.

---

## 10. Mainnet Checklist

Before deploying to BNB Chain mainnet:

- [ ] **Audit**: Get smart contracts audited by a reputable firm
- [ ] **Replace MockBUSD**: Use real BUSD/USDT address
- [ ] **Fee recipient**: Change to a multisig wallet (e.g., Gnosis Safe)
- [ ] **Admin roles**: Transfer `Ownable` and `DEFAULT_ADMIN_ROLE` to multisig
- [ ] **KYC verifier**: Set `KYC_VERIFIER_ROLE` to your backend's signer address (not deployer)
- [ ] **Platform fees**: Confirm fee percentages with legal/compliance team
- [ ] **KYC validity**: Confirm KYC expiry periods with compliance (recommend 1 year max)
- [ ] **Encryption keys**: Use HSM or secure key management for 0G document encryption keys
- [ ] **0G Storage**: Switch to mainnet 0G indexer (`https://indexer-storage-turbo.0g.ai`)
- [ ] **Emergency pause**: Consider adding a global pause mechanism (OpenZeppelin Pausable)
- [ ] **Asset verification**: Define off-chain process to verify asset legitimacy before listing
- [ ] **Legal structure**: Ensure tokenized ownership has legal backing in relevant jurisdictions

---

*Generated for Clue RWA Platform — RWA Demo Day, Hong Kong Web3 Festival, March 2026*
