# Phase 1 — Foundation (Weeks 1–3)

## Objective

Establish the technical foundation: smart contracts, backend scaffolding, wallet authentication, and basic asset creation. By the end of Phase 1, a user should be able to connect a wallet, authenticate, create an asset on-chain, and see it in a basic dashboard.

---

## Task 1.1: Smart Contract Development — ClueKYCRegistry

**Description:** Develop and test the KYC Registry contract. This is deployed first because other contracts depend on it for compliance checks.

**Deliverables:**
- `ClueKYCRegistry.sol` with all functions (setKYCStatus, batchSetKYCStatus, isVerified, getKYCLevel, getKYCRecord, revokeKYC)
- OpenZeppelin AccessControl integration
- Comprehensive unit tests (100% branch coverage)

**Acceptance Criteria:**
- [ ] VERIFIER_ROLE can set and revoke KYC status
- [ ] isVerified() returns true only for Verified status within expiry
- [ ] Batch operations process up to 100 addresses in one transaction
- [ ] Unauthorized callers are rejected
- [ ] Events emitted for all state changes
- [ ] Gas cost per setKYCStatus < 50,000 gas

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** None

---

## Task 1.2: Smart Contract Development — ClueAsset (ERC-1155)

**Description:** Develop the core ERC-1155 token contract that holds all asset shares. Includes compliance-enforced transfers.

**Deliverables:**
- `ClueAsset.sol` extending OpenZeppelin ERC1155, ERC1155Supply, AccessControl
- Transfer hook that checks KYCRegistry for recipient compliance
- Mint and batch mint functions (MINTER_ROLE restricted)
- Token URI management
- Comprehensive unit tests

**Acceptance Criteria:**
- [ ] Minting creates shares for a specific token ID
- [ ] Batch minting distributes shares to multiple addresses in one tx
- [ ] Transfers blocked if recipient is not KYC verified
- [ ] Transfers allowed if KYC check passes
- [ ] totalSupply() returns correct count per token ID
- [ ] Only MINTER_ROLE can mint; only BURNER_ROLE can burn
- [ ] Token URI returns correct metadata per token ID
- [ ] Gas cost for mint of 10,000 shares < 200,000 gas

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Task 1.1 (KYCRegistry deployed)

---

## Task 1.3: Smart Contract Development — ClueAssetFactory

**Description:** Develop the factory contract that creates new assets by assigning token IDs and minting initial shares.

**Deliverables:**
- `ClueAssetFactory.sol` with createAsset, deactivateAsset, getAssetInfo
- Integration with ClueAsset for minting
- Asset metadata registry (name, type, totalShares, totalValue, creator)
- Unit tests including integration with ClueAsset

**Acceptance Criteria:**
- [ ] createAsset() assigns sequential token IDs
- [ ] Shares are minted and distributed to stakeholders in one transaction
- [ ] Asset info stored on-chain and queryable
- [ ] Only CREATOR_ROLE (KYC-verified users) can create assets
- [ ] Events indexed by The Graph
- [ ] Gas cost for asset creation with 5 stakeholders < 500,000 gas

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Tasks 1.1, 1.2

---

## Task 1.4: Hardhat Project Setup

**Description:** Set up the Hardhat development environment with TypeScript, deployment scripts, and testing infrastructure.

**Deliverables:**
- `hardhat.config.ts` with BSC Testnet and Mainnet configurations
- Deployment scripts (ordered: KYCRegistry → Asset → Factory)
- BscScan verification script
- Testnet seeding script
- CI integration (GitHub Actions for test + Slither)

**Acceptance Criteria:**
- [ ] `npx hardhat test` runs all tests and passes
- [ ] `npx hardhat deploy --network bscTestnet` deploys all contracts
- [ ] Contracts verified on BscScan automatically
- [ ] Slither runs in CI with zero high/critical findings
- [ ] Gas reporter generates cost summary on each test run

**Priority:** P0
**Effort:** S (1–2 days)
**Dependencies:** None

---

## Task 1.5: Backend Scaffolding — NestJS Project

**Description:** Set up the NestJS backend project with all core modules, Prisma, Redis, and Bull configuration.

**Deliverables:**
- NestJS project with modular structure
- PrismaModule with database connection and health check
- RedisModule with cache utilities
- BullModule with queue configuration
- Docker Compose for local development (PostgreSQL, Redis)
- Environment variable configuration with validation
- Global exception filter, validation pipe, and logging

**Acceptance Criteria:**
- [ ] `npm run start:dev` starts the server without errors
- [ ] `docker-compose up` starts PostgreSQL and Redis
- [ ] Health endpoint returns 200 with DB and Redis status
- [ ] Environment variables validated on startup (missing required vars → fail fast)
- [ ] Request/response logging in development mode
- [ ] Global exception filter catches and formats all errors
- [ ] Swagger UI accessible at /api/docs

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** None

---

## Task 1.6: Database Schema — Prisma Migration

**Description:** Define the initial database schema in Prisma and run the first migration.

**Deliverables:**
- `schema.prisma` with all table definitions from backend.md
- Initial migration (`001_initial_schema`)
- Seed script with sample data for development
- Index definitions for all query patterns

**Acceptance Criteria:**
- [ ] `npx prisma migrate dev` runs successfully
- [ ] All tables created with correct types, constraints, and relations
- [ ] Seed script creates: 3 users, 5 assets, sample ownership records, sample transactions
- [ ] Foreign key constraints enforced
- [ ] Unique constraints on wallet_address, (asset_id + user_id), etc.
- [ ] Full-text search index on assets(name, description, location)

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Task 1.5

---

## Task 1.7: Wallet Connection — Frontend

**Description:** Implement wallet connection using wagmi and viem. Support MetaMask (injected) and WalletConnect v2.

**Deliverables:**
- wagmi configuration with BNB Chain (mainnet + testnet)
- WalletConnect v2 connector with project ID
- Connect/Disconnect button component
- Connected wallet display (address, chain, avatar)
- Chain switching prompt if user is on wrong network
- Wallet state persisted across page refreshes

**Acceptance Criteria:**
- [ ] MetaMask connect popup appears on button click
- [ ] WalletConnect QR code displayed for mobile wallet connection
- [ ] Connected state shows truncated address (0x1234...5678)
- [ ] Disconnect button clears wallet state
- [ ] Wrong network prompt appears if user is not on BSC
- [ ] Connection persists after page refresh
- [ ] Graceful handling of wallet rejection

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** None (frontend-only)

---

## Task 1.8: User Authentication — Wallet Signature

**Description:** Implement the full wallet-based authentication flow: nonce request, message signing, signature verification, JWT issuance.

**Deliverables:**
- AuthModule: controller, service, guard, strategies
- Nonce generation and storage (Redis with 5-minute TTL)
- Signature verification using ethers.js `verifyMessage`
- JWT issuance with wallet address as subject
- JWT guard for protected endpoints
- Refresh token rotation

**Acceptance Criteria:**
- [ ] POST /auth/nonce returns a unique nonce for the given address
- [ ] POST /auth/verify accepts { address, signature } and returns JWT
- [ ] Invalid signature returns 401
- [ ] Expired nonce returns 401
- [ ] Same nonce cannot be used twice (consumed on success)
- [ ] JWT contains wallet address and expiry
- [ ] Protected endpoints return 401 without valid JWT
- [ ] Refresh token extends session without re-signing

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Tasks 1.5, 1.6, 1.7

---

## Task 1.9: Basic Asset Creation Flow

**Description:** Connect the asset creation wizard (frontend) to the backend API and smart contracts. Complete flow from form → API → blockchain → confirmation.

**Deliverables:**
- AssetModule: controller, service, DTOs
- POST /api/v1/assets endpoint with full validation
- Smart contract interaction: call ClueAssetFactory.createAsset()
- Transaction monitoring and status updates
- Asset detail page populated from on-chain + database data
- Integration test: create asset end-to-end on testnet

**Acceptance Criteria:**
- [ ] User fills the create form → submits → wallet popup appears
- [ ] Transaction sent to BSC Testnet
- [ ] On confirmation: asset record created in database with token ID
- [ ] Asset appears in user's Console dashboard
- [ ] Asset appears in Marketplace listing
- [ ] Error handling: insufficient gas, rejected transaction, RPC failure
- [ ] Loading states for each step of the process

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Tasks 1.1–1.8

---

## Task 1.10: Unit Tests for Smart Contracts

**Description:** Comprehensive test suite for all Phase 1 smart contracts using Hardhat + ethers.js + Chai.

**Deliverables:**
- Test files for KYCRegistry, ClueAsset, ClueAssetFactory
- Test fixtures for common setup (deploy, grant roles, etc.)
- Integration tests: Factory creates asset → Asset mints shares → KYC enforced on transfer
- Gas benchmarks for all key operations
- CI configuration to run tests on every PR

**Acceptance Criteria:**
- [ ] 100% line coverage for KYCRegistry
- [ ] 100% line coverage for ClueAsset (excluding OpenZeppelin internals)
- [ ] 100% line coverage for ClueAssetFactory
- [ ] Integration test covers: deploy all → create asset → transfer shares → verify KYC block
- [ ] All edge cases tested: zero amounts, unauthorized callers, boundary values
- [ ] Gas report shows cost for all operations
- [ ] Tests complete in < 60 seconds

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Tasks 1.1–1.3

---

## Phase 1 Summary

| Task | Priority | Effort | Dependencies | Owner |
|------|----------|--------|-------------|-------|
| 1.1 KYC Registry contract | P0 | M | None | Smart Contract Dev |
| 1.2 ClueAsset ERC-1155 | P0 | L | 1.1 | Smart Contract Dev |
| 1.3 ClueAssetFactory | P0 | M | 1.1, 1.2 | Smart Contract Dev |
| 1.4 Hardhat project setup | P0 | S | None | Smart Contract Dev |
| 1.5 NestJS backend scaffolding | P0 | M | None | Backend Dev |
| 1.6 Database schema (Prisma) | P0 | M | 1.5 | Backend Dev |
| 1.7 Wallet connection (frontend) | P0 | M | None | Frontend Dev |
| 1.8 Wallet authentication | P0 | M | 1.5, 1.6, 1.7 | Full-Stack Dev |
| 1.9 Asset creation flow | P0 | L | 1.1–1.8 | Full-Stack Dev |
| 1.10 Contract unit tests | P0 | M | 1.1–1.3 | Smart Contract Dev |

### Parallel Work Streams

```
Week 1:
  Smart Contract Dev: 1.4 (setup) → 1.1 (KYCRegistry) → 1.2 (ClueAsset starts)
  Backend Dev:        1.5 (NestJS) → 1.6 (Prisma schema)
  Frontend Dev:       1.7 (wallet connection)

Week 2:
  Smart Contract Dev: 1.2 (ClueAsset continues) → 1.3 (Factory)
  Backend Dev:        1.8 (authentication)
  Frontend Dev:       1.8 (auth frontend) → 1.9 (create flow frontend starts)

Week 3:
  Smart Contract Dev: 1.10 (tests) + bug fixes
  Full-Stack:         1.9 (asset creation end-to-end integration)
  All:                Integration testing on BSC Testnet
```

### Phase 1 Exit Criteria

- [ ] All smart contracts deployed to BSC Testnet and verified
- [ ] Backend API running with auth, asset creation, and health endpoints
- [ ] User can connect wallet, sign in, create an asset, and see it in their dashboard
- [ ] All contract unit tests pass with 100% coverage on critical paths
- [ ] CI pipeline runs tests on every PR
