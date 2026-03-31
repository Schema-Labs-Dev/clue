# Clue RWA Platform — Plan Directory

This directory contains the comprehensive product documentation and development plan for the Clue platform. It is designed to serve as the single source of truth for anyone joining the team, evaluating the product, or contributing to development.

## Directory Structure

```
plan/
├── README.md                     ← You are here
├── product-overview.md           ← Vision, problem, solution, users, use cases, competitive landscape
├── architecture.md               ← Full technical architecture and system design
├── backend.md                    ← Backend design: modules, database schema, APIs, jobs, caching
├── web3-stack.md                 ← Web3 technology choices, smart contracts, deployment, security
├── integrations.md               ← All third-party integrations and external services
├── v1-spec.md                    ← V1 (MVP) scope, user flows, UI specs, launch checklist
├── security.md                   ← Security considerations across every layer
└── tasks/
    ├── phase-1-foundation.md     ← Weeks 1–3: Smart contracts, backend scaffolding, auth
    ├── phase-2-core.md           ← Weeks 4–6: Ownership splits, payouts, marketplace, KYC
    ├── phase-3-polish.md         ← Weeks 7–9: Real-time updates, polish, audit, deployment
    └── phase-4-growth.md         ← Post-launch: Fiat on-ramp, governance, mobile, multi-chain
```

## How to Use These Docs

| Audience | Start Here |
|----------|-----------|
| New developer joining the team | `product-overview.md` then `architecture.md` |
| Frontend engineer | `v1-spec.md` for user flows, `architecture.md` for tech stack |
| Backend engineer | `backend.md` for modules/schema, `integrations.md` for external services |
| Smart contract developer | `web3-stack.md` for contracts and deployment |
| Security reviewer | `security.md` for threat model and audit plan |
| Project manager | `tasks/` directory for phased execution plan |
| Investor or stakeholder | `product-overview.md` for vision and competitive landscape |

## Conventions

- All estimates assume a team of 2–3 full-stack engineers and 1 smart contract developer.
- Priority labels: **P0** = must-have for launch, **P1** = important but deferrable, **P2** = nice-to-have.
- Effort estimates use T-shirt sizing: **S** (1–2 days), **M** (3–5 days), **L** (1–2 weeks), **XL** (2+ weeks).
- All blockchain references assume BNB Chain (BSC) as the primary network unless stated otherwise.
