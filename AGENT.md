# AGENT.md — Strategic Context for AI Agents

This document provides high-level product, strategic, and technical context for any AI agent working on the Clue project.

---

## Mission

Build the most compelling RWA shared ownership platform for the **BNB Chain RWA Demo Day** hackathon (deadline: March 31, 2026).

---

## Product Context

### What is Clue?

Clue is an **OS for shared ownership of any real-world asset**. Not just real estate — businesses, investment deals, anything that generates value. Think of it as Notion + cap table + smart contracts, combined into one platform.

### Key Differentiators

- **Team Workspace:** Structured ownership management (cap tables, governance, documents) — not just a marketplace
- **Automated Payouts:** When an asset generates income (rent, profit, dividends), the smart contract distributes funds to all shareholders automatically based on ownership percentage
- **Marketplace:** Secondary market for buying/selling shares, providing liquidity to traditionally illiquid assets
- **0G-Powered KYC/Compliance:** AI-driven identity verification and compliance using 0G's Sealed Inference, Storage, and Chain
- **ERC-1155 Tokenization:** One asset = one token ID, multiple shareholders — gas-efficient and flexible

### Target Market

- **Primary:** Global — focus on Europe and US markets (property, businesses, investment deals)
- **Infrastructure:** Built for global compliance (MiCA, SEC Reg D/S, AML directives)
- **Users:** Asset owners, investors, property managers, investment syndicates, DAOs

---

## Current State

### What Exists (Frontend, Fully Mocked)

| Page | Path | Status |
|------|------|--------|
| Landing page | `/` (`src/app/page.tsx`) | Complete |
| Marketplace | `/marketplace` (`src/app/marketplace/page.tsx`) | Complete |
| Asset detail | `/marketplace/[id]` (`src/app/marketplace/[id]/page.tsx`) | Complete |
| Console dashboard | `/console` (`src/app/console/page.tsx`) | Complete |
| Portfolio | `/console/portfolio` (`src/app/console/portfolio/page.tsx`) | Complete |
| Create asset | `/console/create` (`src/app/console/create/page.tsx`) | Complete |
| Settings | `/console/settings` (`src/app/console/settings/page.tsx`) | Complete |

### What Does NOT Exist Yet

- No backend / API
- No smart contracts
- No wallet connection
- No real data — everything is mock data in `src/lib/mockData.ts`
- No authentication
- No real order book or trading engine

### Deployment

- **Live at:** useclue.com (Vercel)
- **GitHub:** github.com/Schema-Labs-Dev/clue-rwa

---

## What Needs Building Next (V1)

### Smart Contracts (Solidity, Hardhat, BNB Chain)

- ERC-1155 asset tokenization contract
- Automated payout engine contract
- Marketplace/order book contract
- BUSD integration for settlements and payouts

### Backend API (NestJS, PostgreSQL, Prisma)

- Asset CRUD operations
- User management and authentication
- Transaction processing
- Portfolio tracking
- Real-time price feeds

### Integrations

- **Didit:** KYC identity verification (ID scan, liveness, face match, AML screening against 1,300+ watchlists). Free 500 checks/month. Webhook-based results. SDK: `@didit-protocol/sdk-web`
- **0G:** Encrypted document storage (0G Storage), on-chain compliance registry (0G Chain). NOT used for KYC verification itself — Didit handles that.
- **KYCRegistry contract:** On-chain enforcement. Didit webhook → backend → `setKYCStatus()` on-chain. Every ERC-1155 transfer checks `kycRegistry.isValid()`. Cannot be bypassed even via direct contract calls.
- **Privy:** Wallet-based auth (`@privy-io/react-auth`). Session cookies, token refresh flow.
- **Wallet Connection:** wagmi/viem for BNB Chain wallet interactions

### Frontend Updates

- Connect to real backend/contracts
- Real marketplace order book
- Didit SDK integration for KYC flow
- Transaction signing
- Real-time updates

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, React 19, Tailwind CSS v4, TypeScript |
| Backend | NestJS, PostgreSQL, Prisma — deployed on Railway |
| Auth | Privy (wallet-based auth + session management) |
| Web3 | BNB Chain, ERC-1155, Hardhat, ethers.js, wagmi/viem |
| KYC | Didit (verification + AML) → KYCRegistry smart contract (on-chain enforcement) |
| Storage | 0G Storage (encrypted KYC documents, audit trails) |
| Infra | Vercel (frontend), Railway (backend) |

## Critical Architecture Notes

- **`middleware.ts` is DEPRECATED** in Next.js 16. Use `proxy.ts` with `export function proxy()`. Runs on Node.js runtime, NOT Edge.
- **KYC enforcement is ON-CHAIN.** The KYCRegistry contract is checked in ClueRWA's `_update()` override on every transfer. Users cannot bypass KYC by calling the contract directly.
- **Didit does NOT write to the blockchain.** The flow is: Didit webhook → your backend → backend calls KYCRegistry.setKYCStatus(). Only your backend's authorized issuer wallet can write KYC status.
- **No $CLUE token.** All settlements and payouts are in BUSD (stablecoin).

---

## Design Principles

1. **Clean and minimal** — no shadows, no clutter, no visual noise
2. **Match the existing design system exactly** — see CLAUDE.md for specifics
3. **Global platform, EU/US focus** — content and examples should reflect global real-world assets with emphasis on European and US markets
4. **Professional but approachable** — serious financial platform, but not intimidating
5. **Mobile responsive always** — mobile-first, `md:` breakpoint for desktop

---

## Hackathon Context

### Event Details

- **Hackathon:** RWA Demo Day, anchored by Hong Kong Web3 Festival
- **Prize pool:** $10,000
- **Deadline:** March 31, 2026

### Judges

- HashKey Capital
- web3labs
- RWAConnect
- waterdripfund
- CGVFOF

### Requirements

- Must be deployed on BNB Chain
- Must demonstrate real-world asset tokenization

### Demo Flow

The winning demo should show:

1. **Create** a property (or business/investment) on the platform
2. **Split** ownership into shares using ERC-1155
3. **Buy** shares through the marketplace
4. **Simulate** rental income (or other revenue)
5. **Everyone gets paid** automatically via the payout engine

This end-to-end flow — from asset creation to automated income distribution — is the core value proposition.

---

## Key Files Reference

| Purpose | File |
|---------|------|
| Landing page | `src/app/page.tsx` |
| Marketplace listing | `src/app/marketplace/page.tsx` |
| Asset detail | `src/app/marketplace/[id]/page.tsx` |
| Console dashboard | `src/app/console/page.tsx` |
| Console layout (sidebar) | `src/app/console/layout.tsx` |
| Create asset flow | `src/app/console/create/page.tsx` |
| Portfolio view | `src/app/console/portfolio/page.tsx` |
| Settings | `src/app/console/settings/page.tsx` |
| Root layout | `src/app/layout.tsx` |
| All mock data & types | `src/lib/mockData.ts` |
| Utility formatters | `src/lib/utils.ts` |
| Global styles | `src/app/globals.css` |
| Planning docs | `plan/` |
| Reference docs | `docs/` |
