# Clue — Third-Party Integrations

## Overview

Clue integrates with multiple external services across blockchain infrastructure, compliance, payments, communications, and monitoring. This document details each integration, its purpose, implementation approach, and configuration requirements.

---

## 1. 0G (Zero Gravity) — Decentralized AI Infrastructure

0G is the most critical integration partner. It provides four components that Clue uses for compliance, document management, and security.

### 0G Storage — Document Storage

**Purpose:** Encrypted, decentralized storage for sensitive documents.

**What gets stored:**
- KYC documents (passports, national IDs, proof of address, selfies)
- Asset documents (title deeds, business registrations, lease agreements, financial statements)
- Compliance audit trails (verification logs, AML screening results)
- Payout receipts and distribution records

**Implementation:**

```typescript
import { ZgFile, getFlowContract } from '@0glabs/0g-ts-sdk';

class ZeroGStorageService {
  private flowContract: any;

  async uploadDocument(
    file: Buffer,
    encryptionKey: string,
    metadata: { userId: string; docType: string }
  ): Promise<{ storageRef: string; fileHash: string }> {
    // 1. Encrypt file with AES-256-GCM
    const encrypted = await encrypt(file, encryptionKey);

    // 2. Create 0G file object
    const zgFile = await ZgFile.fromBuffer(encrypted);

    // 3. Upload to 0G Storage
    const [tx, hash] = await zgFile.uploadFile(this.flowContract);

    // 4. Return reference for later retrieval
    return {
      storageRef: hash,
      fileHash: sha256(file),
    };
  }

  async retrieveDocument(
    storageRef: string,
    encryptionKey: string
  ): Promise<Buffer> {
    // 1. Download from 0G Storage
    const zgFile = await ZgFile.fromHash(storageRef);
    const encrypted = await zgFile.downloadFile();

    // 2. Decrypt
    return decrypt(encrypted, encryptionKey);
  }
}
```

**Why 0G Storage over alternatives:**
- Immutable and tamper-proof (Merkle proofs verify data integrity).
- Decentralized — no single point of failure or censorship.
- Encryption at rest with client-side key management.
- Compliance-friendly — data can be provably deleted when retention period expires (via key destruction).

### 0G Sealed Inference (TEE) — KYC Verification

**Purpose:** Privacy-preserving identity verification using AI models running inside Trusted Execution Environments.

**How it works:**
1. User uploads identity documents to 0G Storage (encrypted).
2. Backend sends a verification request to 0G Sealed Inference.
3. The AI model runs inside a TEE (Intel SGX or AMD SEV) — not even the node operator can access the data.
4. The model verifies: document authenticity, face match (selfie vs. ID photo), data extraction (name, DOB, ID number).
5. The TEE returns a verification result (approved/rejected) with a confidence score.
6. Personal data never leaves the TEE. Only the binary result and metadata are returned.

**Integration flow:**

```
User uploads docs → 0G Storage (encrypted)
    ↓
Backend sends verification request → 0G Sealed Inference
    ↓
TEE processes documents (AI model inside enclave)
    ↓
Result returned: { status: 'approved', confidence: 0.97, level: 2 }
    ↓
Backend updates user KYC status → ClueKYCRegistry on-chain
```

**Key configuration:**
- Model ID for document verification (provided by 0G).
- TEE attestation verification — backend validates that the result came from a genuine TEE.
- Confidence threshold: minimum 0.85 for basic KYC, 0.95 for enhanced KYC.

### 0G Chain — Compliance Registry

**Purpose:** Permanent, tamper-proof record of compliance actions.

**What gets recorded:**
- KYC verification events (who was verified, when, at what level).
- Compliance status changes (approved → expired → re-verified).
- AML screening results (flagged/cleared, without personal details).
- Audit trail entries for regulatory inspection.

**Why 0G Chain in addition to BSC:**
- Separation of concerns — compliance data on a dedicated chain, asset/financial data on BSC.
- 0G Chain's sub-second finality and high throughput handle compliance writes efficiently.
- Cross-chain queries allow BSC contracts to verify compliance status via 0G Chain.

### 0G Compute — AML Monitoring

**Purpose:** Continuous anti-money laundering analysis using decentralized GPU compute.

**What gets analyzed:**
- Transaction patterns across all users and assets.
- Unusual trading behavior (wash trading, layering, structuring).
- Address screening against sanctions lists (OFAC, EU, UN).
- Cross-reference with known suspicious addresses.

**Implementation:**
- Hourly cron job submits recent transaction data to 0G Compute.
- AI model analyzes patterns and returns risk scores.
- Transactions with risk score > threshold trigger manual review alerts.
- All results are logged to the audit trail on 0G Storage.

---

## 2. BNB Chain — Primary Blockchain

**Purpose:** Smart contract deployment, transaction execution, and on-chain data.

### RPC Providers

| Provider | URL | Use Case |
|----------|-----|----------|
| **BSC Public RPC** | `https://bsc-dataseed1.binance.org` | Primary |
| **BSC Public RPC (Backup)** | `https://bsc-dataseed2.binance.org` | Failover |
| **NodeReal** | `https://bsc-mainnet.nodereal.io/v1/<key>` | High-throughput indexing |
| **Ankr** | `https://rpc.ankr.com/bsc/<key>` | Additional redundancy |

**Configuration:** The backend uses a provider pool with automatic failover. If the primary RPC fails, requests are routed to the next available provider.

### Gas Sponsorship

BNB Chain offers gas sponsorship programs for approved dApps. If Clue qualifies:
- Users' first N transactions are sponsored (gas paid by the protocol).
- Reduces onboarding friction for new users who may not have BNB for gas.
- Implemented via a Paymaster contract or meta-transactions (ERC-2771).

---

## 3. Chainlink — Oracle Services

**Purpose:** External data feeds for asset pricing and verifiable randomness.

### Price Feeds
- Used if Clue needs to convert between currencies (e.g., BNB/USD, USDT/USD).
- BSC-deployed Chainlink feeds provide tamper-proof price data.
- Not needed for asset share prices (those are determined by marketplace activity), but useful for portfolio value calculations in different denominations.

### VRF (Verifiable Random Function)
- Reserved for future use if any feature requires provable randomness (e.g., lottery-based allocation for oversubscribed assets).

**Configuration:**
```
CHAINLINK_BNB_USD_FEED=0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE
CHAINLINK_VRF_COORDINATOR=0xc587d9053cd1118f25F645F9E08BB98c9712A4EE
CHAINLINK_VRF_KEY_HASH=0x...
```

---

## 4. The Graph — Blockchain Indexing

**Purpose:** Index on-chain events for fast querying without direct RPC calls.

### Subgraph Schema

The Clue subgraph indexes events from all five smart contracts:

```graphql
type Asset @entity {
  id: ID!
  tokenId: BigInt!
  name: String!
  assetType: String!
  totalShares: BigInt!
  totalValue: BigInt!
  creator: User!
  active: Boolean!
  createdAt: BigInt!
  holdings: [Holding!]! @derivedFrom(field: "asset")
  payouts: [Payout!]! @derivedFrom(field: "asset")
  orders: [Order!]! @derivedFrom(field: "asset")
}

type User @entity {
  id: ID!                    # wallet address
  kycStatus: String!
  kycLevel: Int!
  holdings: [Holding!]! @derivedFrom(field: "user")
  orders: [Order!]! @derivedFrom(field: "seller")
}

type Holding @entity {
  id: ID!                    # assetId-userId
  asset: Asset!
  user: User!
  balance: BigInt!
  lastUpdated: BigInt!
}

type Payout @entity {
  id: ID!
  asset: Asset!
  totalAmount: BigInt!
  recipientCount: Int!
  period: String!
  timestamp: BigInt!
}

type Order @entity {
  id: ID!
  asset: Asset!
  seller: User!
  shares: BigInt!
  sharesRemaining: BigInt!
  pricePerShare: BigInt!
  active: Boolean!
  createdAt: BigInt!
  fills: [OrderFill!]! @derivedFrom(field: "order")
}

type OrderFill @entity {
  id: ID!
  order: Order!
  buyer: User!
  sharesFilled: BigInt!
  totalPaid: BigInt!
  timestamp: BigInt!
}
```

**Indexed events:**
- `AssetCreated` → creates `Asset` entity
- `TransferSingle` / `TransferBatch` → updates `Holding` entities
- `PayoutDistributed` → creates `Payout` entity
- `OrderCreated` / `OrderFilled` / `OrderCancelled` → manages `Order` entities
- `KYCStatusUpdated` → updates `User` entity

**Deployment:**
- Hosted service for development and testnet.
- Decentralized network for mainnet (with The Graph's GRT token for query fees).

---

## 5. IPFS — Fallback Document Storage

**Purpose:** Backup storage layer if 0G Storage is temporarily unavailable.

- Asset images and public metadata are stored on IPFS via Pinata or nft.storage.
- Non-sensitive documents (marketing materials, public asset descriptions) use IPFS.
- Sensitive documents (KYC, legal agreements) always use 0G Storage with encryption.

**Configuration:**
```
IPFS_GATEWAY=https://gateway.pinata.cloud
PINATA_API_KEY=<key>
PINATA_SECRET_KEY=<key>
```

---

## 6. WalletConnect v2 — Multi-Wallet Support

**Purpose:** Universal wallet connection protocol supporting 300+ wallets.

**Implementation:** Integrated via wagmi's `walletConnect` connector.

**Key features:**
- QR code scanning for desktop-to-mobile wallet connections.
- Deep linking for mobile browser-to-wallet-app connections.
- Session persistence across page refreshes.
- Multi-chain support (BNB Chain + future chains).

**Configuration:**
```
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=<project-id>
```

The project ID is obtained from WalletConnect Cloud (https://cloud.walletconnect.com).

---

## 7. Payment Processors — Fiat On-Ramp

**Purpose:** Allow users to purchase crypto (BNB, USDT, BUSD) with credit/debit cards or bank transfers. This is a V2 feature, but the integration points are planned now.

### MoonPay

| Feature | Detail |
|---------|--------|
| **Coverage** | 160+ countries, supports NGN, KES, GHS, ZAR |
| **Methods** | Credit/debit card, bank transfer, mobile money |
| **Currencies** | BNB, USDT, BUSD on BSC |
| **Integration** | Widget embed or redirect |
| **KYC** | MoonPay handles its own KYC (separate from Clue's) |

### Transak (Alternative)

| Feature | Detail |
|---------|--------|
| **Coverage** | 150+ countries, strong African coverage |
| **Methods** | Card, bank, mobile money, UPI |
| **Integration** | SDK or iframe widget |

**Implementation plan:**
- Embed widget in the "Buy Shares" flow.
- User selects "Pay with Card" → widget opens → user completes purchase → crypto arrives in wallet → user proceeds to buy shares.
- The fiat-to-crypto conversion is handled entirely by the payment processor. Clue never touches fiat.

---

## 8. Resend — Email Notifications

**Purpose:** Transactional email delivery for notifications and alerts.

**Email types:**

| Email | Trigger | Content |
|-------|---------|---------|
| Welcome | First wallet connection | Welcome message, platform overview |
| Payout Received | Payout distribution | Amount, asset, period, tx hash |
| Order Filled | Marketplace order executed | Shares, price, total, tx hash |
| KYC Approved | Verification completed | Status, next steps |
| KYC Rejected | Verification failed | Reason, how to re-submit |
| Price Alert | Asset price moves >5% | Asset, current price, change % |
| Security Alert | Login from new device/IP | Device info, location, action needed |

**Implementation:**

```typescript
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

await resend.emails.send({
  from: 'Clue <notifications@clue.finance>',
  to: user.email,
  subject: `Payout received: $${amount} from ${assetName}`,
  react: PayoutReceivedEmail({ amount, assetName, period, txHash }),
});
```

**Configuration:**
```
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=notifications@clue.finance
RESEND_DOMAIN=clue.finance
```

---

## 9. Web Push Notifications

**Purpose:** Browser-based push notifications for real-time alerts when the user is not on the site.

**Implementation:**
- Service Worker registered on first visit.
- User opts in to push notifications.
- Backend sends push via Web Push API (using the `web-push` npm package).
- Push events: payout received, order filled, KYC status change.

---

## 10. Analytics — PostHog

**Purpose:** Product analytics, user behavior tracking, feature flags.

**Why PostHog over Mixpanel:**
- Open-source and self-hostable (privacy-friendly).
- Built-in session replay, feature flags, and A/B testing.
- Generous free tier (1M events/month).
- EU data residency option for GDPR compliance.

**Tracked events:**

| Event | Properties |
|-------|-----------|
| `wallet_connected` | wallet_type, chain_id |
| `asset_viewed` | asset_id, asset_type, source (marketplace/direct) |
| `asset_created` | asset_type, total_value, total_shares |
| `shares_purchased` | asset_id, shares, total_amount, source |
| `shares_listed` | asset_id, shares, ask_price |
| `payout_received` | asset_id, amount |
| `kyc_started` | — |
| `kyc_completed` | status (approved/rejected), duration |

**Configuration:**
```
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://eu.posthog.com  # EU instance
```

---

## 11. Monitoring — Sentry + Grafana

### Sentry — Error Tracking

**Purpose:** Capture, alert on, and debug errors across frontend and backend.

**Configuration:**
- Frontend: `@sentry/nextjs` integration with source maps.
- Backend: `@sentry/nestjs` integration with request context.
- Smart contracts: Not applicable (on-chain errors are caught by ethers.js and reported).

**Alert rules:**
- Any unhandled exception → immediate alert to #errors Slack channel.
- Error rate > 1% of requests → escalation alert.
- Specific errors (payout failure, contract revert) → high-priority alert.

### Grafana — Infrastructure Monitoring

**Purpose:** Dashboards for system health, performance, and business metrics.

**Dashboards:**

| Dashboard | Metrics |
|-----------|---------|
| **API Health** | Request rate, latency (p50, p95, p99), error rate, status code distribution |
| **Database** | Connection pool usage, query latency, slow queries, storage usage |
| **Redis** | Hit rate, memory usage, connected clients, pub/sub message rate |
| **Bull Queues** | Job throughput, failure rate, queue depth, processing time |
| **Blockchain** | Gas prices, transaction confirmation times, contract call success rate |
| **Business** | Active users, assets created, trades executed, total value locked, payout volume |

**Data sources:**
- Prometheus (scraped from NestJS metrics endpoint).
- PostgreSQL direct query for business metrics.
- Redis INFO command for cache metrics.
- Custom exporter for Bull queue metrics.

---

## Integration Dependency Map

```
                    ┌─────────────┐
                    │    Clue      │
                    │   Backend    │
                    └──────┬──────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   ┌────▼────┐       ┌────▼────┐       ┌────▼────┐
   │ BNB Chain│       │   0G    │       │ The Graph│
   │(Required)│       │(Required│       │(Required)│
   └─────────┘       │ for KYC)│       └──────────┘
                      └─────────┘
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   ┌────▼────┐       ┌────▼────┐       ┌────▼────┐
   │  Resend │       │ PostHog │       │ Sentry  │
   │(P1 - can│       │(P1 - can│       │(P0 - need│
   │ defer)  │       │ defer)  │       │ for prod)│
   └─────────┘       └─────────┘       └──────────┘
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   ┌────▼────┐       ┌────▼────┐       ┌────▼────┐
   │ MoonPay │       │Chainlink│       │  IPFS   │
   │(V2 only)│       │(if needed│      │(fallback)│
   └─────────┘       │ for feeds│      └──────────┘
                      └─────────┘
```

**Launch-critical integrations:** BNB Chain, 0G (Storage + Sealed Inference), The Graph, Sentry.

**Important but deferrable:** Resend, PostHog, WalletConnect (MetaMask injected is sufficient for launch).

**V2 integrations:** MoonPay/Transak, Chainlink, Grafana (full setup), Web Push.
