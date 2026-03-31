# CLAUDE.md — Instructions for Claude Code

This file contains everything Claude Code needs to work on the Clue project effectively.

---

## Project Overview

**Clue** is an OS for shared ownership of real-world assets on BNB Chain. It lets teams tokenize any asset (property, businesses, investment deals), define ownership splits using ERC-1155, and receive automated payouts when the asset generates income.

- **Framework:** Next.js 16 (App Router) with React 19
- **Styling:** Tailwind CSS v4
- **Language:** TypeScript (strict mode)
- **Path alias:** `@/*` maps to `./src/*`
- **Domain:** useclue.com
- **Repo:** github.com/Schema-Labs-Dev/clue-rwa

---

## Directory Structure

```
src/
  app/                          # App Router pages
    layout.tsx                  # Root layout (ScrollNavbar + Footer)
    page.tsx                    # Landing page
    globals.css                 # Global styles
    marketplace/
      page.tsx                  # Marketplace listing
      [id]/page.tsx             # Asset detail page
    console/
      layout.tsx                # Console layout (sidebar, no global nav/footer)
      page.tsx                  # Console dashboard
      portfolio/page.tsx        # Portfolio view
      create/page.tsx           # Create asset flow
      settings/page.tsx         # Settings page
  component/                    # Shared components (singular, NOT "components/")
    Navbar.tsx                  # Base navbar
    ScrollNavbar.tsx            # Scroll-aware navbar wrapper
    Footer.tsx                  # Site footer
    CustomButton.tsx            # Interactive button component
    AccordionComponent.tsx      # FAQ/expandable sections
    PriceChart.tsx              # SVG price chart (no external libs)
    MiniSparkline.tsx           # Inline SVG sparkline (no external libs)
    OrderBook.tsx               # Order book display
    TradePanel.tsx              # Buy/sell trade panel
    ActivityFeed.tsx            # Transaction activity feed
    StatCard.tsx                # Statistics card
    PortfolioDonut.tsx          # SVG donut chart (no external libs)
    ConsoleNav.tsx              # Console sidebar navigation
    StepIndicator.tsx           # Multi-step form indicator
    Modal.tsx                   # Modal dialog
    SearchBar.tsx               # Search input
    Badge.tsx                   # Status/type badge
  lib/
    mockData.ts                 # Central mock data (types + data)
    utils.ts                    # Formatters (formatCurrency, formatCompact, formatPercent)
public/                         # Static assets (bg images, icons, logos, pitch deck PDF)
docs/                           # Reference documentation
plan/                           # Product planning documents
scripts/                        # Build scripts (PDF generation, logo generation)
```

---

## Design System

### Colors

| Role | Value | Usage |
|------|-------|-------|
| Primary (dark blue) | `#223454` | Hero sections, dark backgrounds |
| Secondary (olive green) | `#5E6651` | Accents, secondary sections |
| White | `#FFFFFF` | Card backgrounds, text on dark |

### Typography

- **Font:** DM Sans (loaded via `next/font/google`, variable `--font-dm-sans`)
- Explicit font styling: `font-['DM_Sans']`
- **Section headings:** `text-[44px]`
- **Card titles:** `text-[20px]`
- **Body text:** `text-base`
- **Secondary text:** `text-sm`

### Border Radius

| Element | Radius |
|---------|--------|
| Buttons | `rounded-[14px]` |
| Cards | `rounded-[20px] md:rounded-[24px]` |
| Section containers | `rounded-[24px] md:rounded-[36px]` |

### Cards

- Light background: `bg-white` with `border border-black/5`
- Dark background: `bg-white/10`
- **NO SHADOWS ANYWHERE** — use subtle borders only

### Responsive Design

- Mobile-first approach
- `md:` breakpoint for desktop layouts
- Stack vertically on mobile, side-by-side on desktop

---

## Conventions

### Component Rules

- All interactive components must use the `'use client'` directive
- Components live in `src/component/` (singular — not `components/`)
- Charts are pure SVG — no external charting libraries (PriceChart, MiniSparkline, PortfolioDonut)

### Data Rules

- All mock data lives centrally in `src/lib/mockData.ts`
- **Never** inline mock data in page files
- Use formatters from `src/lib/utils.ts`: `formatCurrency`, `formatCompact`, `formatPercent`

### Layout Rules

- Landing page uses `ScrollNavbar` + `Footer` from root layout (`src/app/layout.tsx`)
- Console pages use their own layout (`src/app/console/layout.tsx`) with a sidebar
- Console pages must fully cover the global navbar/footer (`z-50`)

### Naming & Branding

- "CLUE" text must always be: uppercase, bold, `tracking-[0.2em]`
- Always match existing card/section patterns when adding new sections

---

## Key Commands

```bash
npm run dev              # Start dev server
npm run build            # Production build
npx vercel --prod --yes  # Deploy to production
git push                 # Push to github.com/Schema-Labs-Dev/clue-rwa
```

---

## Important Rules (Do Not Break)

1. **Never add shadows** (`shadow-sm`, `shadow-md`, etc.) — the user explicitly forbids them
2. **Never use colored icon backgrounds** — use the `matrial.png` icon images or plain SVGs
3. **CLUE branding** must always be uppercase, bold, `tracking-[0.2em]`
4. **Console pages** must fully cover the global navbar/footer with `z-50`
5. **Always match existing patterns** — look at neighboring sections/cards before adding new ones
6. **Keep responsive design** — stack on mobile, side-by-side on desktop
7. **No external charting libraries** — all charts are pure SVG
8. **No inline mock data** — everything goes through `src/lib/mockData.ts`
9. **Global platform** — Clue targets Europe and US markets primarily, NOT Africa-specific. Content, examples, and compliance should reflect global/EU/US context
10. **Repo:** github.com/Schema-Labs-Dev/clue-rwa (NOT the old emmanuel39hanks repo)
11. **`middleware.ts` is DEPRECATED in Next.js 16** — use `proxy.ts` with `export function proxy()`. Do NOT create middleware.ts files. Run `npx @next/codemod@canary middleware-to-proxy .` if migrating.
12. **No $CLUE token** — the platform uses BUSD (stablecoin) for all settlements and payouts

---

## Next.js 16 Specifics

- **Proxy (not middleware):** `src/proxy.ts` replaces `middleware.ts`. Export `proxy()` not `middleware()`. Runs on Node.js runtime (NOT Edge).
- **Auth:** Privy for wallet-based authentication (`@privy-io/react-auth`). Auth context at `src/lib/auth/context.tsx`.
- **`useSearchParams()`** must always be wrapped in `<Suspense>` — Next.js 16 enforces this strictly. Auth pages use `export const dynamic = 'force-dynamic'`.

---

## Web3 Context

- **Chain:** BNB Chain
- **Token standard:** ERC-1155 (one asset = one token ID, multiple shareholders)
- **Settlement currency:** BUSD (stablecoin, 1:1 USD-backed on BNB Chain)
- **Payout engine:** Automated on-chain income distribution to shareholders
- **Auth:** Privy (wallet connection, session management)
- **KYC/Compliance:** Didit (identity verification, AML screening) + 0G (encrypted storage) + KYCRegistry smart contract (on-chain enforcement)
- **Smart contracts:** ClueRWA (ERC-1155), ClueMarketplace, KYCRegistry, MockBUSD — in `smart-contracts/`
- **Backend:** NestJS + Prisma + PostgreSQL — in `backend/`, deployed on Railway

## KYC Architecture (Didit + On-Chain)

The KYC flow is: **Didit verifies off-chain → webhook triggers backend → backend writes to KYCRegistry on-chain → smart contracts enforce**

```
User connects wallet → Backend creates Didit session (vendor_data: wallet address)
→ User completes verification on Didit (ID scan, liveness, face match, AML)
→ Didit webhook hits backend with status: "Approved" + vendor_data: "0xWallet"
→ Backend calls KYCRegistry.setKYCStatus(walletAddress, true, expiry)
→ ClueRWA._update() checks kycRegistry.isValid(from) && kycRegistry.isValid(to) on EVERY transfer
→ Cannot bypass — even direct contract calls revert without KYC
```

**Key principle:** KYC enforcement lives in the smart contract's transfer function, not in the frontend. Calling the contract directly from Etherscan/scripts still requires KYC.

---

## Hackathon Context

- **Event:** RWA Demo Day, anchored by Hong Kong Web3 Festival
- **Deadline:** March 31, 2026
- **Prize pool:** $10,000
- **Judges:** HashKey Capital, web3labs, RWAConnect, waterdripfund, CGVFOF
- **Requirement:** Must be deployed on BNB Chain
