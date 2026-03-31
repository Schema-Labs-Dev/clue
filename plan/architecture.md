# Clue — Technical Architecture

## System Overview

Clue is a full-stack Web3 application that combines a modern frontend, a robust backend API, smart contracts on BNB Chain, and decentralized infrastructure from 0G for compliance and document storage. The architecture is designed for scalability, security, and developer productivity.

```
┌─────────────────────────────────────────────────────────────────────┐
│                           CLIENTS                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │ Web App  │  │ Mobile   │  │ Wallets  │  │ Third-Party APIs │   │
│  │ (Next.js)│  │ (Future) │  │ MetaMask │  │    (Future)      │   │
│  └────┬─────┘  └────┬─────┘  │ WalletCon│  └────────┬─────────┘   │
│       │              │        │ Trust    │           │              │
│       │              │        └────┬─────┘           │              │
└───────┼──────────────┼─────────────┼─────────────────┼──────────────┘
        │              │             │                 │
        ▼              ▼             ▼                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        API GATEWAY / CDN                            │
│                    (Vercel Edge / Cloudflare)                       │
└────────────────────────────┬────────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        ▼                    ▼                    ▼
┌───────────────┐  ┌─────────────────┐  ┌─────────────────┐
│   FRONTEND    │  │    BACKEND API   │  │   WEBSOCKET     │
│   Next.js 16  │  │    NestJS        │  │   SERVER        │
│   React 19    │  │    REST + WS     │  │   (Real-time)   │
│   Tailwind v4 │  │                  │  │                 │
│   TypeScript  │  │                  │  │                 │
└───────────────┘  └────────┬─────────┘  └────────┬────────┘
                            │                     │
           ┌────────────────┼─────────────────────┤
           ▼                ▼                     ▼
┌─────────────────┐ ┌──────────────┐  ┌──────────────────┐
│   PostgreSQL    │ │    Redis     │  │   Bull Queues    │
│   (Prisma ORM)  │ │  (Cache +   │  │  (Job Processing)│
│                 │ │   Pub/Sub)   │  │                  │
└─────────────────┘ └──────────────┘  └──────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌───────────────┐  ┌────────────────┐  ┌────────────────┐
│  BNB CHAIN    │  │   0G NETWORK   │  │  THE GRAPH     │
│  (Smart       │  │  ┌──────────┐  │  │  (Subgraph     │
│   Contracts)  │  │  │ Storage  │  │  │   Indexer)     │
│  ┌──────────┐ │  │  │ Chain    │  │  │                │
│  │ Asset    │ │  │  │ Compute  │  │  └────────────────┘
│  │ Factory  │ │  │  │ Sealed   │  │
│  │ Payout   │ │  │  │ Inference│  │
│  │ Market   │ │  │  └──────────┘  │
│  │ KYC Reg  │ │  │                │
│  └──────────┘ │  └────────────────┘
└───────────────┘
```

---

## Frontend Stack

### Technology Choices

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Next.js** | 16 | React meta-framework with App Router, server components, edge runtime |
| **React** | 19 | UI library with concurrent features, Suspense, use() hook |
| **TypeScript** | 5.x | Type safety across the entire frontend |
| **Tailwind CSS** | v4 | Utility-first CSS framework for rapid, consistent styling |
| **wagmi** | 2.x | React hooks for Ethereum/EVM wallet interactions |
| **viem** | 2.x | TypeScript-first EVM client library (replaces ethers.js on frontend) |
| **WalletConnect** | v2 | Multi-wallet connection protocol |
| **Recharts** | 2.x | Chart library for price charts, portfolio visualizations |
| **Zustand** | 4.x | Lightweight state management for client-side state |
| **React Query** | 5.x | Server state management, caching, and synchronization |

### Frontend Architecture

```
src/
├── app/                          # Next.js App Router pages
│   ├── page.tsx                  # Landing page (marketing)
│   ├── marketplace/
│   │   ├── page.tsx              # Asset listing / browse
│   │   └── [id]/page.tsx         # Individual asset detail + order book
│   ├── console/
│   │   ├── page.tsx              # Dashboard (portfolio overview)
│   │   ├── create/page.tsx       # Asset creation wizard
│   │   ├── portfolio/page.tsx    # Holdings, P&L, transaction history
│   │   └── settings/page.tsx     # User settings, KYC status
│   └── layout.tsx                # Root layout with providers
├── component/                    # Reusable UI components
│   ├── AccordionComponent.tsx    # FAQ accordion
│   ├── CustomButton.tsx          # Interactive button with hover states
│   ├── Header.tsx                # Global navigation header
│   ├── Footer.tsx                # Global footer
│   ├── OrderBook.tsx             # Order book display (bids/asks)
│   ├── PriceChart.tsx            # Asset price chart (Recharts)
│   ├── MiniSparkline.tsx         # Inline sparkline for price trends
│   └── StepIndicator.tsx         # Multi-step form progress indicator
├── lib/
│   ├── mockData.ts               # Mock data layer (pre-backend)
│   ├── utils.ts                  # Formatting utilities
│   ├── contracts/                # ABI files and contract addresses
│   └── hooks/                    # Custom React hooks
└── styles/                       # Global styles, Tailwind config
```

### Key Frontend Patterns

- **App Router with Server Components**: Pages that don't need interactivity render on the server. Client components are used for wallet interactions, forms, and real-time data.
- **Optimistic UI**: Marketplace orders show immediately in the UI while the transaction confirms on-chain. Rollback on failure.
- **Responsive Design**: Mobile-first approach. All pages are fully functional on mobile viewports (the landing page already has comprehensive mobile breakpoints).
- **Wallet-First UX**: The app detects connected wallets and adapts the UI accordingly. No account creation — wallet IS the account.

---

## Backend Stack

### Technology Choices

| Technology | Version | Purpose |
|-----------|---------|---------|
| **NestJS** | 10.x | Modular, TypeScript-first backend framework |
| **PostgreSQL** | 16 | Primary relational database |
| **Prisma** | 5.x | Type-safe ORM with migrations and introspection |
| **Redis** | 7.x | Caching, session store, pub/sub, Bull queue backend |
| **Bull** | 5.x (BullMQ) | Job queue for background processing (payouts, KYC polling) |
| **Passport.js** | 0.7.x | Authentication strategies (wallet signature verification) |
| **JWT** | — | Stateless session tokens after wallet signature verification |
| **class-validator** | — | DTO validation decorators |
| **Swagger/OpenAPI** | — | Auto-generated API documentation |

### Why NestJS?

NestJS was chosen over Express/Fastify for several reasons:

1. **Modular architecture** — Each domain (assets, payouts, marketplace) is a self-contained module with its own controllers, services, and repositories. This maps cleanly to the product's feature set.
2. **Built-in dependency injection** — Services are automatically wired together, making testing and refactoring straightforward.
3. **TypeScript-first** — Full type safety from database queries (Prisma) through business logic to API responses.
4. **Ecosystem** — Built-in support for WebSockets, Bull queues, caching, rate limiting, and OpenAPI spec generation.

### Backend Architecture

```
backend/
├── src/
│   ├── main.ts                   # Application entry point
│   ├── app.module.ts             # Root module
│   ├── auth/                     # AuthModule
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.guard.ts
│   │   ├── jwt.strategy.ts
│   │   └── wallet.strategy.ts
│   ├── asset/                    # AssetModule
│   ├── ownership/                # OwnershipModule
│   ├── payout/                   # PayoutModule
│   ├── marketplace/              # MarketplaceModule
│   ├── kyc/                      # KycModule
│   ├── user/                     # UserModule
│   ├── notification/             # NotificationModule
│   ├── webhook/                  # WebhookModule
│   ├── common/                   # Shared utilities, filters, interceptors
│   └── prisma/                   # Prisma service and module
├── prisma/
│   ├── schema.prisma             # Database schema
│   └── migrations/               # Migration history
├── test/                         # E2E tests
└── docker-compose.yml            # Local dev environment
```

---

## Web3 Stack

### Technology Choices

| Technology | Purpose |
|-----------|---------|
| **BNB Chain (BSC)** | Primary blockchain — low fees (~$0.01), 3s blocks, large ecosystem |
| **ERC-1155** | Multi-token standard — one contract, multiple asset token IDs |
| **Hardhat** | Smart contract development, testing, deployment |
| **ethers.js v6** | Backend interaction with smart contracts |
| **wagmi + viem** | Frontend wallet connection and contract interaction |
| **OpenZeppelin** | Audited base contracts (ERC-1155, AccessControl, ReentrancyGuard) |

### Smart Contract Architecture

```
contracts/
├── ClueAssetFactory.sol          # Creates new asset token IDs
├── ClueAsset.sol                 # ERC-1155 contract for all assets
├── CluePayoutEngine.sol          # Distributes income to shareholders
├── ClueMarketplace.sol           # Order book for buying/selling shares
├── ClueKYCRegistry.sol           # On-chain compliance registry
└── libraries/
    └── ClueLib.sol               # Shared utilities
```

### Why BNB Chain?

1. **Low gas fees** — At ~$0.01 per transaction, even small payout distributions are economically viable. A $10 payout to 100 shareholders costs roughly $1 in gas, not $500+ as on Ethereum mainnet.
2. **Fast finality** — 3-second block times mean transactions confirm quickly, enabling a responsive UX.
3. **Large ecosystem** — BSC has a mature DeFi ecosystem, extensive tooling, and strong developer community.
4. **African market traction** — BNB Chain has significant adoption in Nigeria, Kenya, and Ghana — Clue's target markets.
5. **Hackathon alignment** — BNB Chain is a sponsor/partner, providing additional resources and visibility.

### Why ERC-1155?

ERC-1155 is the optimal token standard for Clue's use case:

- **Multi-token** — A single contract can manage unlimited asset token IDs. No need to deploy a new contract for each asset.
- **Batch operations** — Transfer multiple token types in a single transaction, reducing gas costs.
- **Fungible within asset** — Shares of the same asset are interchangeable (fungible), but shares of different assets are distinct. This is exactly the co-ownership model.
- **Gas efficient** — Significantly cheaper than deploying separate ERC-20 contracts per asset.

---

## 0G Integration

0G provides decentralized AI infrastructure that Clue leverages for compliance and document management:

### 0G Storage
- **KYC documents**: Identity documents, proof of address, and supporting files are uploaded to 0G's decentralized storage with encryption.
- **Asset documents**: Title deeds, business registrations, lease agreements, and other supporting documents.
- **Audit trails**: Immutable records of all compliance actions, ownership changes, and payout distributions.

### 0G Sealed Inference (TEE)
- **KYC verification**: Identity documents are processed inside Trusted Execution Environments. The AI model verifies document authenticity and identity match without exposing personal data to any party — including Clue.
- **Document verification**: Automated verification of title deeds, business licenses, and other supporting documents.

### 0G Chain
- **Compliance registry**: A permanent, tamper-proof record of KYC/AML compliance status for each wallet address.
- **Cross-reference**: Compliance status can be queried by smart contracts before allowing transactions.

### 0G Compute
- **AML monitoring**: Continuous anti-money laundering checks using decentralized GPU compute. Transaction patterns are analyzed for suspicious activity without centralizing sensitive data.
- **Risk scoring**: AI-powered risk assessment for new assets and transactions.

---

## Infrastructure

### Deployment Architecture

| Component | Service | Rationale |
|-----------|---------|-----------|
| **Frontend** | Vercel | Native Next.js support, edge network, automatic preview deploys |
| **Backend API** | Railway or Render | Managed containers, auto-scaling, easy PostgreSQL/Redis add-ons |
| **PostgreSQL** | Supabase or Railway Postgres | Managed database with backups, connection pooling |
| **Redis** | Railway Redis or Upstash | Managed Redis with persistence |
| **Smart Contracts** | BNB Chain (BSC Testnet → Mainnet) | Deployed via Hardhat, verified on BscScan |
| **Subgraph** | The Graph (hosted or decentralized) | Indexes on-chain events for fast querying |
| **Documents** | 0G Storage + IPFS (fallback) | Decentralized, encrypted document storage |
| **Monitoring** | Sentry + Grafana | Error tracking, performance monitoring, infrastructure metrics |
| **CI/CD** | GitHub Actions | Automated testing, linting, deployment |

### Environment Configuration

```
# Frontend (.env.local)
NEXT_PUBLIC_API_URL=https://api.clue.finance
NEXT_PUBLIC_WS_URL=wss://api.clue.finance
NEXT_PUBLIC_CHAIN_ID=56
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=<id>
NEXT_PUBLIC_CONTRACT_ASSET=0x...
NEXT_PUBLIC_CONTRACT_MARKETPLACE=0x...
NEXT_PUBLIC_CONTRACT_PAYOUT=0x...

# Backend (.env)
DATABASE_URL=postgresql://user:pass@host:5432/clue
REDIS_URL=redis://host:6379
JWT_SECRET=<secret>
JWT_EXPIRY=7d
RPC_URL=https://bsc-dataseed1.binance.org
PRIVATE_KEY=<deployer-key>  # Only for backend-initiated txs
ZG_STORAGE_ENDPOINT=https://storage.0g.ai
ZG_COMPUTE_ENDPOINT=https://compute.0g.ai
SENTRY_DSN=https://...
RESEND_API_KEY=<key>
```

---

## Authentication Flow

Clue uses wallet-based authentication. There are no usernames, passwords, or email-based accounts. Your wallet IS your account.

```
┌──────────┐           ┌──────────┐           ┌──────────┐
│  Client   │           │  Backend  │           │ BNB Chain│
└────┬─────┘           └────┬─────┘           └────┬─────┘
     │                      │                      │
     │  1. Connect Wallet   │                      │
     │  (MetaMask/WC)       │                      │
     │──────────────────────>                      │
     │                      │                      │
     │  2. Request Nonce    │                      │
     │──────────────────────>                      │
     │                      │                      │
     │  3. Return Nonce     │                      │
     │<──────────────────────                      │
     │                      │                      │
     │  4. Sign Message     │                      │
     │  (wallet popup)      │                      │
     │                      │                      │
     │  5. Send Signature   │                      │
     │──────────────────────>                      │
     │                      │                      │
     │                      │  6. Recover Address  │
     │                      │  (ecrecover)         │
     │                      │                      │
     │  7. Return JWT       │                      │
     │<──────────────────────                      │
     │                      │                      │
     │  8. Authenticated    │                      │
     │  requests with JWT   │                      │
     │──────────────────────>                      │
```

1. User connects their wallet (MetaMask, WalletConnect, Trust Wallet, OKX Wallet).
2. Frontend requests a nonce from the backend for the connected address.
3. Backend generates a unique nonce, stores it, and returns it.
4. User signs a message containing the nonce with their wallet.
5. Frontend sends the signature to the backend.
6. Backend recovers the signing address using `ecrecover` and verifies it matches.
7. Backend issues a JWT with the wallet address as the subject.
8. All subsequent API requests include the JWT in the Authorization header.

---

## API Design

The backend exposes a RESTful API with OpenAPI/Swagger documentation. Key design principles:

- **JSON:API-inspired responses** with consistent envelope: `{ data, meta, errors }`.
- **Pagination** using cursor-based pagination for lists (more efficient than offset for large datasets).
- **Filtering** via query parameters: `?type=property&minYield=5&sort=-createdAt`.
- **Versioning** via URL prefix: `/api/v1/...`.
- **Rate limiting** per IP and per authenticated user, enforced at the API gateway and NestJS guard level.

### WebSocket Events

Real-time updates are delivered via WebSocket connections:

| Event | Payload | Trigger |
|-------|---------|---------|
| `price:update` | `{ assetId, price, change }` | Price feed update |
| `order:new` | `{ assetId, side, price, quantity }` | New order placed |
| `order:filled` | `{ orderId, assetId, buyer, seller }` | Order executed |
| `payout:distributed` | `{ assetId, amount, recipients }` | Payout distributed |
| `activity:new` | `{ type, user, assetId, details }` | Any activity on watched assets |
| `kyc:status` | `{ address, status }` | KYC verification status change |

---

## Data Flow: Asset Creation to Payout

```
1. ASSET CREATION
   User fills form → Backend validates → Smart contract mints ERC-1155 tokens
   → Documents uploaded to 0G Storage → Asset record created in PostgreSQL
   → Subgraph indexes the on-chain event

2. SHARE DISTRIBUTION
   Creator assigns stakeholders → Smart contract transfers tokens
   → Ownership records updated in DB → Stakeholders notified

3. INCOME GENERATION
   Asset generates income (off-chain event) → Creator reports income via dashboard
   → Backend creates payout record → Bull job queued

4. PAYOUT DISTRIBUTION
   Bull worker picks up job → Calculates per-shareholder amounts
   → Calls PayoutEngine smart contract → Contract distributes funds
   → Transaction confirmed → DB updated → WebSocket notification sent

5. MARKETPLACE TRADE
   Seller lists shares → Order created in DB + on-chain
   → Buyer places order → Smart contract executes atomic swap
   → Shares transferred, funds transferred → Both parties notified
```

---

## Scaling Considerations

### Short-Term (V1)
- Single PostgreSQL instance with connection pooling (PgBouncer).
- Redis for caching hot data (asset prices, portfolio summaries).
- Bull queues for background jobs with retry logic.
- The Graph for read-heavy blockchain queries (avoid direct RPC calls).

### Medium-Term (V2)
- Read replicas for PostgreSQL.
- Redis Cluster for horizontal cache scaling.
- Multiple Bull workers for parallel job processing.
- CDN for static assets and API response caching at the edge.

### Long-Term (V3)
- Database sharding by region if multi-jurisdiction launch requires data locality.
- Dedicated WebSocket servers with Redis pub/sub for horizontal scaling.
- Multi-chain deployment with chain-agnostic backend.
- Dedicated indexer replacing The Graph for custom query patterns.
