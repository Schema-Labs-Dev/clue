# Phase 2 — Core Features (Weeks 4–6)

## Objective

Build the features that deliver Clue's core value proposition: ownership splits, automated payouts, the marketplace, a full dashboard, and KYC integration with 0G. By the end of Phase 2, the platform is functionally complete — all primary user flows work end-to-end.

---

## Task 2.1: Ownership Split System — Smart Contract

**Description:** Extend the smart contract layer to support structured ownership management. While Phase 1 minted shares to stakeholders during asset creation, Phase 2 adds the ability to transfer shares between existing holders and query ownership breakdowns.

**Deliverables:**
- Transfer functions with compliance checks in ClueAsset
- Ownership query utilities (get all holders for a token ID, get holder balance)
- Events for ownership changes (indexed for The Graph)
- Integration tests for multi-party ownership scenarios

**Acceptance Criteria:**
- [ ] Shareholder can transfer any number of their shares to another KYC-verified address
- [ ] Transfer emits SharesTransferred event with all relevant data
- [ ] Cannot transfer more shares than owned
- [ ] Cannot transfer to non-KYC-verified address
- [ ] Batch transfer of shares across multiple assets in one transaction
- [ ] Gas cost for single transfer < 80,000 gas

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Phase 1 complete

---

## Task 2.2: Ownership Split System — Backend

**Description:** Build the OwnershipModule in the backend to track ownership records, serve the cap table, and synchronize with on-chain data.

**Deliverables:**
- OwnershipModule: controller, service, DTOs
- Ownership endpoints: GET /assets/:id/ownership, POST /assets/:id/ownership/assign, POST /assets/:id/ownership/transfer
- Portfolio endpoints: GET /portfolio, GET /portfolio/history
- On-chain event listener to sync ownership changes to database
- Percentage calculation and caching

**Acceptance Criteria:**
- [ ] GET /assets/:id/ownership returns list of holders with shares, percentage, and wallet address
- [ ] POST /ownership/transfer initiates on-chain transfer and updates database on confirmation
- [ ] GET /portfolio returns all holdings for the authenticated user with current values
- [ ] On-chain events (TransferSingle, TransferBatch) are captured and DB is updated
- [ ] Ownership percentages recalculated on every transfer
- [ ] Redis cache invalidated on ownership changes
- [ ] Edge case: what happens if transfer fails on-chain after DB update (rollback mechanism)

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Task 2.1

---

## Task 2.3: Payout Engine — Smart Contract

**Description:** Develop the CluePayoutEngine contract that distributes stablecoin income to shareholders proportionally.

**Deliverables:**
- `CluePayoutEngine.sol` with distribute and batchDistribute functions
- Stablecoin (USDT/BUSD) integration for distributions
- Payout record storage and querying
- ReentrancyGuard on all distribution functions
- Comprehensive tests including edge cases (dust amounts, single holder, 100+ holders)

**Acceptance Criteria:**
- [ ] distribute() sends correct amounts to each recipient
- [ ] Total distributed equals total amount (no rounding errors that lose funds)
- [ ] Dust amounts (< 1 wei) handled gracefully
- [ ] Only DISTRIBUTOR_ROLE can call distribute
- [ ] Reentrancy attack simulation fails (guard works)
- [ ] Gas cost for distribution to 50 shareholders < 1,000,000 gas
- [ ] Gas cost for distribution to 100 shareholders < 2,000,000 gas
- [ ] PayoutDistributed event emitted with all details

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Phase 1 complete

---

## Task 2.4: Payout Engine — Backend (Cron Jobs)

**Description:** Build the PayoutModule in the backend with Bull queue workers for processing payout distributions.

**Deliverables:**
- PayoutModule: controller, service, DTOs
- Payout endpoints: POST /assets/:id/payouts, GET /assets/:id/payouts, GET /payouts/:id
- Bull queue: payout-distribution worker
- Cron job for checking scheduled/recurring payouts (future-ready)
- Per-shareholder distribution calculation
- Transaction monitoring and status updates

**Acceptance Criteria:**
- [ ] POST /assets/:id/payouts creates a payout record and queues distribution
- [ ] Bull worker calculates per-shareholder amounts based on current ownership snapshot
- [ ] Worker calls CluePayoutEngine.distribute() on-chain
- [ ] On confirmation: payout_distribution records updated to 'confirmed'
- [ ] WebSocket event emitted: 'payout:distributed'
- [ ] Notification sent to each recipient (in-app)
- [ ] Failed distributions retried 3 times with exponential backoff
- [ ] Failed distributions after all retries moved to dead letter queue and admin alerted
- [ ] GET /users/me/payouts returns all payouts received by the user

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Task 2.3

---

## Task 2.5: Marketplace — Smart Contract

**Description:** Develop the ClueMarketplace contract with order book functionality for buying and selling asset shares.

**Deliverables:**
- `ClueMarketplace.sol` with createSellOrder, fillOrder, cancelOrder
- Atomic swap: shares from seller → buyer, stablecoin from buyer → seller
- Platform fee collection (1% configurable)
- Partial fill support
- Order expiration
- Unit tests for all marketplace scenarios

**Acceptance Criteria:**
- [ ] Seller can create an order listing N shares at X price
- [ ] Buyer can fill an order (full or partial)
- [ ] Atomic swap: if either leg fails, the entire transaction reverts
- [ ] Platform fee (1%) deducted from seller's proceeds
- [ ] Partial fill updates sharesRemaining correctly
- [ ] Seller can cancel unfilled/partially filled orders
- [ ] Expired orders cannot be filled
- [ ] KYC required for both buyer and seller (enforced by transfer hook)
- [ ] Gas cost for fillOrder < 200,000 gas
- [ ] Events: OrderCreated, OrderFilled, OrderCancelled

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Tasks 1.1, 1.2

---

## Task 2.6: Marketplace — Backend

**Description:** Build the MarketplaceModule in the backend to manage listings, orders, and the order book.

**Deliverables:**
- MarketplaceModule: controller, service, DTOs
- Listing endpoints: POST /marketplace/listings, GET /marketplace/listings, DELETE /marketplace/listings/:id
- Order endpoints: POST /marketplace/orders, GET /users/me/orders
- Order book endpoint: GET /assets/:id/orderbook
- On-chain event synchronization (OrderCreated, OrderFilled, OrderCancelled)
- Price feed calculation from recent trades

**Acceptance Criteria:**
- [ ] POST /marketplace/listings creates a listing and queues on-chain order creation
- [ ] GET /marketplace/listings returns filterable, paginated listings
- [ ] GET /assets/:id/orderbook returns aggregated bids and asks sorted by price
- [ ] POST /marketplace/orders initiates a buy and triggers on-chain fillOrder
- [ ] On-chain events update database: filled, partially filled, cancelled
- [ ] Price feed updated: VWAP calculated from last 24h of trades
- [ ] WebSocket events: 'order:new', 'order:filled'
- [ ] Order book cached in Redis with 10-second TTL
- [ ] Concurrent order fills handled correctly (no double-fill race conditions)

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Task 2.5

---

## Task 2.7: Marketplace — Frontend

**Description:** Build the marketplace browsing experience and the buy/sell UI.

**Deliverables:**
- Marketplace listing page (/marketplace): asset cards with image, name, type badge, price, yield, price change
- Filters: asset type, yield range, price range, sort options
- Search bar with debounced search
- Asset detail page: buy/sell tabs with order forms
- Order book component (bids in green, asks in red, spread display)
- Transaction flow: approval → execution → confirmation with loading states

**Acceptance Criteria:**
- [ ] Marketplace loads within 1.5 seconds with 12+ assets
- [ ] Filters work correctly and update URL query parameters
- [ ] Search returns relevant results with debounce
- [ ] Buy form shows: shares, total cost, fee, gas estimate
- [ ] Sell form shows: shares, ask price, your avg buy price, estimated P&L
- [ ] Order book updates in real-time via WebSocket
- [ ] Transaction flow shows clear pending/success/error states
- [ ] Mobile responsive: cards stack vertically, forms are full-width

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Task 2.6

---

## Task 2.8: Dashboard — Frontend

**Description:** Build the Console dashboard with portfolio overview, holdings, transaction history, and payout history.

**Deliverables:**
- Console dashboard (/console): portfolio summary card (total value, gains, P&L)
- Holdings list: each asset with shares, value, P&L, sparkline
- Recent transactions table: type, asset, shares, price, total, status, date
- Recent payouts table: asset, amount, your share, period, date
- Quick action buttons: Create Asset, Browse Marketplace, Settings
- Empty states for new users

**Acceptance Criteria:**
- [ ] Dashboard loads within 2 seconds
- [ ] Portfolio summary shows correct total value and gains
- [ ] Holdings list shows all assets the user owns shares in
- [ ] Sparklines render correctly from price history data
- [ ] Transaction history is sortable and filterable
- [ ] Payout history shows all received distributions
- [ ] Empty state shown when user has no holdings
- [ ] Real-time updates when new trade or payout occurs
- [ ] Mobile responsive layout

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Tasks 2.2, 2.4, 2.6

---

## Task 2.9: KYC Integration with 0G

**Description:** Integrate with 0G Storage for document upload and 0G Sealed Inference for verification. Build the full KYC flow from document capture to on-chain status update.

**Deliverables:**
- KycModule: controller, service, DTOs
- Document upload to 0G Storage (encrypted with AES-256-GCM)
- Verification request to 0G Sealed Inference
- Status polling via Bull queue (kyc-polling worker)
- On-chain KYCRegistry update upon approval
- Frontend: KYC section in Settings with document upload and status display

**Acceptance Criteria:**
- [ ] User can upload documents (accepted: JPG, PNG, PDF, max 10MB)
- [ ] Documents encrypted before upload to 0G Storage
- [ ] Upload progress shown in UI
- [ ] Verification request triggers 0G Sealed Inference
- [ ] Polling worker checks status every 30 seconds
- [ ] On approval: users.kyc_status updated, KYCRegistry updated on-chain
- [ ] On rejection: reason displayed, user can re-submit
- [ ] KYC status displayed in Settings with clear visual indicators
- [ ] KYC-gated features (create asset, trade) show appropriate prompts for unverified users
- [ ] End-to-end test on testnet with 0G integration

**Priority:** P0
**Effort:** XL (2+ weeks)
**Dependencies:** Phase 1 complete, 0G API access configured

---

## Task 2.10: Document Upload to 0G Storage

**Description:** Build the document upload service that handles encryption, upload to 0G Storage, and metadata tracking. This supports both KYC documents and asset documents.

**Deliverables:**
- DocumentService: encrypt, upload, retrieve, delete
- AES-256-GCM encryption with per-document keys
- Key management: keys stored securely (separate from document storage references)
- File validation: type, size, virus scanning (ClamAV or similar)
- Progress tracking for large files
- Retry logic for upload failures

**Acceptance Criteria:**
- [ ] Files encrypted with unique AES-256-GCM key per document
- [ ] Encrypted file uploaded to 0G Storage successfully
- [ ] Storage reference and file hash stored in PostgreSQL
- [ ] File can be retrieved and decrypted correctly
- [ ] File types restricted to JPG, PNG, PDF
- [ ] File size limited to 20MB (configurable)
- [ ] Upload retries up to 3 times on failure
- [ ] Upload progress reported for frontend display

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** 0G Storage SDK configured

---

## Task 2.11: The Graph Subgraph

**Description:** Deploy a subgraph to The Graph that indexes all on-chain events from Clue's smart contracts.

**Deliverables:**
- Subgraph schema (entities: Asset, User, Holding, Payout, Order, OrderFill)
- Event handlers for: AssetCreated, TransferSingle, TransferBatch, PayoutDistributed, OrderCreated, OrderFilled, OrderCancelled, KYCStatusUpdated
- Deployment to The Graph hosted service (testnet)
- Integration with backend: replace direct RPC queries with subgraph queries

**Acceptance Criteria:**
- [ ] Subgraph deployed and syncing on BSC Testnet
- [ ] All entities correctly populated from events
- [ ] Holding balances accurate after multiple transfers
- [ ] Order book queryable: all active orders for a given asset
- [ ] Payout history queryable per asset and per user
- [ ] Query response time < 500ms for standard queries
- [ ] Backend uses subgraph for read-heavy queries instead of RPC

**Priority:** P1
**Effort:** M (3–5 days)
**Dependencies:** Phase 1 contracts deployed to testnet

---

## Phase 2 Summary

| Task | Priority | Effort | Dependencies | Owner |
|------|----------|--------|-------------|-------|
| 2.1 Ownership splits (contract) | P0 | M | Phase 1 | Smart Contract Dev |
| 2.2 Ownership splits (backend) | P0 | M | 2.1 | Backend Dev |
| 2.3 Payout engine (contract) | P0 | L | Phase 1 | Smart Contract Dev |
| 2.4 Payout engine (backend) | P0 | L | 2.3 | Backend Dev |
| 2.5 Marketplace (contract) | P0 | L | Phase 1 | Smart Contract Dev |
| 2.6 Marketplace (backend) | P0 | L | 2.5 | Backend Dev |
| 2.7 Marketplace (frontend) | P0 | L | 2.6 | Frontend Dev |
| 2.8 Dashboard (frontend) | P0 | L | 2.2, 2.4, 2.6 | Frontend Dev |
| 2.9 KYC integration (0G) | P0 | XL | Phase 1, 0G access | Full-Stack Dev |
| 2.10 Document upload (0G Storage) | P0 | M | 0G access | Backend Dev |
| 2.11 The Graph subgraph | P1 | M | Phase 1 contracts | Full-Stack Dev |

### Parallel Work Streams

```
Week 4:
  Smart Contract Dev: 2.1 (ownership) → 2.3 (payout engine starts)
  Backend Dev:        2.2 (ownership backend) + 2.10 (document upload)
  Frontend Dev:       2.8 (dashboard starts)

Week 5:
  Smart Contract Dev: 2.3 (payout continues) → 2.5 (marketplace starts)
  Backend Dev:        2.4 (payout backend) + 2.9 (KYC integration starts)
  Frontend Dev:       2.7 (marketplace frontend starts) + 2.8 (dashboard continues)

Week 6:
  Smart Contract Dev: 2.5 (marketplace continues)
  Backend Dev:        2.6 (marketplace backend) + 2.9 (KYC continues)
  Frontend Dev:       2.7 (marketplace continues) + 2.11 (subgraph)
  All:                Integration testing — all flows end-to-end on testnet
```

### Phase 2 Exit Criteria

- [ ] User can create an asset, assign stakeholders, and ownership is recorded on-chain and in DB
- [ ] Payout engine distributes stablecoin to all shareholders proportionally
- [ ] Marketplace: user can list shares, another user can buy them
- [ ] Dashboard shows portfolio, holdings, transactions, and payouts
- [ ] KYC flow works end-to-end with 0G (document upload → verification → on-chain status)
- [ ] The Graph subgraph indexes all events and serves queries
- [ ] All critical paths have automated tests
