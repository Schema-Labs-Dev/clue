# Compliance, KYC/AML & Asset Verification

> How Clue verifies users, screens for fraud, validates assets, and stays compliant across EU and US markets.

---

## 1. KYC/AML Architecture

### Stack

| Layer | Provider | Purpose |
|-------|----------|---------|
| Identity Verification | **Didit** | Document scanning (4,000+ types, 220+ countries), liveness detection, face match, deepfake prevention |
| AML/Sanctions Screening | **Didit AML** | 1,300+ watchlists (OFAC SDN, UN, EU, HM Treasury), PEP, adverse media |
| Ongoing AML Monitoring | **Didit** | Daily re-screening against new sanctions entries ($0.07/user/year) |
| Document Storage | **0G Storage** | Encrypted, immutable, Merkle-provable storage for KYC documents and compliance records |
| Compliance Registry | **0G Chain** | On-chain KYC status (verified/pending/rejected) queryable by smart contracts |
| On-Chain Enforcement | **BNB Chain** | KYCRegistry smart contract checked before every token transfer |
| Transaction Monitoring | **Chainalysis** (V2) | On-chain transaction monitoring, wallet risk scoring |

### User Verification Flow

```
User signs up
    │
    ▼
Didit SDK (embedded in /console/kyc)
    ├── Step 1: Scan government ID (OCR + authenticity check)
    ├── Step 2: Liveness detection (passive — no user action needed)
    ├── Step 3: Face match (selfie vs ID photo, 1:1)
    ├── Step 4: AML screening (1,300+ watchlists)
    │
    ▼
Didit returns result via webhook
    ├── PASS: identity confirmed, no watchlist hits
    │   ├── Store verification result → PostgreSQL
    │   ├── Encrypt documents → 0G Storage (immutable)
    │   ├── Write KYC status → 0G Chain (audit trail)
    │   ├── Update KYCRegistry → BNB Chain smart contract
    │   └── User can now trade
    │
    └── FAIL: identity mismatch, document fraud, or watchlist hit
        ├── Store result with rejection reason
        ├── Notify user with specific failure reason
        └── User can retry with different documents
```

### Ongoing Monitoring (Post-Verification)

- **Daily AML re-screening**: Didit checks all verified users against updated sanctions lists every 24 hours
- **Transaction monitoring** (V2): Chainalysis flags suspicious on-chain patterns (large transfers, mixer usage, sanctioned wallet interaction)
- **Re-verification**: Users prompted to re-verify if documents expire or risk score changes
- **Admin alerts**: Flagged users surface in admin dashboard for manual review

### Pricing

| Stage | Users | Monthly KYC Cost | Annual AML Monitoring |
|-------|-------|------------------|-----------------------|
| Early (first 500 users) | 500 | $0 (free tier) | $35/year |
| Growth (5,000 users) | ~400 new/month | ~$200/month | $350/year |
| Scale (50,000 users) | ~2,000 new/month | ~$1,000/month | $3,500/year |

---

## 2. Asset Verification

### The Problem

Anyone could claim they own a property or business. Without verification, users buy shares in assets that don't exist or aren't owned by the lister. This is the #1 risk in RWA platforms.

### Third-Party Verification APIs

| What | Service | Coverage | What It Does |
|------|---------|----------|-------------|
| **Property records** | **ATTOM Data** | US (150M+ properties) | Ownership records, tax data, valuations, transaction history |
| **Property records** | **CoreLogic** | US | Title data, property analytics, fraud detection |
| **Property records** | **UK Land Registry API** | UK | Official ownership verification, title documents |
| **Property records** | **Kadaster API** | Netherlands | Official property registry |
| **Property valuations (US)** | **HouseCanary** / **Zillow API** | US | Automated valuation models (AVMs), comparable sales |
| **Property valuations (EU)** | **PriceHubble** | EU (20+ countries) | Automated property valuations across Europe |
| **Business verification** | **OpenCorporates** | Global (200M+ companies) | Verify entity exists, directors, status, filings |
| **Business verification (US)** | **SEC EDGAR API** | US | SEC filings, entity registration checks |
| **Business verification (EU)** | **EU Business Register** | EU | Cross-border company verification |
| **Document authenticity** | **Didit** / **Onfido** | Global | Verify uploaded documents aren't forged |
| **Wallet risk scoring** | **Chainalysis** | Global | Score wallet addresses for AML risk |
| **Compliance orchestration** | **Elliptic** | Global | Crypto AML compliance, travel rule |
| **KYB (Know Your Business)** | **Sumsub** | Global | Entity verification, UBO (Ultimate Beneficial Owner) checks |
| **Accredited investor** | **Parallel Markets** | US | Verify accredited investor status for Reg D |

### Asset Verification Flow

```
ASSET CREATOR                        CLUE PLATFORM                       THIRD-PARTY APIs
     │                                    │                                    │
     │──Submit asset details──────────────>│                                    │
     │  (name, type, location, value)      │                                    │
     │                                     │                                    │
     │──Upload documents──────────────────>│                                    │
     │  ├─ Title deed / ownership proof    │──Verify property exists───────────>│
     │  ├─ Valuation report (licensed)     │  ATTOM/CoreLogic (US)              │
     │  ├─ Photos (geotagged, min 5)       │  Land Registry API (UK/EU)         │
     │  ├─ Income proof (bank statements)  │                                    │
     │  ├─ Entity registration docs        │──Verify entity exists─────────────>│
     │  └─ Insurance certificate           │  OpenCorporates / SEC EDGAR        │
     │                                     │                                    │
     │                                     │──Cross-check valuation────────────>│
     │                                     │  HouseCanary/Zillow (US)           │
     │                                     │  PriceHubble (EU)                  │
     │                                     │                                    │
     │                                     │──Document authenticity────────────>│
     │                                     │  AI-powered fraud detection         │
     │                                     │                                    │
     │                                     │──Store docs encrypted─────────────>│
     │                                     │  0G Storage (immutable, Merkle)     │
     │                                     │                                    │
     │                                     │  Admin reviews in dashboard:        │
     │                                     │  ├─ API results cross-referenced    │
     │                                     │  ├─ Valuation vs market data        │
     │                                     │  ├─ Photos vs Google Maps           │
     │                                     │  ├─ Legal partner review (>$50K)    │
     │                                     │  └─ Manual approval required        │
     │                                     │                                    │
     │<──Approved / Rejected───────────────│                                    │
     │                                     │                                    │
     │  If approved:                       │──Mint ERC-1155 on BNB Chain        │
     │                                     │──Write verification hash on-chain  │
     │                                     │──Asset goes live on marketplace    │
```

### What Documents Are Required

**Property assets:**
- Title deed or ownership certificate
- Licensed appraisal / valuation report
- Geotagged photographs (minimum 5)
- Proof of rental income (bank statements, lease agreements)
- Property insurance certificate
- Property tax receipts

**Business assets:**
- Business registration / incorporation documents
- Financial statements (audited if available)
- Proof of revenue (bank statements, invoices)
- Business insurance
- UBO (Ultimate Beneficial Owner) declaration

**Investment deals:**
- Fund documentation / offering memorandum
- Entity registration
- Regulatory approvals (if applicable)
- Auditor reports
- Track record documentation

### Fraud Prevention Mechanisms

1. **Admin must approve every asset** — nothing goes live without human review
2. **Third-party API cross-referencing** — ownership, valuation, and entity data verified against authoritative sources
3. **Documents are immutable** — once on 0G Storage, creator cannot swap or alter them
4. **Asset creator is KYC'd** — Didit-verified identity, AML screened, on file
5. **Escrow for first investments** — funds held until minimum funding threshold reached
6. **Community reporting** — users can flag suspicious assets for admin review
7. **Insurance requirement** — required for property and business assets
8. **Ongoing income verification** — if listed yield doesn't match actual income, asset gets flagged
9. **Valuation caps** — automated check that listed value is within range of third-party AVM

---

## 3. Regulatory Framework

### US Market

| Regulation | Applies When | Requirement |
|-----------|-------------|-------------|
| **SEC Reg D (506b/506c)** | Token qualifies as security | Accredited investor verification, no general solicitation (506b) or verified accreditation (506c) |
| **SEC Reg A+** | Want non-accredited investors | SEC filing required, $75M annual cap, audited financials |
| **SEC Reg S** | Non-US investors only | Offshore transactions, no directed selling to US persons |
| **FinCEN / BSA** | Money transmission | AML program, SAR filing, CTR for transactions >$10K |
| **OFAC** | All transactions | Screen against SDN list, no transactions with sanctioned entities |
| **State securities laws** | Per state | Blue Sky laws, state registration may be required |

**Clue's approach for US:** Start with Reg D 506(c) — accredited investors only, verified via Parallel Markets or Didit. This is what RealT, Ondo, and most RWA platforms use. Expand to Reg A+ for broader access once traction proves demand.

### EU Market

| Regulation | Status | Requirement |
|-----------|--------|-------------|
| **MiCA** | Fully in effect (Dec 2024) | CASP license, enhanced KYC/AML, travel rule compliance |
| **AMLD6** | In effect | Extended AML obligations, beneficial ownership transparency |
| **GDPR** | In effect | Personal data protection, right to erasure (challenge for on-chain data) |
| **MiFID II** | If token = financial instrument | Investment firm license, investor categorization, suitability checks |
| **EU Travel Rule** | In effect | Originator/beneficiary data required for every crypto transfer |

**Clue's approach for EU:** Partner with a licensed CASP or obtain license in one EU member state (passportable across EU). Didit handles MiCA-compliant KYC/AML. GDPR handled by storing personal data off-chain (PostgreSQL + 0G encrypted storage), only hashes on-chain.

### On-Chain Compliance Enforcement

```solidity
// Simplified KYCRegistry contract
contract ClueKYCRegistry {
    mapping(address => uint8) public kycStatus;
    // 0 = not verified, 1 = pending, 2 = verified, 3 = suspended

    modifier onlyVerified(address user) {
        require(kycStatus[user] == 2, "KYC not verified");
        _;
    }
}

// Asset transfer checks KYC before allowing
contract ClueAsset is ERC1155 {
    ClueKYCRegistry public kycRegistry;

    function safeTransferFrom(...) public override {
        require(kycRegistry.kycStatus(msg.sender) == 2, "Sender not KYC'd");
        require(kycRegistry.kycStatus(to) == 2, "Receiver not KYC'd");
        super.safeTransferFrom(...);
    }
}
```

---

## 4. Lessons from RWA Platform Issues

### Real Problems That Happened

**Lofty AI (2023-2024):**
- Properties listed at inflated valuations
- Some properties had undisclosed maintenance issues
- Had to improve vetting process and add property condition transparency
- **Lesson:** Automated valuation cross-checks are essential

**HoneyBricks:**
- Faced scrutiny over whether tokens constituted securities
- Had to restructure for SEC Reg D compliance
- **Lesson:** Regulatory classification must be settled before launch

**RealT:**
- Property management quality issues in Detroit
- Tenants not paying rent → missed yield payouts
- Had to improve property management oversight
- **Lesson:** Ongoing income verification and property management are as important as initial verification

**General regulatory actions:**
- 50+ crypto firms had licenses revoked in EU by Feb 2025 for failing MiCA AML/KYC requirements
- SEC investigated multiple tokenization platforms for unregistered securities offerings
- **Lesson:** Compliance isn't optional — it's existential

### Common Fraud Vectors in RWA

| Vector | How It Works | How Clue Prevents It |
|--------|-------------|---------------------|
| Phantom assets | List an asset that doesn't exist | Cross-reference with property/business registries via API |
| Valuation fraud | List at 2x actual value | Automated valuation model comparison (ATTOM, PriceHubble) |
| Document forgery | Fake title deeds | AI document authenticity checks + admin review |
| Yield fabrication | Promise 12% yield with no real income | Require income proof (bank statements), ongoing verification |
| Identity fraud | Use stolen identity to list assets | Didit KYC with liveness + face match defeats this |
| Wash trading | Fake marketplace activity | Transaction monitoring, wallet clustering analysis |
| Rug pull | Collect investment then disappear | Escrow, KYC'd creators, on-chain accountability |

---

## 5. Implementation Priority

### V1 (Launch)

1. Integrate Didit Web SDK for KYC (ID + Passive Liveness + Face Match)
2. Didit AML Screening in verification workflow
3. Manual asset review in admin dashboard
4. Documents stored on 0G Storage
5. KYCRegistry on BNB Chain (smart contract enforcement)
6. Basic property data cross-check (manual for V1)

### V2 (Scale)

1. ATTOM Data / PriceHubble API integration for automated property verification
2. OpenCorporates API for business entity verification
3. Didit Ongoing AML Monitoring (daily re-screening)
4. Chainalysis for on-chain transaction monitoring
5. Accredited investor verification (Parallel Markets)
6. Escrow smart contract for first investment rounds

### V3 (Institutional)

1. ERC-3643 compliance tokens with built-in transfer restrictions
2. Travel Rule compliance (Elliptic or Notabene)
3. CASP license in EU (or partnership with licensed entity)
4. Reg A+ filing for non-accredited US investors
5. Multi-jurisdiction compliance modules
6. Institutional custody integration (Fireblocks, BitGo)
