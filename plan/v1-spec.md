# Clue — V1 Specification (MVP)

## Scope Definition

V1 is the minimum viable product that demonstrates Clue's core value proposition: tokenize a real-world asset, define ownership splits, receive automated payouts, and trade shares on a marketplace. It must be functional enough for real users, secure enough for real money, and polished enough to win confidence.

### What's IN V1

| Feature | Description |
|---------|-------------|
| **Asset creation** | Multi-step wizard to register an asset, upload documents, define stakeholders, and mint ERC-1155 tokens |
| **Ownership splits** | Assign percentage ownership to wallet addresses, mint proportional shares |
| **Marketplace** | List shares for sale, browse available shares, buy shares with stablecoin |
| **Order book** | Bids and asks displayed per asset with price and quantity |
| **Automated payouts** | Creator initiates payout, engine distributes to all shareholders proportionally |
| **Dashboard / Console** | Portfolio overview, holdings, transaction history, payout history |
| **KYC verification** | Document upload to 0G Storage, verification via 0G Sealed Inference |
| **Wallet authentication** | MetaMask and WalletConnect-based login with JWT session |
| **Landing page** | Marketing site with product explanation, features, FAQ, CTAs |
| **Asset detail page** | Full asset view with price chart, order book, ownership breakdown, activity feed, payout history |
| **Settings page** | Profile management, notification preferences, KYC status |
| **Real-time price charts** | Historical price data with 90-day chart |
| **Activity feed** | Recent buy/sell/payout activity per asset |
| **Mobile responsive** | All pages fully functional on mobile viewports |

### What's OUT of V1

| Feature | Reason for Deferral | Target Phase |
|---------|-------------------|--------------|
| **Governance ($CLUE token voting)** | Requires token launch and governance contracts | V2 |
| **Mobile app (React Native)** | Web is sufficient for launch; mobile adds development time | V2 |
| **Multi-chain (Ethereum, Polygon, etc.)** | BNB Chain is sufficient; multi-chain adds bridge complexity | V3 |
| **Advanced analytics dashboard** | Basic portfolio view is sufficient; advanced charts can wait | V2 |
| **API for third parties** | No external integrators at launch | V3 |
| **Fiat on-ramp (MoonPay/Transak)** | Users must already have crypto for V1 | V2 |
| **Governance proposals and voting** | Needs $CLUE token and governance framework | V2 |
| **Team chat / messaging** | Dashboard is sufficient; in-app messaging is a nice-to-have | V3 |
| **Automated recurring payouts** | V1 requires manual payout initiation by creator; automation comes later | V2 |
| **Multi-currency payouts** | V1 pays out in USDT only; multi-currency adds oracle complexity | V2 |
| **Social features (comments, reviews)** | Not essential for core functionality | V3 |

---

## User Flows

### Flow 1: Onboarding (New User)

```
1. User visits clue.finance
2. Clicks "Launch App" or "Marketplace"
3. Prompted to connect wallet (MetaMask popup or WalletConnect QR)
4. User approves connection
5. Backend generates nonce → user signs → JWT issued
6. User lands on Console (dashboard)
7. Dashboard shows empty state with CTA: "Create your first asset" or "Browse marketplace"
8. Prompt to complete KYC for full access
```

**Edge cases:**
- User doesn't have MetaMask → show "Install MetaMask" link + WalletConnect option.
- User on wrong network → prompt to switch to BNB Chain.
- User rejects wallet connection → show disconnected state with limited browse-only access.

### Flow 2: KYC Verification

```
1. User navigates to Settings → KYC section
2. Current status shown: "Not Verified"
3. User clicks "Start Verification"
4. Step 1: Select document type (Passport, National ID, Driver's License)
5. Step 2: Upload front of document (camera or file picker)
6. Step 3: Upload back of document (if applicable)
7. Step 4: Upload proof of address (utility bill, bank statement)
8. Step 5: Take a selfie (camera capture)
9. Documents encrypted and uploaded to 0G Storage (progress shown)
10. Verification request sent to 0G Sealed Inference
11. Status changes to "Pending" — estimated time: 2-5 minutes
12. User can navigate away; notification when complete
13. On approval: status changes to "Verified", KYC Registry updated on-chain
14. On rejection: reason displayed, option to re-submit
```

**Acceptance criteria:**
- Documents upload with progress indicator.
- File size limit: 10 MB per document.
- Accepted formats: JPG, PNG, PDF.
- Selfie must be taken live (not uploaded from gallery) for liveness check.
- Status polling every 30 seconds until terminal state.

### Flow 3: Creating an Asset

```
1. User clicks "Create Asset" from Console or landing page
2. Redirected to /console/create (multi-step wizard)

   Step 1: Asset Details
   - Asset name (text input)
   - Asset type (property / business / investment)
   - Location (text input with autocomplete)
   - Description (textarea)
   - Total valuation in USD (number input)
   - Cover image (file upload with preview)

   Step 2: Ownership Structure
   - Total number of shares (default: 10,000)
   - Add stakeholders:
     - Wallet address (text input with ENS resolution if available)
     - Ownership percentage (number input)
     - Percentage bar updates in real-time
   - Validation: percentages must sum to 100%

   Step 3: Documentation
   - Upload supporting documents (title deed, registration, agreement)
   - Each document uploaded to 0G Storage
   - Status indicators: uploading → pending → verified
   - Document types: PDF, JPG, PNG (max 20 MB each)

   Step 4: Review & Mint
   - Summary of all entered information
   - Estimated gas cost displayed
   - "Mint Asset" button
   - Wallet popup for transaction approval
   - Transaction pending state with spinner + tx hash
   - On confirmation: success screen with asset ID and link

3. Asset appears in Console and Marketplace (if shares are available)
```

**Acceptance criteria:**
- Each step is validated before proceeding to the next.
- User can navigate back to previous steps without losing data.
- Progress indicator shows current step (1/4, 2/4, etc.).
- Cover image is previewed before submission.
- Stakeholder percentages are validated client-side (sum = 100%, each > 0%).
- Document upload shows individual progress bars.
- Minting transaction requires gas in BNB.

### Flow 4: Buying Shares on the Marketplace

```
1. User browses /marketplace
2. Filters by asset type, yield range, price range
3. Clicks on an asset card
4. Asset detail page shows: price chart, order book, ownership breakdown, activity feed
5. User clicks "Buy" tab
6. Enters number of shares to purchase
7. System shows: total cost, per-share price, platform fee (1%), estimated gas
8. User clicks "Confirm Purchase"
9. If insufficient stablecoin balance → prompt to acquire USDT
10. Wallet popup: approve USDT spending (if first time)
11. Wallet popup: confirm purchase transaction
12. Transaction pending → confirmation
13. Shares appear in user's portfolio
14. Activity feed updates for all viewers of this asset
```

**Acceptance criteria:**
- Order book displays bids and asks with price and quantity.
- Buy form validates: shares available, sufficient balance, KYC verified.
- Two-step wallet interaction: approve + execute (ERC-20 approval pattern).
- Transaction hash shown during pending state with BscScan link.
- Portfolio updates immediately on confirmation.

### Flow 5: Listing Shares for Sale

```
1. User navigates to Console → Portfolio
2. Selects an asset they hold
3. Clicks "Sell" or "List for Sale"
4. Enters: number of shares to sell, asking price per share
5. System shows: your avg buy price, estimated P&L, platform fee
6. User clicks "Create Listing"
7. Wallet popup: approve ERC-1155 transfer (if first time for this asset)
8. Wallet popup: confirm listing creation
9. Listing appears on the marketplace
10. User can cancel listing at any time from portfolio
```

### Flow 6: Receiving a Payout

```
1. Asset creator navigates to asset management in Console
2. Clicks "Distribute Payout"
3. Enters: total payout amount, period label (e.g., "March 2026 Rent")
4. System calculates per-shareholder amounts based on current ownership
5. Preview table shown: each shareholder, their shares, their payout amount
6. Creator clicks "Confirm Distribution"
7. Wallet popup: approve stablecoin transfer
8. Wallet popup: confirm distribution transaction
9. PayoutEngine contract distributes funds to all shareholders
10. Each shareholder receives notification (in-app + email if configured)
11. Payout appears in each shareholder's transaction history
```

**Acceptance criteria:**
- Only the asset creator can initiate payouts.
- Preview shows exact amounts before confirmation.
- Stablecoin must be approved for the PayoutEngine contract.
- Distribution is atomic — all shareholders receive funds in one transaction (or batch).
- Transaction hash provided for verification.

---

## UI/UX Specifications

### Page List

| Page | Route | Key Components |
|------|-------|---------------|
| **Landing** | `/` | Hero with background rotation, "Beyond Tokenized RE" section, How It Works with mock dashboard, Features grid (Fractional/Payouts/Workspace/Marketplace), $CLUE token section, Asset Onboarding CTA, Marketplace CTA, 0G KYC section, FAQ accordion, Footer |
| **Marketplace** | `/marketplace` | Search/filter bar, asset card grid (image, name, type, price, yield, change%), pagination, sort options |
| **Asset Detail** | `/marketplace/[id]` | Asset header (name, type, status, verified badge), price chart (90-day), stats row (value, shareholders, yield, volume), order book (bids/asks), ownership pie chart, activity feed, payout history table, buy/sell panel |
| **Console Dashboard** | `/console` | Portfolio summary (total value, gains, P&L), holdings list with sparklines, recent transactions, recent payouts, quick actions (Create, Browse, Settings) |
| **Create Asset** | `/console/create` | Step indicator, form fields per step, stakeholder editor with percentage bars, document uploader with status indicators, review/mint screen |
| **Portfolio** | `/console/portfolio` | Holdings table (asset, shares, value, P&L, yield), transaction history table, payout history table, filters by type/date |
| **Settings** | `/console/settings` | Profile (display name, email, avatar), KYC status and documents, notification preferences, connected wallet info |

### Design System

| Element | Specification |
|---------|--------------|
| **Font** | DM Sans (primary), system fallbacks |
| **Primary colors** | `#223454` (navy), `#5E6651` (olive), `#FFFFFF` (white) |
| **Accent colors** | Blue-400 (property), Emerald-400 (business), Amber-400 (investment) |
| **Asset type badges** | Blue bg + text for property, Emerald for business, Amber for investment |
| **Border radius** | 14px (buttons), 20-24px (cards), 36px (large sections) |
| **Spacing scale** | Tailwind default (4px base) |
| **Dark mode** | Console and marketplace use dark theme (black/dark-gray backgrounds). Landing page mixes dark hero with light sections. |

---

## Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| **First Contentful Paint** | < 1.2s | Lighthouse on 4G throttled |
| **Largest Contentful Paint** | < 2.0s | Lighthouse on 4G throttled |
| **Time to Interactive** | < 2.5s | Lighthouse on 4G throttled |
| **API response time (p95)** | < 500ms | Measured at the backend, excluding blockchain calls |
| **API response time (p99)** | < 1000ms | Measured at the backend, excluding blockchain calls |
| **Transaction confirmation** | < 10s | BNB Chain block time (~3s) + 1-2 block confirmations |
| **WebSocket latency** | < 200ms | From event occurrence to client receipt |
| **Marketplace page load** | < 1.5s | Including asset list with images |
| **Asset detail page load** | < 2.0s | Including price chart data and order book |
| **Image optimization** | WebP format, lazy loading | Next.js Image component with blur placeholders |

---

## Security Requirements

| Requirement | Implementation |
|------------|---------------|
| **Input validation** | All API inputs validated with class-validator DTOs. All smart contract inputs validated with require/custom errors. Frontend form validation with Zod or similar. |
| **Rate limiting** | Per-IP and per-user rate limits on all endpoints. Stricter limits on auth and write endpoints. |
| **CORS** | Restricted to `clue.finance` and `app.clue.finance` domains. No wildcard origins. |
| **CSP headers** | Content Security Policy restricting script sources, style sources, and frame ancestors. |
| **HTTPS only** | All traffic over TLS. HSTS header with 1-year max-age. |
| **No secrets in frontend** | Only `NEXT_PUBLIC_` prefixed env vars exposed to the browser. |
| **SQL injection** | Prevented by Prisma's parameterized queries. No raw SQL without explicit parameterization. |
| **XSS prevention** | React's automatic escaping. No `dangerouslySetInnerHTML` without sanitization. CSP blocks inline scripts. |
| **JWT security** | Short-lived tokens (7 days). Refresh token rotation. Token stored in httpOnly cookie (not localStorage). |
| **Wallet signature verification** | Every auth attempt verifies wallet signature server-side using ecrecover. Nonces are single-use. |
| **Smart contract security** | OpenZeppelin base contracts. ReentrancyGuard on all fund-moving functions. Role-based access control. Admin behind multi-sig. |

---

## Launch Checklist

### Pre-Launch (1 week before)

- [ ] All smart contracts deployed to BSC Testnet and fully tested
- [ ] Smart contract audit completed (at minimum, internal audit + automated tools)
- [ ] All P0 features functional on testnet
- [ ] KYC flow tested end-to-end with 0G integration
- [ ] Payout distribution tested with 10+ shareholders
- [ ] Marketplace tested with concurrent buy/sell orders
- [ ] Load testing completed (target: 100 concurrent users)
- [ ] All environment variables configured for production
- [ ] DNS configured for clue.finance
- [ ] SSL certificates provisioned
- [ ] Sentry configured and alerts set up
- [ ] Database backups configured (daily automated)
- [ ] Redis persistence configured

### Launch Day

- [ ] Smart contracts deployed to BSC Mainnet
- [ ] Contracts verified on BscScan
- [ ] Backend deployed to production
- [ ] Frontend deployed to Vercel (production)
- [ ] Subgraph deployed and synced
- [ ] Smoke test all critical flows on mainnet
- [ ] Monitor error rates for first 2 hours
- [ ] Monitor gas prices and transaction success rates
- [ ] Team available for rapid incident response

### Post-Launch (first week)

- [ ] Daily error review in Sentry
- [ ] User feedback collection (Discord, Twitter, in-app)
- [ ] Performance monitoring review
- [ ] Gas cost analysis (are payouts too expensive?)
- [ ] KYC verification success rate analysis
- [ ] Marketplace liquidity monitoring
- [ ] First payout distribution on mainnet
- [ ] Bug fix deployment if needed

---

## Success Metrics (V1)

| Metric | 30-Day Target | 90-Day Target |
|--------|--------------|--------------|
| **Assets created** | 10 | 50 |
| **Total value tokenized** | $500K | $5M |
| **Unique wallet connections** | 500 | 5,000 |
| **KYC completions** | 200 | 2,000 |
| **Marketplace trades** | 100 | 1,000 |
| **Payouts distributed** | 20 | 200 |
| **Average session duration** | > 3 minutes | > 5 minutes |
| **Transaction success rate** | > 98% | > 99% |
| **API uptime** | > 99.5% | > 99.9% |
