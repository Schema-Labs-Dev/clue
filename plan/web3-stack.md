# Clue — Web3 Stack

## Technology Choices and Rationale

### BNB Chain (BSC)

BNB Chain is Clue's primary blockchain deployment target. The decision was driven by the following factors:

| Factor | Detail |
|--------|--------|
| **Gas fees** | ~$0.01 per transaction. This is critical for Clue because the payout engine distributes funds to potentially hundreds of shareholders per asset. On Ethereum mainnet, distributing to 100 shareholders could cost $500+ in gas. On BNB Chain, it costs roughly $1. |
| **Block time** | 3-second block confirmations enable a responsive UX. Users don't wait 12+ seconds for transaction confirmation. |
| **Ecosystem size** | BSC has a mature DeFi ecosystem with extensive tooling, bridges, and liquidity. Hardhat, Foundry, The Graph, and all major wallets support BSC natively. |
| **African adoption** | BNB Chain has strong traction in Nigeria, Kenya, and Ghana — Clue's primary markets. Many target users already have BNB wallets and are familiar with the chain. |
| **EVM compatibility** | Full Solidity support means all OpenZeppelin contracts, development tools, and security patterns work without modification. Future multi-chain expansion is straightforward. |
| **Hackathon alignment** | BNB Chain is a sponsor/partner for the initial launch, providing grant potential, developer support, and ecosystem visibility. |

### ERC-1155 (Multi-Token Standard)

ERC-1155 was chosen over ERC-20 and ERC-721 after evaluating all three standards against Clue's requirements:

| Standard | Pros | Cons | Fit for Clue |
|----------|------|------|-------------|
| **ERC-20** | Simple, widely supported, fungible | One contract per token. Creating 100 assets = 100 contract deployments. Expensive and complex to manage. | Poor |
| **ERC-721** | Unique per token, good for ownership deeds | Non-fungible. Cannot represent "50 identical shares of an asset." Each share would need a unique token, making trading and payouts impractical. | Poor |
| **ERC-1155** | Multi-token (many IDs in one contract), batch operations, each ID can be fungible or non-fungible, gas efficient | Slightly more complex than ERC-20, less wallet UI support historically | Excellent |

**Why ERC-1155 is perfect for Clue:**

1. **One contract, unlimited assets.** A single `ClueAsset` contract manages all assets. Asset #001 is token ID 1, Asset #002 is token ID 2, and so on. No new deployments needed.
2. **Fungible within asset.** All shares of "Kigali Heights Apartments" (token ID 1) are interchangeable. This is exactly how ownership shares work.
3. **Batch operations.** Transfer shares of multiple assets in a single transaction. Distribute payouts to multiple shareholders in one call. Massive gas savings.
4. **Gas efficient.** Minting 10,000 shares costs roughly the same as minting 1 share, because ERC-1155 tracks balances as mappings rather than individual token records.
5. **Marketplace friendly.** The order book can operate on a single contract. No need for approvals across multiple token contracts.

---

## Smart Contracts

### Contract Architecture

```
┌─────────────────────────────────────────┐
│           ClueAssetFactory              │
│  - Creates new asset token IDs          │
│  - Manages asset metadata registry      │
│  - Access control for asset creation    │
├─────────────────────────────────────────┤
│              ClueAsset                  │
│  - ERC-1155 implementation              │
│  - Token ID → asset mapping             │
│  - Minting, burning, transfers          │
│  - Batch operations                     │
├─────────────────────────────────────────┤
│          CluePayoutEngine               │
│  - Income distribution logic            │
│  - Proportional payout calculation      │
│  - Batch distribution                   │
├─────────────────────────────────────────┤
│          ClueMarketplace                │
│  - Order book (bids and asks)           │
│  - Atomic swap execution                │
│  - Fee collection                       │
├─────────────────────────────────────────┤
│          ClueKYCRegistry                │
│  - On-chain compliance status           │
│  - Queryable by other contracts         │
│  - Admin-controlled updates             │
└─────────────────────────────────────────┘
```

### ClueAssetFactory

The factory contract is responsible for creating new assets and managing the asset registry.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract ClueAssetFactory is AccessControl {
    bytes32 public constant CREATOR_ROLE = keccak256("CREATOR_ROLE");

    struct AssetInfo {
        uint256 tokenId;
        string name;
        string assetType;       // "property", "business", "investment"
        uint256 totalShares;
        uint256 totalValue;     // in stablecoin units (USDT/BUSD, 18 decimals)
        address creator;
        uint256 createdAt;
        bool active;
    }

    IClueAsset public clueAsset;
    IClueKYCRegistry public kycRegistry;

    uint256 public nextTokenId = 1;
    mapping(uint256 => AssetInfo) public assets;

    event AssetCreated(
        uint256 indexed tokenId,
        string name,
        string assetType,
        uint256 totalShares,
        uint256 totalValue,
        address indexed creator
    );

    event AssetDeactivated(uint256 indexed tokenId);

    // --- Key Functions ---

    function createAsset(
        string calldata name,
        string calldata assetType,
        uint256 totalShares,
        uint256 totalValue,
        address[] calldata stakeholders,
        uint256[] calldata shares
    ) external onlyRole(CREATOR_ROLE) returns (uint256 tokenId);

    function deactivateAsset(uint256 tokenId) external onlyRole(DEFAULT_ADMIN_ROLE);

    function getAssetInfo(uint256 tokenId) external view returns (AssetInfo memory);

    function isActiveAsset(uint256 tokenId) external view returns (bool);
}
```

**Key behaviors:**
- Only addresses with `CREATOR_ROLE` can create assets. This role is granted after KYC verification.
- The factory calls `ClueAsset.mint()` to create the initial token supply.
- Stakeholders receive their shares in the same transaction (batch mint).
- The `AssetCreated` event is indexed by The Graph for fast querying.

### ClueAsset

The core ERC-1155 contract that holds all asset tokens.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Supply.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract ClueAsset is ERC1155, ERC1155Supply, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");

    IClueKYCRegistry public kycRegistry;

    // Token ID → metadata URI (for token-specific metadata)
    mapping(uint256 => string) private _tokenURIs;

    event SharesTransferred(
        uint256 indexed tokenId,
        address indexed from,
        address indexed to,
        uint256 amount
    );

    // --- Key Functions ---

    function mint(
        address to,
        uint256 tokenId,
        uint256 amount,
        bytes memory data
    ) external onlyRole(MINTER_ROLE);

    function mintBatch(
        address[] calldata tos,
        uint256 tokenId,
        uint256[] calldata amounts,
        bytes memory data
    ) external onlyRole(MINTER_ROLE);

    function burn(
        address from,
        uint256 tokenId,
        uint256 amount
    ) external onlyRole(BURNER_ROLE);

    function setTokenURI(uint256 tokenId, string calldata newURI)
        external onlyRole(DEFAULT_ADMIN_ROLE);

    function uri(uint256 tokenId) public view override returns (string memory);

    // Override transfer to check KYC compliance
    function _update(
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory values
    ) internal override(ERC1155, ERC1155Supply) {
        // Enforce KYC for receiving tokens (except minting to verified addresses)
        if (to != address(0)) {
            require(kycRegistry.isVerified(to), "Recipient not KYC verified");
        }
        super._update(from, to, ids, values);
    }
}
```

**Key behaviors:**
- Only the factory (with `MINTER_ROLE`) can mint new tokens.
- Transfer hooks enforce KYC compliance — tokens cannot be sent to unverified addresses.
- `ERC1155Supply` extension tracks total supply per token ID, needed for payout percentage calculations.
- Batch mint supports distributing shares to multiple stakeholders in one transaction.

### CluePayoutEngine

Handles automated income distribution to shareholders.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract CluePayoutEngine is AccessControl, ReentrancyGuard {
    bytes32 public constant DISTRIBUTOR_ROLE = keccak256("DISTRIBUTOR_ROLE");

    IClueAsset public clueAsset;
    IERC20 public stablecoin;   // USDT or BUSD on BSC

    struct PayoutRecord {
        uint256 tokenId;
        uint256 totalAmount;
        uint256 distributedAt;
        string period;
        address initiator;
    }

    uint256 public nextPayoutId = 1;
    mapping(uint256 => PayoutRecord) public payouts;

    // tokenId → user → total claimed
    mapping(uint256 => mapping(address => uint256)) public totalClaimed;

    event PayoutDistributed(
        uint256 indexed payoutId,
        uint256 indexed tokenId,
        uint256 totalAmount,
        uint256 recipientCount,
        string period
    );

    event PayoutClaimed(
        uint256 indexed payoutId,
        uint256 indexed tokenId,
        address indexed recipient,
        uint256 amount
    );

    // --- Key Functions ---

    function distribute(
        uint256 tokenId,
        uint256 totalAmount,
        address[] calldata recipients,
        uint256[] calldata amounts,
        string calldata period
    ) external onlyRole(DISTRIBUTOR_ROLE) nonReentrant;

    function batchDistribute(
        uint256[] calldata tokenIds,
        uint256[] calldata totalAmounts,
        address[][] calldata recipients,
        uint256[][] calldata amounts,
        string[] calldata periods
    ) external onlyRole(DISTRIBUTOR_ROLE) nonReentrant;

    function getPayoutRecord(uint256 payoutId)
        external view returns (PayoutRecord memory);

    function getTotalClaimed(uint256 tokenId, address user)
        external view returns (uint256);
}
```

**Key behaviors:**
- The `distribute()` function transfers stablecoin (USDT/BUSD) to each recipient in proportion to their share holdings.
- `ReentrancyGuard` prevents reentrancy attacks during distribution.
- Only addresses with `DISTRIBUTOR_ROLE` (the backend service wallet) can initiate distributions.
- All distributions are recorded on-chain with period labels for auditability.
- The `batchDistribute()` function handles multiple assets' payouts in a single transaction.

### ClueMarketplace

Peer-to-peer marketplace for buying and selling asset shares.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract ClueMarketplace is AccessControl, ReentrancyGuard {

    struct Order {
        uint256 orderId;
        uint256 tokenId;
        address seller;
        uint256 shares;
        uint256 sharesRemaining;
        uint256 pricePerShare;    // in stablecoin units
        uint256 createdAt;
        uint256 expiresAt;
        bool active;
    }

    IClueAsset public clueAsset;
    IClueKYCRegistry public kycRegistry;
    IERC20 public stablecoin;

    uint256 public nextOrderId = 1;
    uint256 public platformFeeBps = 100;  // 1% fee (in basis points)
    address public feeRecipient;

    mapping(uint256 => Order) public orders;

    // tokenId → active order IDs (for order book)
    mapping(uint256 => uint256[]) public ordersByAsset;

    event OrderCreated(
        uint256 indexed orderId,
        uint256 indexed tokenId,
        address indexed seller,
        uint256 shares,
        uint256 pricePerShare
    );

    event OrderFilled(
        uint256 indexed orderId,
        uint256 indexed tokenId,
        address indexed buyer,
        uint256 sharesFilled,
        uint256 totalPaid
    );

    event OrderCancelled(uint256 indexed orderId);

    // --- Key Functions ---

    function createSellOrder(
        uint256 tokenId,
        uint256 shares,
        uint256 pricePerShare,
        uint256 expiresAt
    ) external returns (uint256 orderId);

    function fillOrder(
        uint256 orderId,
        uint256 sharesToBuy
    ) external nonReentrant;

    function cancelOrder(uint256 orderId) external;

    function getOrderBook(uint256 tokenId)
        external view returns (Order[] memory activeOrders);

    function setFee(uint256 newFeeBps) external onlyRole(DEFAULT_ADMIN_ROLE);
}
```

**Key behaviors:**
- Sellers must approve the marketplace contract to transfer their ERC-1155 tokens before creating an order.
- `fillOrder()` executes an atomic swap: stablecoin from buyer to seller, shares from seller to buyer. The platform takes a 1% fee.
- Partial fills are supported — a buyer can purchase fewer shares than listed.
- KYC is enforced on both sides of the trade (checked by the ERC-1155 transfer hook).
- Orders can have an expiration timestamp.

### ClueKYCRegistry

On-chain compliance registry that other contracts query before allowing transfers and trades.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract ClueKYCRegistry is AccessControl {
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");

    enum KYCStatus { None, Pending, Verified, Rejected, Expired }

    struct KYCRecord {
        KYCStatus status;
        uint8 level;          // 0=none, 1=basic, 2=enhanced
        uint256 verifiedAt;
        uint256 expiresAt;
        bytes32 documentHash; // Hash of verification documents (privacy)
    }

    mapping(address => KYCRecord) public records;

    event KYCStatusUpdated(
        address indexed user,
        KYCStatus status,
        uint8 level,
        uint256 expiresAt
    );

    // --- Key Functions ---

    function setKYCStatus(
        address user,
        KYCStatus status,
        uint8 level,
        uint256 expiresAt,
        bytes32 documentHash
    ) external onlyRole(VERIFIER_ROLE);

    function batchSetKYCStatus(
        address[] calldata users,
        KYCStatus[] calldata statuses,
        uint8[] calldata levels,
        uint256[] calldata expiresAts,
        bytes32[] calldata documentHashes
    ) external onlyRole(VERIFIER_ROLE);

    function isVerified(address user) external view returns (bool);

    function getKYCLevel(address user) external view returns (uint8);

    function getKYCRecord(address user) external view returns (KYCRecord memory);

    function revokeKYC(address user) external onlyRole(VERIFIER_ROLE);
}
```

**Key behaviors:**
- Only the backend service wallet (with `VERIFIER_ROLE`) can update KYC status. This is triggered after 0G Sealed Inference completes verification.
- `isVerified()` is called by `ClueAsset._update()` on every transfer to enforce compliance.
- KYC records have an expiration timestamp, requiring periodic re-verification.
- Only the document hash is stored on-chain — no personal data.

---

## Hardhat Project Structure

```
contracts/
├── hardhat.config.ts
├── contracts/
│   ├── ClueAssetFactory.sol
│   ├── ClueAsset.sol
│   ├── CluePayoutEngine.sol
│   ├── ClueMarketplace.sol
│   ├── ClueKYCRegistry.sol
│   ├── interfaces/
│   │   ├── IClueAsset.sol
│   │   ├── IClueKYCRegistry.sol
│   │   └── ICluePayoutEngine.sol
│   └── libraries/
│       └── ClueLib.sol
├── test/
│   ├── ClueAssetFactory.test.ts
│   ├── ClueAsset.test.ts
│   ├── CluePayoutEngine.test.ts
│   ├── ClueMarketplace.test.ts
│   ├── ClueKYCRegistry.test.ts
│   └── integration/
│       ├── full-lifecycle.test.ts    # Create → distribute → payout → trade
│       └── compliance-flow.test.ts   # KYC → verify → trade
├── scripts/
│   ├── deploy.ts                     # Full deployment script
│   ├── verify.ts                     # BscScan verification
│   ├── seed-testnet.ts               # Seed testnet with sample data
│   └── upgrade.ts                    # Proxy upgrade script
├── deploy/
│   ├── 001_deploy_kyc_registry.ts
│   ├── 002_deploy_clue_asset.ts
│   ├── 003_deploy_asset_factory.ts
│   ├── 004_deploy_payout_engine.ts
│   └── 005_deploy_marketplace.ts
└── .env.example
```

---

## Deployment Flow

### Phase 1: Local Development
```
Hardhat local node → Deploy all contracts → Run full test suite
→ 100% test coverage for critical paths (minting, transfers, payouts, trades)
```

### Phase 2: BSC Testnet
```
Deploy to BSC Testnet → Verify on BscScan → Integration testing with frontend
→ Seed with sample assets → Internal QA → Bug fixes
```

### Phase 3: Security Audit
```
Code freeze → Submit to auditor (CertiK, Hacken, or OpenZeppelin)
→ Receive report → Fix critical/high findings → Re-audit if needed
→ Publish audit report
```

### Phase 4: BSC Mainnet
```
Deploy behind proxy (UUPS pattern) → Verify on BscScan
→ Grant roles to backend service wallet → Staged rollout
→ Monitor for 48 hours → Full launch
```

---

## Gas Optimization Strategies

| Strategy | Implementation | Savings |
|----------|---------------|---------|
| **Batch operations** | Use ERC-1155 `mintBatch` and `safeBatchTransferFrom` instead of individual calls | 40–60% gas reduction for multi-recipient operations |
| **Packed storage** | Pack related small values into single storage slots (e.g., `status` + `level` + `timestamp` in KYCRecord) | 20K gas per extra storage slot avoided |
| **Calldata over memory** | Use `calldata` for function parameters that are read-only | ~200 gas per parameter |
| **Custom errors** | Use `error InsufficientShares()` instead of `require(..., "string")` | ~50 gas per error + deployment size reduction |
| **Minimal proxies (EIP-1167)** | If future architecture needs per-asset contracts, use clones instead of full deployments | 90%+ deployment cost reduction |
| **Multicall** | Batch multiple read calls into a single RPC request | Reduces RPC calls, not on-chain gas, but improves UX |
| **Events over storage** | Store data that only needs to be read off-chain as events, not in contract storage | 20K gas per storage write avoided |

---

## Security Considerations

### Reentrancy Protection
- All functions that transfer funds or tokens use `ReentrancyGuard` from OpenZeppelin.
- The checks-effects-interactions pattern is followed throughout.
- `nonReentrant` modifier on all external-facing state-changing functions in PayoutEngine and Marketplace.

### Access Control
- Role-based access control using OpenZeppelin's `AccessControl`.
- Roles: `DEFAULT_ADMIN_ROLE`, `CREATOR_ROLE`, `MINTER_ROLE`, `BURNER_ROLE`, `DISTRIBUTOR_ROLE`, `VERIFIER_ROLE`.
- Admin role is held by a multi-sig wallet (Gnosis Safe), not an EOA.
- Role changes require multi-sig approval.

### Upgradability
- Contracts are deployed behind UUPS proxies for upgradability.
- Upgrade function requires `DEFAULT_ADMIN_ROLE` (multi-sig).
- Storage layout is carefully managed to prevent collisions across upgrades.
- A timelock (24-hour delay) is enforced on upgrades to give users time to react.

### Input Validation
- All external function inputs are validated with `require` statements or custom errors.
- Array length mismatches are checked (e.g., `recipients.length == amounts.length`).
- Zero-address checks on all address parameters.
- Overflow protection is built into Solidity 0.8.x.

### Oracle Integration
- If price feeds are needed (e.g., for NAV calculations), Chainlink oracles on BSC are used.
- Staleness checks: reject oracle data older than the heartbeat interval.
- Fallback: if the oracle is down, affected functions pause rather than using stale data.

---

## Wallet Integration

### Supported Wallets

| Wallet | Connection Method | Priority |
|--------|------------------|----------|
| **MetaMask** | Injected provider (`window.ethereum`) | P0 — most popular wallet globally |
| **Trust Wallet** | WalletConnect v2 + deep link | P0 — dominant wallet in African markets |
| **WalletConnect v2** | QR code / deep link protocol | P0 — universal connector |
| **OKX Wallet** | Injected provider + WalletConnect | P1 — growing in emerging markets |
| **Coinbase Wallet** | WalletConnect v2 | P2 — popular in US (future expansion) |

### Implementation

The frontend uses **wagmi** (React hooks library) with **viem** (TypeScript EVM client) for all wallet interactions:

```typescript
// wagmi config
import { createConfig, http } from 'wagmi';
import { bsc, bscTestnet } from 'wagmi/chains';
import { walletConnect, injected } from 'wagmi/connectors';

export const config = createConfig({
  chains: [bsc, bscTestnet],
  connectors: [
    injected(),
    walletConnect({ projectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID }),
  ],
  transports: {
    [bsc.id]: http('https://bsc-dataseed1.binance.org'),
    [bscTestnet.id]: http('https://data-seed-prebsc-1-s1.binance.org:8545'),
  },
});
```

### Transaction Flow

1. User initiates action (e.g., "Buy 100 shares").
2. Frontend constructs the transaction using viem's `writeContract`.
3. Wallet popup appears for user approval (MetaMask/Trust/etc.).
4. User confirms and signs the transaction.
5. Transaction is broadcast to BNB Chain.
6. Frontend shows "pending" state with tx hash link to BscScan.
7. Backend monitors for confirmation via WebSocket or polling.
8. On confirmation, backend updates database and emits real-time events.
9. Frontend updates to "confirmed" state.
