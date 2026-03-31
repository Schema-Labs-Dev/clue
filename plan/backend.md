# Clue — Backend Design

## Overview

The Clue backend is built on NestJS with a modular architecture where each business domain is encapsulated in its own module. The backend serves as the intermediary between the frontend, the database, the blockchain, and external services. It handles business logic, data persistence, background job processing, real-time updates, and API access control.

---

## NestJS Module Structure

```
┌─────────────────────────────────────────────────────────┐
│                      AppModule                          │
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌────────────┐           │
│  │ AuthModule│  │UserModule│  │ KycModule  │           │
│  └──────────┘  └──────────┘  └────────────┘           │
│                                                         │
│  ┌──────────┐  ┌────────────┐  ┌──────────────┐       │
│  │AssetModule│  │OwnershipMod│  │ PayoutModule │       │
│  └──────────┘  └────────────┘  └──────────────┘       │
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │MarketplaceMod│  │NotificationMod│  │ WebhookModule│ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌────────────┐           │
│  │PrismaModule│ │RedisModule│  │ BullModule │           │
│  └──────────┘  └──────────┘  └────────────┘           │
└─────────────────────────────────────────────────────────┘
```

### Module Descriptions

| Module | Responsibility |
|--------|---------------|
| **AuthModule** | Wallet-based authentication, nonce generation, signature verification, JWT issuance and validation |
| **UserModule** | User profile management, wallet address registry, preferences, notification settings |
| **AssetModule** | Asset creation, update, retrieval, document management, smart contract interaction for minting |
| **OwnershipModule** | Ownership share tracking, stakeholder assignment, cap table management, transfer history |
| **PayoutModule** | Payout creation, distribution calculation, smart contract execution, distribution history |
| **MarketplaceModule** | Order creation, order book management, trade execution, price feed aggregation |
| **KycModule** | KYC document upload (to 0G Storage), verification status polling (from 0G Sealed Inference), compliance registry updates |
| **NotificationModule** | Email notifications (via Resend), push notifications, in-app notification feed, WebSocket event dispatch |
| **WebhookModule** | Incoming webhooks from external services (payment processors, 0G callbacks), outgoing webhooks for integrators |
| **PrismaModule** | Database connection management, Prisma client injection, health checks |
| **RedisModule** | Redis connection, caching utilities, pub/sub management |
| **BullModule** | Job queue registration, worker configuration, retry policies, dead letter handling |

---

## Database Schema (PostgreSQL + Prisma)

### Entity Relationship Overview

```
users ─────────────┐
  │                 │
  ├─→ assets        │
  │     │           │
  │     ├─→ ownership_shares
  │     │           │
  │     ├─→ payouts │
  │     │     │     │
  │     │     └─→ payout_distributions
  │     │           │
  │     ├─→ marketplace_listings
  │     │     │
  │     │     └─→ orders
  │     │
  │     └─→ documents
  │
  ├─→ kyc_documents
  │     │
  │     └─→ kyc_verifications
  │
  ├─→ team_members ──→ teams
  │                       │
  │                       └─→ workspaces
  │
  └─→ notifications
```

### Table Definitions

#### `users`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique user identifier |
| `wallet_address` | `VARCHAR(42)` | UNIQUE, NOT NULL | Ethereum-format wallet address (checksummed) |
| `display_name` | `VARCHAR(100)` | NULLABLE | Optional display name |
| `avatar_url` | `TEXT` | NULLABLE | Avatar image URL |
| `email` | `VARCHAR(255)` | UNIQUE, NULLABLE | Optional email for notifications |
| `kyc_status` | `ENUM('none','pending','verified','rejected')` | DEFAULT 'none' | Current KYC verification status |
| `kyc_level` | `INTEGER` | DEFAULT 0 | KYC tier (0=none, 1=basic, 2=enhanced) |
| `nonce` | `VARCHAR(64)` | NOT NULL | Current auth nonce for signature verification |
| `last_login_at` | `TIMESTAMP` | NULLABLE | Last successful authentication |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | Account creation timestamp |
| `updated_at` | `TIMESTAMP` | Auto-updated | Last modification timestamp |

**Indexes:** `wallet_address` (unique), `email` (unique, partial where not null), `kyc_status`

#### `assets`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | Unique asset identifier |
| `token_id` | `BIGINT` | UNIQUE, NOT NULL | ERC-1155 token ID on-chain |
| `name` | `VARCHAR(200)` | NOT NULL | Asset display name |
| `type` | `ENUM('property','business','investment')` | NOT NULL | Asset category |
| `location` | `VARCHAR(300)` | NOT NULL | Physical location of the asset |
| `description` | `TEXT` | NOT NULL | Detailed asset description |
| `total_value` | `DECIMAL(18,2)` | NOT NULL | Total asset valuation in USD |
| `share_price` | `DECIMAL(18,6)` | NOT NULL | Current price per share in USD |
| `total_shares` | `INTEGER` | NOT NULL | Total number of shares issued |
| `shares_available` | `INTEGER` | NOT NULL | Shares currently available for purchase |
| `monthly_yield` | `DECIMAL(18,2)` | DEFAULT 0 | Current monthly income generated |
| `yield_percent` | `DECIMAL(5,2)` | DEFAULT 0 | Annualized yield percentage |
| `image_url` | `TEXT` | NULLABLE | Primary asset image |
| `contract_address` | `VARCHAR(42)` | NOT NULL | ERC-1155 contract address |
| `payout_frequency` | `ENUM('weekly','monthly','quarterly','annual')` | DEFAULT 'monthly' | How often payouts are distributed |
| `status` | `ENUM('draft','pending_verification','active','paused','closed')` | DEFAULT 'draft' | Asset lifecycle status |
| `verified` | `BOOLEAN` | DEFAULT false | Whether asset documentation has been verified |
| `creator_id` | `UUID` | FK → users.id | User who created the asset |
| `team_id` | `UUID` | FK → teams.id, NULLABLE | Associated team/workspace |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |
| `updated_at` | `TIMESTAMP` | Auto-updated | |

**Indexes:** `token_id` (unique), `type`, `status`, `creator_id`, `(type, status)` composite, `share_price`, full-text on `(name, description, location)`

#### `ownership_shares`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `asset_id` | `UUID` | FK → assets.id | Asset these shares belong to |
| `user_id` | `UUID` | FK → users.id | Shareholder |
| `shares_owned` | `INTEGER` | NOT NULL, CHECK > 0 | Number of shares held |
| `percentage` | `DECIMAL(5,2)` | NOT NULL | Ownership percentage (derived, cached) |
| `avg_buy_price` | `DECIMAL(18,6)` | NOT NULL | Volume-weighted average purchase price |
| `acquired_at` | `TIMESTAMP` | DEFAULT `NOW()` | When the first shares were acquired |
| `last_transfer_at` | `TIMESTAMP` | NULLABLE | Most recent transfer/trade |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |
| `updated_at` | `TIMESTAMP` | Auto-updated | |

**Indexes:** `(asset_id, user_id)` unique composite, `user_id`, `asset_id`

#### `transactions`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `type` | `ENUM('buy','sell','transfer','payout','mint')` | NOT NULL | Transaction type |
| `asset_id` | `UUID` | FK → assets.id | Related asset |
| `from_user_id` | `UUID` | FK → users.id, NULLABLE | Sender (null for mints) |
| `to_user_id` | `UUID` | FK → users.id, NULLABLE | Receiver (null for burns) |
| `shares` | `INTEGER` | NOT NULL | Number of shares transacted |
| `price_per_share` | `DECIMAL(18,6)` | NOT NULL | Price at time of transaction |
| `total_amount` | `DECIMAL(18,2)` | NOT NULL | Total value of transaction |
| `tx_hash` | `VARCHAR(66)` | NULLABLE | On-chain transaction hash |
| `block_number` | `BIGINT` | NULLABLE | Block in which the transaction was confirmed |
| `status` | `ENUM('pending','confirmed','failed','cancelled')` | DEFAULT 'pending' | |
| `gas_used` | `BIGINT` | NULLABLE | Gas consumed by the transaction |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |

**Indexes:** `asset_id`, `from_user_id`, `to_user_id`, `tx_hash` (unique where not null), `status`, `created_at`

#### `payouts`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `asset_id` | `UUID` | FK → assets.id | Asset generating the payout |
| `total_amount` | `DECIMAL(18,2)` | NOT NULL | Total payout amount |
| `period` | `VARCHAR(50)` | NOT NULL | Payout period label (e.g., "March 2026") |
| `period_start` | `DATE` | NOT NULL | Start of the income period |
| `period_end` | `DATE` | NOT NULL | End of the income period |
| `status` | `ENUM('pending','processing','distributed','failed')` | DEFAULT 'pending' | |
| `tx_hash` | `VARCHAR(66)` | NULLABLE | On-chain distribution transaction hash |
| `distributed_at` | `TIMESTAMP` | NULLABLE | When distribution was executed |
| `created_by` | `UUID` | FK → users.id | User who initiated the payout |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |

**Indexes:** `asset_id`, `status`, `(asset_id, period_start)` unique composite

#### `payout_distributions`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `payout_id` | `UUID` | FK → payouts.id | Parent payout |
| `user_id` | `UUID` | FK → users.id | Recipient |
| `shares_at_snapshot` | `INTEGER` | NOT NULL | Shares held at time of distribution |
| `percentage_at_snapshot` | `DECIMAL(5,2)` | NOT NULL | Ownership % at time of distribution |
| `amount` | `DECIMAL(18,2)` | NOT NULL | Amount distributed to this user |
| `tx_hash` | `VARCHAR(66)` | NULLABLE | Individual distribution tx hash (if separate) |
| `status` | `ENUM('pending','sent','confirmed','failed')` | DEFAULT 'pending' | |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |

**Indexes:** `payout_id`, `user_id`, `(payout_id, user_id)` unique composite

#### `kyc_documents`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `user_id` | `UUID` | FK → users.id | Document owner |
| `document_type` | `ENUM('passport','national_id','drivers_license','proof_of_address','selfie')` | NOT NULL | |
| `storage_ref` | `TEXT` | NOT NULL | 0G Storage reference (encrypted) |
| `file_hash` | `VARCHAR(66)` | NOT NULL | SHA-256 hash of the original file |
| `file_name` | `VARCHAR(255)` | NOT NULL | Original file name |
| `mime_type` | `VARCHAR(100)` | NOT NULL | File MIME type |
| `file_size` | `BIGINT` | NOT NULL | File size in bytes |
| `encryption_key_ref` | `TEXT` | NOT NULL | Reference to the encryption key (stored securely) |
| `uploaded_at` | `TIMESTAMP` | DEFAULT `NOW()` | |

**Indexes:** `user_id`, `(user_id, document_type)` composite

#### `kyc_verifications`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `user_id` | `UUID` | FK → users.id | User being verified |
| `document_ids` | `UUID[]` | NOT NULL | Array of kyc_document IDs used |
| `provider` | `VARCHAR(50)` | DEFAULT '0g_sealed' | Verification provider |
| `status` | `ENUM('pending','processing','approved','rejected','needs_review')` | NOT NULL | |
| `confidence_score` | `DECIMAL(5,4)` | NULLABLE | AI confidence score (0.0000–1.0000) |
| `rejection_reason` | `TEXT` | NULLABLE | Why verification was rejected |
| `verified_at` | `TIMESTAMP` | NULLABLE | When verification completed |
| `expires_at` | `TIMESTAMP` | NULLABLE | When the verification expires |
| `metadata` | `JSONB` | NULLABLE | Additional verification metadata |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |

**Indexes:** `user_id`, `status`, `expires_at`

#### `marketplace_listings`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `asset_id` | `UUID` | FK → assets.id | Asset being listed |
| `seller_id` | `UUID` | FK → users.id | User selling shares |
| `shares_listed` | `INTEGER` | NOT NULL, CHECK > 0 | Number of shares for sale |
| `shares_remaining` | `INTEGER` | NOT NULL | Shares not yet filled |
| `ask_price` | `DECIMAL(18,6)` | NOT NULL | Price per share |
| `original_buy_price` | `DECIMAL(18,6)` | NOT NULL | Seller's average buy price (for P&L display) |
| `status` | `ENUM('active','partially_filled','filled','cancelled','expired')` | DEFAULT 'active' | |
| `expires_at` | `TIMESTAMP` | NULLABLE | Optional expiration |
| `on_chain_order_id` | `BIGINT` | NULLABLE | Smart contract order ID |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |
| `updated_at` | `TIMESTAMP` | Auto-updated | |

**Indexes:** `asset_id`, `seller_id`, `status`, `(asset_id, status, ask_price)` composite for order book queries

#### `orders`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `listing_id` | `UUID` | FK → marketplace_listings.id | Related listing |
| `buyer_id` | `UUID` | FK → users.id | Buyer |
| `shares_purchased` | `INTEGER` | NOT NULL | |
| `price_per_share` | `DECIMAL(18,6)` | NOT NULL | Execution price |
| `total_amount` | `DECIMAL(18,2)` | NOT NULL | Total order value |
| `fee_amount` | `DECIMAL(18,2)` | DEFAULT 0 | Platform fee charged |
| `tx_hash` | `VARCHAR(66)` | NULLABLE | On-chain transaction hash |
| `status` | `ENUM('pending','confirmed','failed','refunded')` | DEFAULT 'pending' | |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |

**Indexes:** `listing_id`, `buyer_id`, `status`, `created_at`

#### `teams`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `name` | `VARCHAR(200)` | NOT NULL | Team name |
| `description` | `TEXT` | NULLABLE | |
| `avatar_url` | `TEXT` | NULLABLE | |
| `owner_id` | `UUID` | FK → users.id | Team creator/owner |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |
| `updated_at` | `TIMESTAMP` | Auto-updated | |

#### `team_members`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `team_id` | `UUID` | FK → teams.id | |
| `user_id` | `UUID` | FK → users.id | |
| `role` | `ENUM('owner','admin','member','viewer')` | DEFAULT 'member' | |
| `joined_at` | `TIMESTAMP` | DEFAULT `NOW()` | |

**Indexes:** `(team_id, user_id)` unique composite

#### `workspaces`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `team_id` | `UUID` | FK → teams.id | |
| `name` | `VARCHAR(200)` | NOT NULL | Workspace name |
| `description` | `TEXT` | NULLABLE | |
| `settings` | `JSONB` | DEFAULT '{}' | Workspace configuration |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |
| `updated_at` | `TIMESTAMP` | Auto-updated | |

#### `notifications`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK | |
| `user_id` | `UUID` | FK → users.id | Recipient |
| `type` | `VARCHAR(50)` | NOT NULL | Notification type (e.g., 'payout_received', 'order_filled') |
| `title` | `VARCHAR(200)` | NOT NULL | Short title |
| `body` | `TEXT` | NOT NULL | Full notification content |
| `data` | `JSONB` | NULLABLE | Structured payload (asset_id, tx_hash, etc.) |
| `read` | `BOOLEAN` | DEFAULT false | Whether the user has read it |
| `read_at` | `TIMESTAMP` | NULLABLE | |
| `created_at` | `TIMESTAMP` | DEFAULT `NOW()` | |

**Indexes:** `user_id`, `(user_id, read)` composite, `created_at`

---

## API Endpoints

### AuthModule

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/auth/nonce` | Request a nonce for wallet signature | No |
| `POST` | `/api/v1/auth/verify` | Submit signed message, receive JWT | No |
| `POST` | `/api/v1/auth/refresh` | Refresh an expiring JWT | Yes |
| `POST` | `/api/v1/auth/logout` | Invalidate current session | Yes |

### UserModule

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/users/me` | Get current user profile | Yes |
| `PATCH` | `/api/v1/users/me` | Update display name, email, avatar | Yes |
| `GET` | `/api/v1/users/me/notifications` | List notifications (paginated) | Yes |
| `PATCH` | `/api/v1/users/me/notifications/:id/read` | Mark notification as read | Yes |
| `POST` | `/api/v1/users/me/notifications/read-all` | Mark all as read | Yes |

### AssetModule

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/assets` | List all assets (paginated, filterable) | No |
| `GET` | `/api/v1/assets/:id` | Get asset detail | No |
| `POST` | `/api/v1/assets` | Create a new asset (initiates on-chain mint) | Yes + KYC |
| `PATCH` | `/api/v1/assets/:id` | Update asset metadata | Yes (creator) |
| `GET` | `/api/v1/assets/:id/price-history` | Get historical price data | No |
| `GET` | `/api/v1/assets/:id/activity` | Get activity feed for an asset | No |
| `POST` | `/api/v1/assets/:id/documents` | Upload supporting document | Yes (creator) |
| `GET` | `/api/v1/assets/:id/documents` | List asset documents | Yes (stakeholder) |

### OwnershipModule

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/assets/:id/ownership` | Get cap table / ownership breakdown | No |
| `POST` | `/api/v1/assets/:id/ownership/assign` | Assign shares to a stakeholder | Yes (creator) |
| `POST` | `/api/v1/assets/:id/ownership/transfer` | Transfer shares to another wallet | Yes (holder) |
| `GET` | `/api/v1/portfolio` | Get current user's portfolio (all holdings) | Yes |
| `GET` | `/api/v1/portfolio/history` | Get transaction history | Yes |

### PayoutModule

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/assets/:id/payouts` | List payout history for an asset | No |
| `POST` | `/api/v1/assets/:id/payouts` | Create a new payout (initiate distribution) | Yes (creator) |
| `GET` | `/api/v1/payouts/:id` | Get payout detail with per-user breakdown | Yes |
| `GET` | `/api/v1/users/me/payouts` | Get all payouts received by current user | Yes |

### MarketplaceModule

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/marketplace/listings` | Browse all active listings (filterable) | No |
| `GET` | `/api/v1/marketplace/listings/:id` | Get listing detail | No |
| `POST` | `/api/v1/marketplace/listings` | Create a sell listing | Yes + KYC |
| `DELETE` | `/api/v1/marketplace/listings/:id` | Cancel a listing | Yes (seller) |
| `GET` | `/api/v1/assets/:id/orderbook` | Get order book (bids + asks) | No |
| `POST` | `/api/v1/marketplace/orders` | Place a buy order | Yes + KYC |
| `GET` | `/api/v1/users/me/orders` | Get current user's order history | Yes |

### KycModule

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/kyc/status` | Get current KYC status | Yes |
| `POST` | `/api/v1/kyc/documents` | Upload a KYC document (to 0G Storage) | Yes |
| `GET` | `/api/v1/kyc/documents` | List uploaded KYC documents | Yes |
| `POST` | `/api/v1/kyc/verify` | Initiate KYC verification (triggers 0G Sealed Inference) | Yes |
| `GET` | `/api/v1/kyc/verification/:id` | Check verification result | Yes |

---

## Background Jobs (Bull Queues)

### Payout Distribution Queue

```typescript
// Queue: 'payout-distribution'
// Trigger: When a payout record is created via API
// Schedule: Can also run on cron for recurring payouts

interface PayoutDistributionJob {
  payoutId: string;
  assetId: string;
  totalAmount: number;
}

// Worker logic:
// 1. Fetch all ownership_shares for the asset
// 2. Calculate each shareholder's distribution amount
// 3. Create payout_distribution records
// 4. Call CluePayoutEngine.distribute() on-chain
// 5. Wait for transaction confirmation
// 6. Update statuses to 'confirmed'
// 7. Emit WebSocket events
// 8. Send email/push notifications

// Retry policy: 3 retries with exponential backoff (30s, 120s, 480s)
// Dead letter: Failed jobs moved to 'payout-distribution-failed' for manual review
```

### Price Oracle Update Queue

```typescript
// Queue: 'price-oracle'
// Schedule: Every 5 minutes via cron
// Purpose: Update cached asset prices from on-chain data and marketplace activity

// Worker logic:
// 1. Query recent trades for each asset
// 2. Calculate VWAP (volume-weighted average price)
// 3. Update assets.share_price in DB
// 4. Update Redis cache
// 5. Emit 'price:update' WebSocket events
```

### KYC Status Polling Queue

```typescript
// Queue: 'kyc-polling'
// Trigger: After a KYC verification is initiated
// Schedule: Poll every 30 seconds until terminal state

// Worker logic:
// 1. Query 0G Sealed Inference for verification status
// 2. If still processing, re-queue with delay
// 3. If complete, update kyc_verifications record
// 4. Update users.kyc_status
// 5. If approved, update ClueKYCRegistry on-chain
// 6. Notify user via WebSocket and email
```

### AML Monitoring Queue

```typescript
// Queue: 'aml-monitoring'
// Schedule: Every hour via cron
// Purpose: Scan recent transactions for suspicious patterns

// Worker logic:
// 1. Fetch transactions from the last hour
// 2. Send to 0G Compute for pattern analysis
// 3. Flag any suspicious activity
// 4. Create internal alert if risk score exceeds threshold
// 5. Log to audit trail
```

### Notification Dispatch Queue

```typescript
// Queue: 'notifications'
// Trigger: Any event that requires user notification
// Purpose: Decouple notification sending from business logic

// Worker logic:
// 1. Determine notification channels (in-app, email, push)
// 2. Create notification record in DB
// 3. Emit WebSocket event for in-app
// 4. Call Resend API for email
// 5. Call web push API if subscribed
```

---

## Caching Strategy (Redis)

### Cached Data

| Key Pattern | TTL | Data | Invalidation |
|-------------|-----|------|-------------|
| `asset:{id}` | 5 min | Full asset object | On asset update |
| `asset:{id}:price` | 30 sec | Current share price | On price oracle update |
| `asset:{id}:orderbook` | 10 sec | Order book snapshot | On new order/fill |
| `assets:list:{hash}` | 2 min | Paginated asset list (hash of query params) | On any asset change |
| `portfolio:{userId}` | 1 min | User's portfolio summary | On any trade/payout for user |
| `user:{userId}` | 10 min | User profile | On profile update |
| `kyc:{userId}:status` | 5 min | KYC status | On KYC status change |
| `nonce:{address}` | 5 min | Auth nonce | On successful verification |

### Cache-Aside Pattern

```typescript
async getAsset(id: string): Promise<Asset> {
  // 1. Check Redis
  const cached = await this.redis.get(`asset:${id}`);
  if (cached) return JSON.parse(cached);

  // 2. Query database
  const asset = await this.prisma.asset.findUnique({ where: { id } });
  if (!asset) throw new NotFoundException();

  // 3. Store in Redis
  await this.redis.set(`asset:${id}`, JSON.stringify(asset), 'EX', 300);

  return asset;
}
```

### Pub/Sub for Real-Time

Redis pub/sub is used to fan out events from backend workers to WebSocket servers:

```
Worker completes payout → publishes to 'events:payout' channel
→ All WebSocket server instances receive the message
→ Each server forwards to connected clients watching that asset
```

---

## Rate Limiting

| Scope | Limit | Window |
|-------|-------|--------|
| Unauthenticated requests (per IP) | 60 requests | 1 minute |
| Authenticated requests (per user) | 300 requests | 1 minute |
| Auth endpoints (per IP) | 10 requests | 1 minute |
| Asset creation (per user) | 5 requests | 1 hour |
| Order placement (per user) | 30 requests | 1 minute |
| KYC upload (per user) | 10 requests | 1 hour |
| WebSocket connections (per user) | 3 connections | Concurrent |

Rate limiting is implemented using `@nestjs/throttler` with Redis as the backing store (shared across instances).

---

## Error Handling

### Standard Error Response

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": [
    {
      "field": "totalShares",
      "message": "totalShares must be a positive integer"
    }
  ],
  "timestamp": "2026-03-27T12:00:00.000Z",
  "path": "/api/v1/assets"
}
```

### Error Handling Patterns

- **Global Exception Filter**: Catches all unhandled exceptions, logs them to Sentry, and returns sanitized error responses (no stack traces in production).
- **Validation Pipe**: All DTOs are validated using `class-validator` decorators. Invalid requests are rejected at the controller level before reaching business logic.
- **Transaction Rollback**: Database operations that span multiple tables use Prisma's `$transaction` to ensure atomicity.
- **Smart Contract Errors**: On-chain transaction failures are caught, logged, and the user is notified. Failed payouts are retried via the dead letter queue.

---

## Environment Variables

```bash
# Database
DATABASE_URL=postgresql://user:password@host:5432/clue
DATABASE_POOL_SIZE=20

# Redis
REDIS_URL=redis://host:6379
REDIS_PASSWORD=

# JWT
JWT_SECRET=<32+ character secret>
JWT_EXPIRY=7d
JWT_REFRESH_EXPIRY=30d

# Blockchain
RPC_URL=https://bsc-dataseed1.binance.org
RPC_URL_FALLBACK=https://bsc-dataseed2.binance.org
CHAIN_ID=56
DEPLOYER_PRIVATE_KEY=<key>  # For backend-initiated transactions only

# Contract Addresses
CONTRACT_ASSET=0x...
CONTRACT_MARKETPLACE=0x...
CONTRACT_PAYOUT_ENGINE=0x...
CONTRACT_KYC_REGISTRY=0x...

# 0G Integration
ZG_STORAGE_ENDPOINT=https://storage.0g.ai
ZG_STORAGE_API_KEY=<key>
ZG_SEALED_INFERENCE_ENDPOINT=https://sealed.0g.ai
ZG_COMPUTE_ENDPOINT=https://compute.0g.ai
ZG_CHAIN_RPC=https://rpc.0g.ai

# Notifications
RESEND_API_KEY=<key>
RESEND_FROM_EMAIL=notifications@clue.finance

# Monitoring
SENTRY_DSN=https://...@sentry.io/...
LOG_LEVEL=info

# CORS
CORS_ORIGINS=https://clue.finance,https://app.clue.finance

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=300
```
