# Phase 4 — Growth (Post-Launch)

## Objective

After a successful V1 launch, Phase 4 focuses on features that expand the platform's reach, deepen engagement, and build toward long-term sustainability. These features are not required for launch but are critical for growth. Each is scoped as an independent initiative that can be prioritized based on user feedback and business needs.

---

## Task 4.1: Fiat On-Ramp Integration

**Description:** Integrate MoonPay (primary) and Transak (fallback) to allow users to purchase crypto (BNB, USDT) with credit/debit cards, bank transfers, and mobile money. This removes the biggest onboarding friction for non-crypto-native users.

**Deliverables:**
- MoonPay widget integration (embedded in buy flow)
- Transak as fallback provider
- "Pay with Card" option alongside "Pay with Crypto" on every buy form
- Currency detection based on user's location (show NGN, KES, GHS, ZAR prices)
- Transaction tracking: fiat purchase → crypto received → share purchase

**Acceptance Criteria:**
- [ ] User can buy USDT with credit/debit card within the Clue UI
- [ ] Supported currencies: USD, EUR, GBP, NGN, KES, GHS, ZAR
- [ ] Widget loads in < 3 seconds
- [ ] Purchase flow is seamless: select amount → pay → crypto arrives → shares purchased
- [ ] Error handling for failed/cancelled payments
- [ ] Transaction history shows fiat purchases alongside crypto transactions
- [ ] Compliance: MoonPay handles its own KYC (separate from Clue)

**Priority:** P0 (highest growth priority)
**Effort:** L (1–2 weeks)
**Dependencies:** V1 launch complete
**Impact:** Unlocks non-crypto-native users — potentially 10x the addressable market.

---

## Task 4.2: Advanced Analytics Dashboard

**Description:** Build a comprehensive analytics dashboard for asset owners and shareholders. Goes beyond the basic portfolio view in V1 to include detailed charts, projections, and comparisons.

**Deliverables:**
- Asset performance dashboard: price chart with customizable timeframes (1D, 1W, 1M, 3M, 1Y, ALL)
- Portfolio analytics: allocation breakdown (by type, by geography), diversification score
- Yield analytics: historical yield chart, projected annual income, yield comparison across assets
- P&L analysis: realized vs unrealized gains, cost basis tracking, tax-relevant summaries
- Market overview: total platform TVL, top performing assets, most traded assets

**Acceptance Criteria:**
- [ ] Charts render with smooth animations and responsive design
- [ ] Timeframe selector updates chart data correctly
- [ ] Portfolio allocation shown as interactive donut chart
- [ ] Yield projection uses trailing 6-month average (configurable)
- [ ] P&L shows per-asset and aggregate views
- [ ] Data exports to CSV for tax reporting
- [ ] Dashboard loads within 2 seconds
- [ ] All charts have loading skeletons

**Priority:** P1
**Effort:** XL (2+ weeks)
**Dependencies:** V1 launch, sufficient trade/payout history data

---

## Task 4.3: Governance System ($CLUE Token)

**Description:** Launch the $CLUE governance token and build the governance framework. Token holders can vote on protocol decisions: fee changes, new asset types, treasury allocation, and platform upgrades.

**Deliverables:**
- $CLUE ERC-20 token contract with governance features
- Governor contract (OpenZeppelin Governor with timelock)
- Proposal creation and voting UI
- Token distribution plan: team, investors, community, treasury
- Staking mechanism: stake $CLUE for voting power and fee discounts
- Delegation: delegate voting power to another address

**Acceptance Criteria:**
- [ ] $CLUE token deployed and verified on BSC
- [ ] Token holders can create proposals (minimum threshold required)
- [ ] Voting period: 7 days with 4% quorum
- [ ] Timelock: 48-hour delay between vote passing and execution
- [ ] Staking dashboard shows: staked amount, voting power, rewards earned
- [ ] Delegation works: delegate to any address, revoke at any time
- [ ] Governance UI shows: active proposals, past proposals, voting history
- [ ] Token distribution executed according to tokenomics plan

**Priority:** P1
**Effort:** XL (2+ weeks)
**Dependencies:** V1 stable, legal review of token classification

---

## Task 4.4: Mobile App (React Native)

**Description:** Build native mobile apps for iOS and Android using React Native. The app provides the same functionality as the web app with native UX patterns and push notifications.

**Deliverables:**
- React Native project with shared business logic from web app
- Screens: Marketplace, Asset Detail, Console Dashboard, Portfolio, Create Asset, Settings
- Native wallet connection (WalletConnect deep linking, MetaMask mobile SDK)
- Push notifications (Firebase Cloud Messaging)
- Biometric authentication (Face ID, fingerprint) for session management
- App Store and Google Play submissions

**Acceptance Criteria:**
- [ ] All V1 features functional on mobile app
- [ ] Wallet connection works via deep link to MetaMask/Trust Wallet mobile apps
- [ ] Push notifications for: payout received, order filled, KYC status change
- [ ] Biometric auth: Face ID/fingerprint to unlock app (no re-signing each time)
- [ ] Offline support: cached portfolio view when no connection
- [ ] App store compliance: no references to "investing" that require financial license disclaimers (or include disclaimers)
- [ ] Performance: cold start < 3 seconds, navigation transitions < 300ms
- [ ] iOS and Android parity (same features on both platforms)

**Priority:** P2
**Effort:** XL (2+ weeks per platform, or 3–4 weeks total with React Native)
**Dependencies:** V1 stable, API finalized

---

## Task 4.5: Multi-Chain Expansion

**Description:** Deploy Clue smart contracts to additional EVM chains to reach users on their preferred networks. Initial targets: Ethereum mainnet (for institutional credibility), Polygon (for even lower fees), and Base (for US market expansion).

**Deliverables:**
- Chain-agnostic backend: support multiple chain IDs in asset/transaction records
- Smart contract deployment scripts for each target chain
- Bridge integration: allow shares to be bridged between chains (using LayerZero or Axelar)
- Chain selector in UI: user chooses which chain to transact on
- Unified portfolio: holdings across all chains shown in a single view

**Acceptance Criteria:**
- [ ] Contracts deployed on BNB Chain, Ethereum, and Polygon
- [ ] User can create assets on any supported chain
- [ ] Marketplace shows assets from all chains with chain indicator
- [ ] Cross-chain bridge: transfer shares from BSC to Polygon and vice versa
- [ ] Unified portfolio sums holdings across all chains
- [ ] Gas estimates shown per chain
- [ ] Chain-specific subgraphs deployed and indexed
- [ ] Backend handles multiple RPC providers per chain with failover

**Priority:** P2
**Effort:** XL (2+ weeks)
**Dependencies:** V1 stable, bridge protocol evaluation, audit of multi-chain contracts

---

## Task 4.6: API for Third-Party Integrations

**Description:** Build a public API that allows third-party developers to integrate with Clue. Enable portfolio trackers, aggregators, and custom dashboards to access Clue data.

**Deliverables:**
- Public API with API key authentication
- Developer portal: API key management, documentation, usage analytics
- Endpoints: assets, holdings, trades, payouts, marketplace data
- Rate limiting per API key tier (free: 100 req/min, pro: 1000 req/min)
- Webhook subscriptions: third parties subscribe to events (new asset, trade, payout)
- OpenAPI spec published for code generation

**Acceptance Criteria:**
- [ ] Developer can register, get an API key, and make authenticated requests
- [ ] All read endpoints available without KYC (public data)
- [ ] Write endpoints (create asset, place order) require KYC-verified API key
- [ ] Rate limiting enforced per tier
- [ ] Webhook delivery: HTTP POST to registered URL with retry (3 attempts, exponential backoff)
- [ ] API documentation auto-generated from OpenAPI spec
- [ ] SDK published for JavaScript/TypeScript (npm package)
- [ ] Sandbox environment for testing without real transactions

**Priority:** P2
**Effort:** XL (2+ weeks)
**Dependencies:** V1 stable, API design finalized

---

## Task 4.7: Institutional Features

**Description:** Build features that cater to institutional investors, fund managers, and corporate entities. These users have higher compliance requirements, larger transaction volumes, and different UX needs.

**Deliverables:**
- Multi-sig wallet support for asset management
- Institutional KYC tier (enhanced due diligence)
- Bulk operations: batch create assets, batch distribute payouts
- Reporting: compliance reports, tax summaries, audit-ready transaction logs
- Role-based team management: admin, manager, analyst, viewer
- API access with institutional-tier rate limits
- Custom branding: white-label option for fund managers

**Acceptance Criteria:**
- [ ] Multi-sig (Gnosis Safe) can be used as asset creator
- [ ] Institutional KYC collects: company registration, UBO declaration, AML certificate
- [ ] Bulk payout: distribute to 500+ shareholders in a single batch
- [ ] Compliance reports exportable as PDF with digital signatures
- [ ] Team roles enforced: analysts can view but not transact
- [ ] API rate limits: 10,000 req/min for institutional tier
- [ ] White-label: custom logo and colors (configurable per team)

**Priority:** P2
**Effort:** XL (2+ weeks)
**Dependencies:** V1 stable, governance system (for protocol changes), legal review

---

## Task 4.8: Automated Recurring Payouts

**Description:** Upgrade the payout engine to support scheduled, recurring payouts. Asset creators configure the frequency and source of funds, and the system handles distribution automatically without manual intervention.

**Deliverables:**
- Payout schedule configuration: frequency (weekly, monthly, quarterly), amount (fixed or variable)
- Funding source: dedicated stablecoin wallet per asset
- Cron-based execution: Bull scheduler checks for due payouts and triggers distribution
- Notification: creators alerted when funds are low (insufficient for next payout)
- Admin dashboard: view all scheduled payouts, override or pause

**Acceptance Criteria:**
- [ ] Creator can set up recurring payout (e.g., "every 1st of the month, distribute balance")
- [ ] Scheduler triggers distribution within 1 hour of scheduled time
- [ ] If insufficient funds, payout is skipped and creator notified
- [ ] Creator can pause, resume, or cancel recurring payouts
- [ ] Historical schedule adherence tracked (% of on-time payouts)
- [ ] Dashboard shows next payout date and estimated amount

**Priority:** P1
**Effort:** L (1–2 weeks)
**Dependencies:** V1 payout engine stable

---

## Task 4.9: Asset Verification & Rating System

**Description:** Build a verification and rating system for assets on the platform. Verified assets have undergone document review and are rated on risk/quality metrics. This builds trust and helps investors make informed decisions.

**Deliverables:**
- Verification tiers: Unverified → Basic (documents uploaded) → Verified (documents reviewed) → Premium (independently appraised)
- Rating criteria: documentation quality, yield history, creator track record, market location
- Verification badge displayed on marketplace and asset detail pages
- Independent verifier program: invite real estate appraisers and accountants
- Community reviews (V2 of this feature)

**Acceptance Criteria:**
- [ ] Verification tier visible on every asset card and detail page
- [ ] Basic verification: documents uploaded and format-checked (automated)
- [ ] Full verification: documents reviewed by human verifier (manual queue)
- [ ] Premium: independent appraisal attached and linked
- [ ] Rating displayed as score (e.g., A/B/C) based on criteria
- [ ] Marketplace sortable by verification level and rating
- [ ] Verifier dashboard for managing the review queue

**Priority:** P1
**Effort:** L (1–2 weeks)
**Dependencies:** V1 stable, verifier partner relationships

---

## Task 4.10: Referral & Growth Program

**Description:** Build a referral program that incentivizes existing users to bring new users to the platform. Rewards in $CLUE tokens or fee credits.

**Deliverables:**
- Unique referral links per user
- Referral tracking: who referred whom, when, what actions they took
- Reward tiers: refer → sign up (small reward), refer → first trade (larger reward)
- Referral dashboard: show referral count, earned rewards, pending rewards
- Anti-gaming measures: minimum trade size, KYC required for payout

**Acceptance Criteria:**
- [ ] User can generate a unique referral link from their dashboard
- [ ] Referred user tracked via link parameter (persisted in cookie/localStorage)
- [ ] Reward distributed when referee completes first trade (> $10)
- [ ] Referrer notified when reward is earned
- [ ] Dashboard shows: total referrals, pending, earned, claimed
- [ ] Anti-gaming: same IP/device cannot claim multiple referrals
- [ ] Rewards capped at $CLUE 1,000 per referrer per month

**Priority:** P1
**Effort:** M (3–5 days)
**Dependencies:** V1 launch, $CLUE token (or alternative reward mechanism)

---

## Phase 4 Prioritized Roadmap

### Tier 1 — Immediate Post-Launch (Month 1–2)

| Task | Rationale |
|------|-----------|
| 4.1 Fiat on-ramp | Biggest growth lever. Most potential users don't have crypto yet. |
| 4.8 Recurring payouts | Completes the core value prop. Manual payouts are a significant UX gap. |
| 4.10 Referral program | Early growth requires word-of-mouth. Incentivize it. |

### Tier 2 — Building Depth (Month 3–4)

| Task | Rationale |
|------|-----------|
| 4.2 Advanced analytics | Users need better tools to evaluate assets and track performance. |
| 4.9 Verification system | Trust is critical. Verified assets will attract more capital. |
| 4.3 Governance ($CLUE) | Decentralization and community ownership. Requires careful legal planning. |

### Tier 3 — Expanding Reach (Month 5–8)

| Task | Rationale |
|------|-----------|
| 4.4 Mobile app | Mobile-first markets (Africa) need a native app for mainstream adoption. |
| 4.5 Multi-chain | Reach users on Ethereum, Polygon, Base. Expands TAM significantly. |
| 4.6 Third-party API | Enable ecosystem development. Aggregators, trackers, custom integrations. |
| 4.7 Institutional features | Unlock larger capital pools. Fund managers, cooperatives, corporate investors. |

---

## Success Metrics (Phase 4)

| Metric | 6-Month Target | 12-Month Target |
|--------|---------------|----------------|
| **Total Value Locked (TVL)** | $10M | $50M |
| **Monthly Active Users** | 5,000 | 25,000 |
| **Assets on platform** | 200 | 1,000 |
| **Monthly payout volume** | $500K | $5M |
| **Monthly trade volume** | $2M | $20M |
| **Fiat on-ramp volume** | $1M/month | $10M/month |
| **Mobile app installs** | — | 10,000 |
| **API integrations** | — | 20 |
| **Chains supported** | 1 (BSC) | 3 (BSC, Polygon, Base) |
| **Geographic markets** | 5 countries | 15 countries |
