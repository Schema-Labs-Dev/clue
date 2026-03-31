# Clue — The Operating System for Shared Ownership

> Clue lets teams tokenize any real-world asset, define fractional ownership splits using ERC-1155 on BNB Chain, and receive automated payouts when the asset generates income. Not just another RWA project — the infrastructure behind them.

**Live:** [useclue.com](https://useclue.com) | **Admin:** [admin.useclue.com](https://admin.useclue.com) | **Pitch Deck:** [PDF](https://useclue.com/clue-pitch-deck.pdf)

---

## What is Clue?

Traditional co-ownership is broken — spreadsheets, legal fees, trust issues, manual payouts. Clue replaces all of that with a single platform where:

1. **Create an asset** — Register a rental property, small business, or investment deal
2. **Define ownership** — Assign percentage splits to stakeholders (40% you, 30% partner, 30% investors)
3. **Tokenize on-chain** — ERC-1155 on BNB Chain (one asset = one token ID, multiple shareholders)
4. **Automated payouts** — When the asset earns income, smart contracts distribute BUSD to all owners automatically
5. **Marketplace** — Buy and sell shares anytime for real liquidity on traditionally illiquid assets

Clue is not limited to real estate — it's infrastructure for **any** shared asset: businesses, investment deals, solar farms, logistics fleets, anything that generates value.

---

## Demo Flow

```
Create rental property → Split ownership (40/30/20/10)
→ Investor buys shares on marketplace → Monthly rent comes in
→ Smart contract distributes BUSD to all shareholders automatically
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Frontend (Next.js 16)                │
│  Landing · Marketplace · Console · KYC · Portfolio       │
├────────────────────────┬────────────────────────────────┤
│     Auth (Privy)       │        KYC (Didit)             │
│  Wallet + Google +     │  ID scan + liveness + AML      │
│  Email login           │  1,300+ watchlists              │
├────────────────────────┼────────────────────────────────┤
│              Backend (NestJS + PostgreSQL)                │
│  Assets · Users · Payouts · Portfolio · Listings         │
├────────────────────────┬────────────────────────────────┤
│   Smart Contracts      │     Storage (0G)                │
│  ClueRWA (ERC-1155)    │  Encrypted KYC documents        │
│  ClueMarketplace       │  Immutable audit trails          │
│  KYCRegistry           │  Merkle proof verification       │
│  MockBUSD              │                                  │
├────────────────────────┴────────────────────────────────┤
│                    BNB Chain (BSC Testnet)                │
└─────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16, React 19, Tailwind CSS v4, TypeScript |
| **Backend** | NestJS, PostgreSQL, Prisma ORM, deployed on Railway |
| **Auth** | Privy (wallet + social login + embedded wallets) |
| **KYC/AML** | Didit (identity verification, 220+ countries, 1,300+ AML watchlists) |
| **Blockchain** | BNB Chain (BSC Testnet), ERC-1155, Hardhat, viem/wagmi |
| **Storage** | 0G (encrypted decentralized storage for KYC documents) |
| **Settlement** | BUSD (1:1 USD-backed stablecoin) |
| **Deployment** | Vercel (frontend), Railway (backend) |

---

## Smart Contracts (BSC Testnet)

| Contract | Address | Purpose |
|----------|---------|---------|
| **ClueRWA** | `0xC14696Afcc7dFA3132005d6aFDF336f3ee6Ac9Ff` | ERC-1155 asset tokenization, fractional shares, payouts |
| **KYCRegistry** | `0x403Ef486316BEB8ec76F6111aad0984B25e14753` | On-chain KYC enforcement — checked on every transfer |
| **MockBUSD** | `0xF9c68989c106d009a5fE12Dd7deAF5E901fC07EA` | Test stablecoin for settlements |
| **ClueMarketplace** | `0x1b414Bf4e6A4ad117A3C2094a30304308c4fA160` | P2P share trading |

### KYC Enforcement (Cannot Be Bypassed)

```solidity
// ClueRWA.sol — every transfer checks KYC
function buyPrimaryShares(uint256 tokenId, uint256 shares) external {
    if (asset.kycRequired) {
        require(kycRegistry.isVerified(msg.sender), "KYC required");
    }
    // ... transfer logic
}
```

The `KYCRegistry` is checked at the smart contract level — even direct contract calls via Etherscan revert without valid KYC. Only the backend's authorized signer can write KYC status after Didit verification.

---

## KYC Flow (Didit + On-Chain)

```
User connects wallet → Didit verifies identity (ID + liveness + AML)
→ Webhook hits backend → Backend calls KYCRegistry.verify() on BNB Chain
→ ClueRWA checks kycRegistry.isVerified() on every transfer
→ Cannot bypass — compliance enforced at contract level
```

---

## Project Structure

```
clue/
├── src/                        # Frontend (useclue.com)
│   ├── app/
│   │   ├── page.tsx            # Landing page
│   │   ├── marketplace/        # Asset marketplace + detail pages
│   │   ├── console/            # User dashboard, portfolio, KYC, create asset
│   │   ├── login/              # Auth (Privy)
│   │   └── api/kyc/            # Didit session + webhook handlers
│   ├── component/              # 24+ shared components
│   └── lib/                    # Mock data, utils, auth context, contract ABIs
│
├── admin/                      # Admin dashboard (admin.useclue.com)
│   └── app/(dashboard)/        # Users, assets, KYC reviews, transactions, payouts
│
├── backend/                    # NestJS API (Railway)
│   ├── src/
│   │   ├── auth/               # Privy auth + session sync
│   │   ├── assets/             # Asset CRUD
│   │   ├── kyc/                # KYC verification + on-chain writes
│   │   ├── portfolio/          # Portfolio tracking
│   │   ├── listings/           # Marketplace listings
│   │   ├── chain/              # BNB Chain service (viem)
│   │   ├── storage/            # 0G storage integration
│   │   └── admin/              # Admin API
│   └── prisma/                 # Database schema + migrations
│
├── smart-contracts/            # Solidity contracts (Hardhat)
│   ├── contracts/
│   │   ├── ClueRWA.sol         # ERC-1155 asset tokenization
│   │   ├── ClueMarketplace.sol # P2P share trading
│   │   ├── KYCRegistry.sol     # On-chain KYC enforcement
│   │   └── MockBUSD.sol        # Test stablecoin
│   └── test/                   # Contract tests (4 test suites)
│
├── plan/                       # Product docs, architecture, compliance
└── docs/                       # 0G integration guides
```

---

## Getting Started

### Frontend
```bash
npm install
npm run dev          # http://localhost:3000
```

### Admin
```bash
cd admin && npm install
npm run dev          # http://localhost:3001
```

### Backend
```bash
cd backend && npm install
npx prisma migrate dev
npm run start:dev    # http://localhost:4000
```

### Smart Contracts
```bash
cd smart-contracts && npm install
npx hardhat test
npx hardhat run scripts/deploy.ts --network bscTestnet
```

---

## Deployment

```bash
# Frontend + Admin (zero build minutes — prebuilt locally)
./deploy.sh

# Or manually:
npx vercel build --prod && npx vercel deploy --prebuilt --prod --yes
```

---

## Key Features

- **Fractional Ownership** — ERC-1155 tokens, one asset = one token ID, multiple shareholders
- **Automated Payouts** — Smart contracts distribute BUSD income proportionally
- **Marketplace** — Buy and sell asset shares P2P with real liquidity
- **On-Chain KYC** — Didit verification → KYCRegistry contract → enforced on every transfer
- **Team Workspace** — Dashboard to manage assets, stakeholders, documents, payouts
- **Compliance** — AML screening (1,300+ watchlists), encrypted document storage (0G)
- **Admin Panel** — Full management dashboard with KYC reviews, user management, analytics

---

## Hackathon

**RWA Demo Day** — Anchored by Hong Kong Web3 Festival

- **Blockchain Partner:** BNB Chain
- **Prize Pool:** $10,000
- **Judges:** HashKey Capital, web3labs, RWAConnect, waterdripfund, CGVFOF

---

## Team

Built by [Schema Labs](https://schemalabs.xyz)

---

## License

MIT
