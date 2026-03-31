# Didit KYC Integration Guide

> Full integration spec for Didit identity verification with on-chain KYC enforcement via KYCRegistry smart contract.

---

## Architecture

```
User connects wallet (Privy)
         │
         ▼
Backend creates Didit session
  POST https://verification.didit.me/v3/session/
  Headers: x-api-key: <API_KEY>
  Body: {
    workflow_id: "<from Didit console>",
    vendor_data: "0xUserWalletAddress",    ← links wallet to KYC
    callback: "https://useclue.com/console/kyc?status=done",
    metadata: { chain_id: 56, platform: "clue" }
  }
         │
         ▼
User redirected to Didit verification URL
  - Scans government ID (OCR + authenticity, 220+ countries, 4000+ doc types)
  - Passive liveness detection (deepfake/mask/spoof detection)
  - Face match 1:1 (selfie vs ID photo)
  - AML screening (1,300+ global watchlists: OFAC, UN, EU, PEP)
         │
         ▼
Didit sends webhook to backend
  POST https://api.useclue.com/api/v1/kyc/webhook
  Headers: X-Signature-Simple, X-Timestamp
  Body: {
    session_id: "uuid",
    status: "Approved",            ← or "Declined"
    vendor_data: "0xUserWallet",
    decision: {
      id_verifications: [...],
      liveness_checks: [...],
      face_matches: [...],
      aml_screenings: [...]
    }
  }
         │
         ▼
Backend webhook handler:
  1. Verify signature (HMAC-SHA256)
  2. Extract wallet from vendor_data
  3. If Approved:
     - Call KYCRegistry.setKYCStatus(wallet, true, expiry) on BNB Chain
     - Store verification in PostgreSQL
     - Encrypt documents → 0G Storage
  4. If Declined:
     - Store reason, notify user
         │
         ▼
On-chain: KYCRegistry[0xUserWallet] = { approved: true, expiry: timestamp }
         │
         ▼
ClueRWA._update() checks kycRegistry.isValid(from) && kycRegistry.isValid(to)
  → Every transfer, every time, even direct contract calls
  → Reverts if KYC not valid
```

---

## API Reference

### Create Session

```
POST https://verification.didit.me/v3/session/
```

**Headers:**
- `Content-Type: application/json`
- `x-api-key: <your-api-key>`

**Body:**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `workflow_id` | UUID string | Yes | From Didit Business Console |
| `vendor_data` | string | No | **Use for wallet address** — returned in webhooks |
| `callback` | URL string | No | Redirect after verification; Didit appends `?verificationSessionId=X&status=Y` |
| `metadata` | object | No | Extra data (chain_id, etc.) — not shown to user |
| `language` | string | No | ISO 639-1 (en, fr, de, etc.) |
| `contact_details.email` | string | No | User email |
| `expected_details.first_name` | string | No | Pre-fill for validation |
| `expected_details.last_name` | string | No | Pre-fill for validation |

**Response (201):**
```json
{
  "session_id": "uuid",
  "session_token": "string",
  "vendor_data": "0xWalletAddress",
  "status": "Not Started",
  "url": "https://verification.didit.me/session/..."
}
```

### Get Session

```
GET https://verification.didit.me/v3/session/{session_id}
```

Returns full session with decision data if completed.

### Webhook

**Statuses:** `Not Started` → `In Progress` → `Approved` | `Declined` | `In Review` | `Abandoned` | `Expired`

**Signature Verification (X-Signature-Simple — recommended):**
```typescript
const canonical = `${timestamp}:${session_id}:${status}:${webhook_type}`;
const expected = crypto.createHmac('sha256', WEBHOOK_SECRET)
  .update(canonical).digest('hex');
if (signature !== expected) return 401;
```

**Retry:** 3 attempts total (initial + 2 retries at ~1min and ~4min). Return 200 immediately.

**Decision object contains:**
- `id_verifications[]` — document_type, document_number, first_name, last_name, date_of_birth, nationality, expiration_date
- `liveness_checks[]` — status (pass/fail), score (0-1)
- `face_matches[]` — status, score (0-100)
- `aml_screenings[]` — status, total_hits, hits[]

---

## SDK Integration

### Web SDK

```bash
npm install @didit-protocol/sdk-web
```

```typescript
import { DiditSdk } from '@didit-protocol/sdk-web';

// Initialize
const sdk = new DiditSdk({
  sessionUrl: sessionData.url,  // from create session API
  onComplete: (result) => {
    // User finished verification
    // Check result.status
  },
  onError: (error) => {
    console.error(error);
  }
});

// Open verification modal
sdk.open();
```

### React SDK

```bash
npm install @didit-sdk/react wagmi viem @tanstack/react-query
```

---

## KYCRegistry Smart Contract

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract KYCRegistry is Ownable {
    mapping(address => bool) public isKYCApproved;
    mapping(address => uint256) public kycExpiry;
    mapping(address => bool) public authorizedIssuers;

    event KYCStatusUpdated(address indexed account, bool approved, uint256 expiry);

    modifier onlyIssuer() {
        require(authorizedIssuers[msg.sender], "Not authorized issuer");
        _;
    }

    function setIssuer(address issuer, bool authorized) external onlyOwner {
        authorizedIssuers[issuer] = authorized;
    }

    function setKYCStatus(address account, bool approved, uint256 expiry)
        external onlyIssuer
    {
        isKYCApproved[account] = approved;
        kycExpiry[account] = expiry;
        emit KYCStatusUpdated(account, approved, expiry);
    }

    function isValid(address account) external view returns (bool) {
        return isKYCApproved[account] && block.timestamp < kycExpiry[account];
    }
}
```

**Key security points:**
- Only `authorizedIssuers` (your backend wallet) can write KYC status
- Users cannot self-approve
- `isValid()` checks both approval AND expiry
- ClueRWA's `_update()` calls `isValid()` on EVERY transfer — including direct contract calls

---

## Backend Webhook Handler

```typescript
// backend/src/kyc/kyc.controller.ts (NestJS)

@Post('webhook')
async handleDiditWebhook(@Req() req: Request, @Body() body: any) {
  // 1. Verify signature
  const timestamp = req.headers['x-timestamp'];
  const signature = req.headers['x-signature-simple'];
  const canonical = `${timestamp}:${body.session_id}:${body.status}:${body.webhook_type}`;
  const expected = crypto.createHmac('sha256', WEBHOOK_SECRET)
    .update(canonical).digest('hex');

  if (signature !== expected) throw new UnauthorizedException();

  // 2. Process result
  if (body.status === 'Approved') {
    const walletAddress = body.vendor_data;

    // 3. Write to KYCRegistry on BNB Chain
    const kycRegistry = new ethers.Contract(REGISTRY_ADDRESS, KYC_ABI, issuerWallet);
    const oneYear = Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60;
    const tx = await kycRegistry.setKYCStatus(walletAddress, true, oneYear);
    await tx.wait();

    // 4. Store in database
    await this.prisma.kycVerification.create({
      data: {
        walletAddress,
        sessionId: body.session_id,
        status: 'approved',
        decision: body.decision,
        txHash: tx.hash,
      }
    });

    // 5. Encrypt docs → 0G Storage (optional)
  }

  return { received: true };
}
```

---

## Pricing

| Feature | Free Tier | Paid |
|---------|-----------|------|
| ID Verification | 500/month free | $0.15/check |
| Passive Liveness | 500/month free | $0.10/check |
| Face Match 1:1 | 500/month free | $0.05/check |
| AML Screening | - | $0.20/check |
| Ongoing AML Monitoring | - | $0.07/user/year |
| NFC Verification | - | $0.15/check |

**Full KYC check (ID + Liveness + Face + AML): ~$0.50-0.70/user** beyond free tier.

---

## Environment Variables Needed

```env
# Didit
DIDIT_API_KEY=<from Didit Business Console>
DIDIT_WEBHOOK_SECRET=<from Didit Console>
DIDIT_WORKFLOW_ID=<your workflow UUID>

# KYC Registry (for backend to write on-chain)
KYC_REGISTRY_ADDRESS=<deployed contract address>
KYC_ISSUER_PRIVATE_KEY=<backend wallet private key — NEVER expose>
```
