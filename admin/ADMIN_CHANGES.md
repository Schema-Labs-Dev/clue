# Admin Panel — Changes Required to Make Fully Functional

## Current State

Every page in the admin panel uses hardcoded mock data from `lib/adminMockData.ts`. No API calls, no real auth, no blockchain reads. All actions (approve, reject, suspend) are UI-only — they toggle local state but don't persist anything.

The main backend (`backend/`) already has most of the data models (User, Asset, Purchase, DividendClaim, SecondaryListing, AuthSession) and endpoints. The admin just needs to be wired up to them, with a few new admin-specific endpoints added.

---

## 1. Authentication

**Current:** Login form hardcodes a redirect to `/dashboard`. No session, no token, no role check.

**Changes needed:**

- **Backend:** Add `POST /api/v1/auth/admin-login` — validates email/password against an admin users table (or check `User.role === 'ADMIN'` in existing table), returns JWT
- **Backend:** Add `AdminAuthGuard` middleware that checks JWT + role === ADMIN on all admin API routes
- **Frontend:** Store JWT in cookie/localStorage after login, attach as `Authorization: Bearer` header on all fetches
- **Frontend:** Add auth context/provider that checks token validity on mount, redirects to `/login` if invalid
- **Frontend:** Protect `(dashboard)` layout — redirect to login if no valid session

**Files to modify:**
- `admin/app/(auth)/login/page.tsx` — real form submit
- `backend/src/auth/` — add admin login endpoint + guard
- `admin/app/(dashboard)/layout.tsx` — wrap in auth check

---

## 2. Dashboard / Overview Page

**Current:** 6 stat cards + charts + tables all from mock data.

**Changes needed:**

- **Backend:** Add `GET /api/v1/admin/stats` returning:
  ```
  { totalUsers, pendingKyc, activeAssets, totalValueLocked, monthlyPayouts, verifiedUsers }
  ```
  These are simple `prisma.user.count()`, `prisma.asset.count()`, `prisma.purchase.aggregate()` etc.

- **Backend:** Add `GET /api/v1/admin/charts` returning:
  - Monthly transaction volume (group purchases by month)
  - User growth (group users by createdAt month)

- **Frontend:** Replace mock imports with `fetch()` calls to above endpoints
- **Frontend:** Add loading skeletons (same pattern as console dashboard)

**Existing endpoints to reuse:**
- `GET /api/v1/assets` — for asset performance table
- `GET /api/v1/portfolio/activity` — could be extended for recent transactions

**Files to modify:**
- `admin/app/(dashboard)/dashboard/page.tsx`
- `backend/src/` — new admin module with stats endpoints

---

## 3. Users Page (List + Detail)

**Current:** `mockUsers` array with client-side search/filter.

**Changes needed:**

- **Backend:** Add `GET /api/v1/admin/users` with query params:
  - `?search=` (name, email, wallet)
  - `?status=` (ACTIVE, PENDING, SUSPENDED)
  - `?page=&limit=` (pagination)
  - Returns users with wallet info, KYC status, asset count

- **Backend:** Add `GET /api/v1/admin/users/:id` returning full user detail:
  - Profile (from User + Wallet tables)
  - Holdings (from Purchase table, grouped by tokenId)
  - Transactions (from Purchase + DividendClaim)
  - Login history (from AuthSession table)

- **Backend:** Add `POST /api/v1/admin/users/:id/suspend` — sets `User.status = SUSPENDED`
- **Backend:** Add `POST /api/v1/admin/users/:id/activate` — sets `User.status = ACTIVE`
- **Backend:** Add `POST /api/v1/admin/users/:id/reset-kyc` — calls `KycService.revokeUser()`

- **Frontend:** Replace mock data with API fetches
- **Frontend:** Wire action buttons to POST endpoints + refresh data on success

**Files to modify:**
- `admin/app/(dashboard)/users/page.tsx`
- `admin/app/(dashboard)/users/[id]/page.tsx`
- `backend/src/` — admin user endpoints

---

## 4. Assets Page (List + Detail)

**Current:** `mockAssets` with client-side filtering.

**Changes needed:**

- **Backend:** `GET /api/v1/assets` already exists and returns active assets — add query params for admin:
  - `?status=` (ACTIVE, INACTIVE) — currently only returns ACTIVE
  - `?type=` (property, business, investment)
  - `?search=` (name)
  - Include creator relation for owner info

- **Backend:** `GET /api/v1/assets/:tokenId` already exists — extend response to include:
  - Top holders (query Purchases grouped by buyerAddress, join with User for names)
  - Recent trades (query Purchases ordered by createdAt DESC)
  - Payout history (query DividendClaims grouped by tokenId)
  - Documents (already in Asset.documents JSON field)

- **Backend:** Add `POST /api/v1/admin/assets/:tokenId/approve` — sets `Asset.status = ACTIVE`
- **Backend:** Add `POST /api/v1/admin/assets/:tokenId/suspend` — sets `Asset.status = INACTIVE`

- **Frontend:** Replace mock data, wire action buttons

**Files to modify:**
- `admin/app/(dashboard)/assets/page.tsx`
- `admin/app/(dashboard)/assets/[id]/page.tsx`
- `backend/src/assets/assets.service.ts` — extend queries
- `backend/src/assets/assets.controller.ts` — add admin actions

---

## 5. KYC Reviews Page (List + Detail)

**Current:** `mockKYC` with tab filtering. Approve/Reject buttons toggle local state.

**Changes needed:**

This is the most critical admin page. Currently there's no KYC submission table in the database — KYC is handled entirely by Didit webhooks. For admin review capability:

- **Backend (DB):** Add a `KycSubmission` model to Prisma schema:
  ```prisma
  model KycSubmission {
    id            String   @id @default(cuid())
    userId        String
    walletAddress String
    sessionId     String   @unique   // Didit session ID
    status        String   @default("PENDING") // PENDING, UNDER_REVIEW, APPROVED, REJECTED
    documentType  String?
    country       String?
    riskScore     Int?
    decision      Json?    // Raw Didit decision payload
    reviewedBy    String?  // Admin who reviewed
    reviewNotes   String?
    createdAt     DateTime @default(now())
    updatedAt     DateTime @updatedAt
    user          User     @relation(fields: [userId], references: [id])
  }
  ```

- **Backend:** Modify webhook flow — when Didit webhook arrives:
  1. Create/update `KycSubmission` record with status + decision data
  2. If auto-approve mode (current): immediately write on-chain (existing behavior)
  3. If manual-review mode: set status to `PENDING`, wait for admin action
  4. Add a config flag `KYC_AUTO_APPROVE=true|false` to control this

- **Backend:** Add `GET /api/v1/admin/kyc` — list all KYC submissions with filters
- **Backend:** Add `GET /api/v1/admin/kyc/:id` — full submission detail with Didit decision data
- **Backend:** Add `POST /api/v1/admin/kyc/:id/approve` — writes on-chain via `KycService.verifyUser()`, updates submission status
- **Backend:** Add `POST /api/v1/admin/kyc/:id/reject` — updates submission status, optionally revokes on-chain

- **Frontend:** Replace mock data, wire approve/reject buttons to real endpoints
- **Frontend:** On approve success, show tx hash confirmation

**Files to modify:**
- `backend/prisma/schema.prisma` — add KycSubmission model
- `backend/src/kyc/kyc.service.ts` — add submission CRUD + review flow
- `backend/src/kyc/kyc.controller.ts` — add admin endpoints
- `admin/app/(dashboard)/kyc/page.tsx`
- `admin/app/(dashboard)/kyc/[id]/page.tsx`
- `src/app/api/kyc/webhook/route.ts` — create submission record on webhook

---

## 6. Transactions Page (List + Detail)

**Current:** `mockTransactions` with client-side search/filter.

**Changes needed:**

- **Backend:** Add `GET /api/v1/admin/transactions` with:
  - `?type=` (buy, sell, payout)
  - `?search=` (user, asset, txHash)
  - `?page=&limit=`
  - Joins Purchase + DividendClaim tables, ordered by date DESC

- **Backend:** Add `GET /api/v1/admin/transactions/:id` — full detail with:
  - On-chain data: read tx receipt from BNB testnet RPC (block number, gas used, confirmations)
  - Related transactions (same user or same asset)

- **Frontend:** Replace mock data
- **Frontend:** Wire "Export CSV" button to generate actual CSV from fetched data (client-side generation from the table data)

**Files to modify:**
- `admin/app/(dashboard)/transactions/page.tsx`
- `admin/app/(dashboard)/transactions/[id]/page.tsx`
- `backend/src/portfolio/` — add admin transaction queries

---

## 7. Payouts Page (List + Detail)

**Current:** `mockPayouts` with static data.

**Changes needed:**

- **Backend (DB):** Add a `PayoutBatch` model:
  ```prisma
  model PayoutBatch {
    id            String   @id @default(cuid())
    tokenId       String
    period        String            // "March 2026 Rent"
    totalAmount   Float
    recipients    Int
    status        String   @default("PENDING") // PENDING, DISTRIBUTED, FAILED
    method        String   @default("ON_CHAIN")
    incomeSource  String?           // "Rental Income"
    txHash        String?
    triggeredBy   String?           // Admin who triggered
    createdAt     DateTime @default(now())
    asset         Asset    @relation(fields: [tokenId], references: [tokenId])
  }
  ```

- **Backend:** Add `GET /api/v1/admin/payouts` — list all payout batches
- **Backend:** Add `GET /api/v1/admin/payouts/:id` — detail with recipient breakdown (from DividendClaim records linked to this batch)
- **Backend:** Add `POST /api/v1/admin/payouts/trigger` — triggers `ClueRWA.uploadDividend()` on-chain for a given asset, then the individual holders claim via `claimDividend()`

- **Frontend:** Replace mock data, wire "Trigger Payout" button

**Files to modify:**
- `backend/prisma/schema.prisma` — add PayoutBatch model
- `backend/src/portfolio/` — add payout management
- `admin/app/(dashboard)/payouts/page.tsx`
- `admin/app/(dashboard)/payouts/[id]/page.tsx`

---

## 8. Marketplace Page (List + Detail)

**Current:** `mockListings` and `mockRecentTrades`.

**Changes needed:**

- **Backend:** `GET /api/v1/listings` already exists — extend for admin:
  - Include seller user info (name, KYC status)
  - Include all statuses (not just ACTIVE)

- **Backend:** Add `GET /api/v1/admin/listings/:id` — full listing detail with:
  - Seller profile
  - Compliance info (KYC status, account age)

- **Backend:** Add `POST /api/v1/admin/listings/:id/remove` — calls `ClueMarketplace.cancelListing()` on-chain (admin can cancel any listing)

- **Frontend:** Replace mock data, wire remove button

**Files to modify:**
- `admin/app/(dashboard)/marketplace/page.tsx`
- `admin/app/(dashboard)/marketplace/[id]/page.tsx`
- `backend/src/listings/` — extend for admin queries

---

## 9. Settings Page

**Current:** Static form with hardcoded values.

**Changes needed:**

- **Backend (DB):** Add `PlatformSettings` model (key-value or single row) for:
  - Platform name, description, commission rate
  - Notification preferences

- **Backend:** Add `GET /api/v1/admin/settings` and `PATCH /api/v1/admin/settings`
- **Backend:** Admin user management: `GET /POST /PATCH /DELETE /api/v1/admin/admins`

- **Frontend:** Wire form submission to PATCH endpoint
- **Frontend:** Wire admin user management (add/edit/remove admins)

**Files to modify:**
- `admin/app/(dashboard)/settings/page.tsx`
- `backend/prisma/schema.prisma`
- `backend/src/` — new settings module

---

## 10. New Backend Module: Admin

All admin-specific endpoints should live in a single `AdminModule`:

```
backend/src/admin/
  admin.module.ts
  admin.controller.ts    — routes: /api/v1/admin/*
  admin.service.ts       — business logic for stats, user mgmt, KYC review, etc.
  admin-auth.guard.ts    — checks JWT + role === ADMIN
```

This keeps admin logic separate from the user-facing API.

---

## Priority Order (for hackathon)

| Priority | Page | Why |
|----------|------|-----|
| 1 | **Auth** | Can't demo without real login |
| 2 | **Dashboard stats** | First thing judges see |
| 3 | **Assets list + approve/suspend** | Core RWA management |
| 4 | **KYC list + approve/reject** | Shows compliance enforcement |
| 5 | **Users list + detail** | Shows user management |
| 6 | **Transactions list** | Shows real blockchain data |
| 7 | **Payouts** | Shows dividend distribution |
| 8 | **Marketplace** | Already partially works via existing listings API |
| 9 | **Settings** | Nice to have, not critical |

---

## Shared Infrastructure Needed

1. **Admin auth context** — JWT storage + fetch wrapper that attaches auth header
2. **API client helper** — `adminFetch(path, options)` that prepends base URL + auth
3. **Loading skeletons** — reusable skeleton components (same pattern as console)
4. **Toast notifications** — success/error feedback after admin actions
5. **Confirmation modals** — "Are you sure?" before destructive actions (already exist in mock form)
