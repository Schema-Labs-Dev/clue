# Clue — Security Considerations

## Overview

Security is a foundational concern for Clue because the platform handles real money (stablecoins), real assets (property, businesses), and real identity documents (KYC). A security breach could result in financial loss for users, regulatory liability, and irreparable trust damage. This document outlines the threat model, security measures, and incident response procedures across every layer of the stack.

---

## 1. Smart Contract Security

### Threat Model

| Threat | Impact | Likelihood | Mitigation |
|--------|--------|-----------|------------|
| **Reentrancy attack** | Drain of payout funds | Medium | ReentrancyGuard on all fund-moving functions |
| **Access control bypass** | Unauthorized minting/distribution | Medium | OpenZeppelin AccessControl, multi-sig admin |
| **Integer overflow** | Incorrect payout calculations | Low (Solidity 0.8+) | Built-in overflow checks in Solidity 0.8.x |
| **Front-running** | Marketplace orders sniped | Medium | Commit-reveal scheme for large orders (V2) |
| **Proxy storage collision** | Upgrade corrupts state | Medium | Careful storage layout, OpenZeppelin UUPS pattern |
| **Malicious upgrade** | Contract replaced with malicious version | Low | Multi-sig + timelock (24h delay) on upgrades |
| **Flash loan attack** | Manipulate share prices | Low | No on-chain price oracle dependency for core logic |

### Audit Plan

**Phase 1 — Automated Analysis (Internal)**
- Slither (static analysis) — run on every PR.
- Mythril (symbolic execution) — run before each testnet deployment.
- Echidna (fuzzing) — property-based testing for invariants.

**Phase 2 — Peer Review (Internal)**
- All contracts reviewed by at least two developers.
- Code walkthrough session documenting assumptions and edge cases.

**Phase 3 — External Audit**
- **Primary auditor:** CertiK, Hacken, or OpenZeppelin (depending on budget and availability).
- **Scope:** All five contracts (Factory, Asset, PayoutEngine, Marketplace, KYCRegistry).
- **Timeline:** 2-3 weeks for audit, 1 week for remediation, 1 week for re-audit of fixes.
- **Budget:** $15K-$50K depending on auditor and scope.
- **Deliverable:** Published audit report linked from the Clue website.

**Phase 4 — Bug Bounty (Post-Launch)**
- Immunefi bug bounty program.
- Critical: up to $10,000 reward.
- High: up to $5,000 reward.
- Medium: up to $1,000 reward.
- Scope: all deployed smart contracts.

### Contract Security Patterns

```solidity
// Pattern 1: Checks-Effects-Interactions
function distribute(uint256 tokenId, uint256 amount, ...) external nonReentrant {
    // CHECKS
    require(amount > 0, "Amount must be positive");
    require(hasRole(DISTRIBUTOR_ROLE, msg.sender), "Not authorized");

    // EFFECTS
    payouts[nextPayoutId] = PayoutRecord({...});
    nextPayoutId++;

    // INTERACTIONS (external calls last)
    stablecoin.transferFrom(msg.sender, address(this), amount);
    for (uint i = 0; i < recipients.length; i++) {
        stablecoin.transfer(recipients[i], amounts[i]);
    }
}

// Pattern 2: Role-based access with multi-sig
// DEFAULT_ADMIN_ROLE → Gnosis Safe multi-sig (3-of-5)
// DISTRIBUTOR_ROLE → Backend service wallet (monitored)
// VERIFIER_ROLE → Backend service wallet (monitored)
// MINTER_ROLE → ClueAssetFactory contract only

// Pattern 3: Pausable for emergencies
function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
    _pause();
}
// All critical functions check: require(!paused(), "Contract paused");
```

---

## 2. Frontend Security

### Cross-Site Scripting (XSS)

| Vector | Mitigation |
|--------|-----------|
| **Reflected XSS** | React's automatic escaping of JSX expressions. All user input rendered through React, never raw HTML. |
| **Stored XSS** | Backend sanitizes all text inputs before storage. Frontend never uses `dangerouslySetInnerHTML`. |
| **DOM-based XSS** | No direct DOM manipulation. All rendering through React's virtual DOM. |
| **Third-party scripts** | Strict CSP header limits script sources. Only explicitly trusted domains allowed. |

### Content Security Policy (CSP)

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-eval' https://cdn.walletconnect.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  img-src 'self' data: https: blob:;
  connect-src 'self' https://api.clue.finance wss://api.clue.finance
    https://bsc-dataseed1.binance.org https://bsc-dataseed2.binance.org
    https://*.0g.ai https://*.walletconnect.com https://*.sentry.io;
  frame-src 'none';
  object-src 'none';
  base-uri 'self';
```

### Cross-Site Request Forgery (CSRF)

- JWT stored in httpOnly, Secure, SameSite=Strict cookie.
- All state-changing requests require the JWT.
- CORS restricts origins to `clue.finance` and `app.clue.finance`.
- No cookie-based auth for API calls from third-party contexts.

### Input Sanitization

- All form inputs validated on the client (Zod schema validation) AND on the server (class-validator DTOs).
- File uploads restricted by MIME type and file size.
- Wallet addresses validated against checksum format.
- Numeric inputs validated for range and precision.

### Dependency Security

- `npm audit` run on every CI build.
- Dependabot/Renovate for automated dependency updates.
- Lock file (`package-lock.json`) committed and integrity-checked.
- No `eval()` or dynamic code execution.

---

## 3. Backend Security

### SQL Injection Prevention

Prisma ORM generates parameterized queries for all database operations. No raw SQL is used unless explicitly required, and any raw SQL uses Prisma's `$queryRaw` with tagged template literals (which parameterize automatically).

```typescript
// Safe — parameterized by Prisma
const asset = await prisma.asset.findUnique({ where: { id: assetId } });

// Safe — parameterized raw query (if ever needed)
const result = await prisma.$queryRaw`
  SELECT * FROM assets WHERE type = ${userInput}
`;

// NEVER — string concatenation
// const result = await prisma.$queryRaw(`SELECT * FROM assets WHERE type = '${userInput}'`);
```

### Authentication & Authorization

| Layer | Mechanism |
|-------|-----------|
| **Authentication** | Wallet signature verification → JWT issuance. Nonces are single-use and expire after 5 minutes. |
| **Authorization** | Role-based guards on controllers. Asset creators can only modify their own assets. Shareholders can only view their own portfolio. |
| **Session management** | JWTs expire after 7 days. Refresh tokens rotate on each use. Token revocation list in Redis for logout. |
| **Admin access** | Admin endpoints require additional multi-factor verification (wallet signature + time-based token). |

### Rate Limiting

Rate limiting protects against brute-force attacks, DDoS, and API abuse. Implemented at two levels:

1. **API Gateway (Vercel/Cloudflare):** IP-based rate limiting, DDoS protection, bot detection.
2. **Application (NestJS @nestjs/throttler):** Per-user and per-endpoint rate limiting with Redis backing store.

See the `backend.md` document for specific rate limit values per endpoint category.

### API Key Management

- Backend service wallet private key stored in environment variables, never in code.
- Environment variables injected at deployment time via Railway/Render secrets.
- Secrets are not logged, not included in error reports, not exposed in API responses.
- Key rotation plan: service wallet keys rotated quarterly.

### Request Validation

```typescript
// Every endpoint uses validated DTOs
class CreateAssetDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  name: string;

  @IsEnum(['property', 'business', 'investment'])
  type: string;

  @IsString()
  @MaxLength(300)
  location: string;

  @IsNumber()
  @Min(100)
  @Max(100_000_000)
  totalValue: number;

  @IsInt()
  @Min(100)
  @Max(1_000_000)
  totalShares: number;

  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  stakeholders: StakeholderDto[];
}
```

---

## 4. KYC Data Handling

KYC data is the most sensitive data Clue processes. It includes government-issued identity documents, personal photographs, and addresses. The handling of this data is governed by strict privacy and security requirements.

### Data Classification

| Data Type | Classification | Storage | Access |
|-----------|---------------|---------|--------|
| Identity documents (passport, ID) | **Highly Sensitive** | 0G Storage (encrypted) | TEE only during verification |
| Selfie/liveness photo | **Highly Sensitive** | 0G Storage (encrypted) | TEE only during verification |
| Proof of address | **Sensitive** | 0G Storage (encrypted) | TEE only during verification |
| Verification result (pass/fail) | **Internal** | PostgreSQL + 0G Chain | Backend services |
| Document hash | **Internal** | PostgreSQL + on-chain | Backend services, smart contracts |
| KYC status (verified/not) | **Public** | On-chain (KYCRegistry) | Anyone (no personal data) |

### Encryption

| Layer | Method | Key Management |
|-------|--------|---------------|
| **In transit** | TLS 1.3 for all API connections | Managed by Vercel/Cloudflare |
| **At rest (database)** | PostgreSQL column-level encryption for email addresses | Application-managed key stored in secrets |
| **At rest (documents)** | AES-256-GCM encryption before upload to 0G Storage | Per-user encryption keys stored in HSM or secure vault |
| **In processing** | 0G Sealed Inference TEE (Intel SGX/AMD SEV) | Keys never leave the enclave |

### Data Flow (KYC)

```
User captures document → Browser
    ↓ (TLS 1.3)
Backend receives file → Validates format/size → Generates encryption key
    ↓
Encrypts with AES-256-GCM → Uploads to 0G Storage
    ↓
Stores storage_ref + key_ref + file_hash in PostgreSQL
    ↓
Sends verification request to 0G Sealed Inference (TEE)
    ↓
TEE retrieves encrypted document from 0G Storage
    ↓
TEE decrypts inside enclave → Runs AI verification → Returns result
    ↓
Backend receives: { status, confidence_score }
    ↓
Personal data NEVER leaves the TEE
```

### GDPR Compliance

| Requirement | Implementation |
|------------|---------------|
| **Right to access** | Users can view their KYC status and list of uploaded documents via Settings page |
| **Right to erasure** | Users can request deletion. Encryption keys are destroyed, making stored documents unreadable. On-chain records (hashes only) cannot be deleted but contain no personal data. |
| **Data minimization** | Only documents necessary for verification are collected. No unnecessary personal data stored. |
| **Purpose limitation** | KYC data used exclusively for identity verification and compliance. Never for marketing or analytics. |
| **Data retention** | Documents retained for 5 years (regulatory requirement). After retention period, encryption keys destroyed. |
| **Data portability** | Users can export their verification status and document hashes via API. |
| **Consent** | Explicit opt-in consent collected before KYC process begins. Consent recorded with timestamp. |

### Data Retention Policy

| Data Type | Retention Period | After Expiry |
|-----------|-----------------|-------------|
| KYC documents | 5 years from verification | Encryption keys destroyed |
| Verification results | 5 years | Archived then deleted |
| Transaction data | 7 years (financial regulation) | Archived to cold storage |
| User profiles | Until account deletion request | Anonymized within 30 days |
| Session logs | 90 days | Deleted |
| Error logs (with PII scrubbed) | 30 days | Deleted |

---

## 5. Wallet Security

### No Private Keys Stored

Clue never stores, touches, or has access to user private keys. All transaction signing happens in the user's wallet (MetaMask, Trust Wallet, etc.). The backend only stores:
- Wallet addresses (public information).
- Nonces for signature verification (ephemeral).
- JWTs tied to wallet addresses (session tokens).

### Signature Verification

Every authentication attempt requires a wallet signature that is verified server-side:

```typescript
import { verifyMessage } from 'ethers';

function verifyWalletSignature(
  message: string,
  signature: string,
  expectedAddress: string
): boolean {
  const recoveredAddress = verifyMessage(message, signature);
  return recoveredAddress.toLowerCase() === expectedAddress.toLowerCase();
}
```

### Nonce Management

- Each nonce is a random 32-byte hex string.
- Nonces are single-use: consumed immediately upon successful verification.
- Nonces expire after 5 minutes.
- Nonces are stored in Redis with TTL, not in the database.
- Replay attacks are impossible because each nonce can only be used once.

### Backend Service Wallet

The backend uses a service wallet for initiating on-chain transactions (payout distributions, KYC registry updates). Security measures for this wallet:

- Private key stored as an environment variable, never in code.
- Key access restricted to the backend service only.
- Transaction monitoring: all outgoing transactions logged and alerted.
- Spending limits: the service wallet is funded with limited BNB/stablecoin to cap potential loss.
- Key rotation: quarterly rotation with multi-sig approval for the new key.
- The service wallet does NOT hold user funds. It only has gas money and the authority to call specific contract functions.

---

## 6. Infrastructure Security

### Secrets Management

| Secret | Storage | Access |
|--------|---------|--------|
| Database credentials | Railway/Render secrets | Backend service only |
| Redis password | Railway/Render secrets | Backend service only |
| JWT secret | Railway/Render secrets | Backend service only |
| Service wallet key | Railway/Render secrets | Backend service only |
| 0G API keys | Railway/Render secrets | Backend service only |
| Resend API key | Railway/Render secrets | Backend service only |
| Sentry DSN | Environment variable | Frontend + Backend |

**Rules:**
- No secrets in source code. Ever.
- No secrets in `.env` files committed to git (`.env` is gitignored).
- `.env.example` documents required variables without values.
- Secrets are injected at deployment time, not build time.
- Frontend only receives `NEXT_PUBLIC_` prefixed variables (no secrets).

### Network Security

| Measure | Implementation |
|---------|---------------|
| **SSL/TLS** | All endpoints served over HTTPS. TLS 1.3 minimum. HSTS header with 1-year max-age and includeSubDomains. |
| **DDoS protection** | Cloudflare or Vercel edge network. Rate limiting at edge and application layers. |
| **Firewall** | Database and Redis accessible only from backend service (VPC/private network). No public database access. |
| **Port restrictions** | Only ports 443 (HTTPS) and the WebSocket port are exposed. |
| **IP allowlisting** | Database admin access restricted to team IPs only. |

### Backup and Recovery

| Component | Backup Frequency | Retention | Recovery Time Objective |
|-----------|-----------------|-----------|------------------------|
| PostgreSQL | Daily automated + WAL archiving | 30 days | < 1 hour |
| Redis | AOF persistence + hourly snapshots | 7 days | < 15 minutes |
| Smart contracts | Immutable on-chain | Permanent | N/A (always available) |
| 0G Storage | Decentralized replication | Permanent | N/A (always available) |
| Application code | Git repository | Permanent | < 30 minutes (redeploy) |
| Environment secrets | Encrypted backup in separate vault | Updated on change | < 1 hour |

---

## 7. Incident Response Plan

### Severity Levels

| Level | Definition | Examples | Response Time |
|-------|-----------|----------|--------------|
| **P0 — Critical** | Active exploitation, user funds at risk | Smart contract exploit, database breach, service wallet compromise | Immediate (< 15 min) |
| **P1 — High** | Service degradation affecting users | API down, blockchain RPC failure, payout engine failure | < 1 hour |
| **P2 — Medium** | Feature-level issue, no data loss | KYC verification delays, marketplace order failures, WebSocket disconnects | < 4 hours |
| **P3 — Low** | Minor issue, workaround available | UI bug, email notification delay, analytics gap | < 24 hours |

### Response Procedures

#### P0 — Critical Incident

```
1. DETECT: Sentry alert / user report / monitoring alarm
2. ASSESS: Determine scope (which users affected, how much at risk)
3. CONTAIN:
   - If smart contract exploit: call pause() on affected contracts
   - If database breach: rotate all credentials, restrict access
   - If service wallet compromise: revoke roles on-chain, transfer remaining funds
4. COMMUNICATE:
   - Post status update on status.clue.finance
   - Notify affected users via email (if possible) and Discord
   - Internal war room channel created
5. REMEDIATE:
   - Fix the vulnerability
   - Deploy hotfix
   - If smart contract: prepare upgrade through timelock
6. RECOVER:
   - Unpause contracts after fix is deployed
   - Verify all user funds are accounted for
   - If funds were lost: determine reimbursement plan
7. POST-MORTEM:
   - Root cause analysis within 48 hours
   - Written incident report published (if public-facing)
   - Preventive measures implemented
```

#### Smart Contract Emergency

```
Exploit detected
    ↓
Pause all affected contracts (multi-sig or admin call)
    ↓
Assess damage (which funds moved, which users affected)
    ↓
If upgradable: prepare patched implementation
    ↓
Deploy through timelock (24h unless emergency override with multi-sig)
    ↓
Verify patch on fork before mainnet
    ↓
Upgrade + unpause
    ↓
Notify users and publish post-mortem
```

### Communication Channels

| Channel | Purpose |
|---------|---------|
| **status.clue.finance** | Public status page (Statuspage.io or Betteruptime) |
| **Discord #announcements** | Community notifications |
| **Twitter/X @ClueFinance** | Public incident updates |
| **Email** | Direct user notifications for P0/P1 incidents |
| **Internal Slack/Discord** | Team coordination during incidents |

### Post-Incident Review

Every P0 and P1 incident triggers a post-mortem within 48 hours:

1. **Timeline:** Minute-by-minute reconstruction of events.
2. **Root cause:** What failed and why.
3. **Impact:** Users affected, funds at risk/lost, downtime duration.
4. **Resolution:** What was done to fix it.
5. **Prevention:** What changes will prevent recurrence (code, process, monitoring).
6. **Action items:** Specific tasks assigned to specific people with deadlines.

---

## Security Review Schedule

| Activity | Frequency | Owner |
|----------|-----------|-------|
| Dependency audit (`npm audit`) | Every PR (CI) | Automated |
| Smart contract static analysis (Slither) | Every PR (CI) | Automated |
| Infrastructure access review | Monthly | Team lead |
| Secret rotation | Quarterly | DevOps |
| Full penetration test | Annually or before major release | External vendor |
| Smart contract audit | Before mainnet launch + after major upgrades | External auditor |
| KYC data handling review | Semi-annually | Compliance + Engineering |
| Incident response drill | Quarterly | Full team |
| Backup restoration test | Quarterly | DevOps |
