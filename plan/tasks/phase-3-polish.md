# Phase 3 — Polish & Launch (Weeks 7–9)

## Objective

Prepare the platform for production launch. This phase focuses on real-time updates, notifications, mobile responsiveness, performance optimization, security auditing, testnet deployment, and documentation. By the end of Phase 3, Clue is ready for mainnet deployment and real users.

---

## Task 3.1: Real-Time Updates — WebSocket Server

**Description:** Implement a WebSocket server for pushing real-time events to connected clients. Uses Redis pub/sub for cross-instance fan-out.

**Deliverables:**
- WebSocket gateway in NestJS (using @nestjs/websockets with Socket.IO or ws)
- Redis pub/sub integration for event broadcasting
- Event types: price:update, order:new, order:filled, payout:distributed, activity:new, kyc:status
- Client-side subscription management (subscribe to specific assets)
- Connection authentication (JWT verified on handshake)
- Heartbeat and reconnection logic

**Acceptance Criteria:**
- [ ] Client connects to WebSocket with JWT authentication
- [ ] Client subscribes to specific asset IDs and receives events only for those assets
- [ ] price:update events delivered within 200ms of price change
- [ ] order:new and order:filled events trigger order book refresh on client
- [ ] payout:distributed triggers notification toast on client
- [ ] Connection survives network interruptions (auto-reconnect with exponential backoff)
- [ ] Maximum 3 concurrent connections per user (enforced)
- [ ] Server handles 500 concurrent connections without degradation
- [ ] Connection count and event throughput visible in monitoring

**Priority:** P0
**Effort:** L (1–2 weeks)
**Dependencies:** Phase 2 complete

---

## Task 3.2: Email Notifications

**Description:** Integrate Resend for transactional email delivery. Build React Email templates for all notification types.

**Deliverables:**
- NotificationModule: email service using Resend SDK
- Email templates (React Email): welcome, payout received, order filled, KYC approved, KYC rejected, price alert, security alert
- Notification dispatch queue (Bull) to decouple email sending from business logic
- Email preference management (opt-in/opt-out per notification type)
- Notification record in database for in-app notification feed

**Acceptance Criteria:**
- [ ] Welcome email sent on first wallet connection (if email provided)
- [ ] Payout email sent within 1 minute of distribution confirmation
- [ ] Order filled email sent within 1 minute of trade execution
- [ ] KYC status email sent when verification completes
- [ ] Users can disable specific email types in Settings
- [ ] In-app notification feed shows all notifications (read/unread)
- [ ] Email delivery rate > 98% (monitored via Resend dashboard)
- [ ] All emails render correctly in Gmail, Outlook, Apple Mail
- [ ] Unsubscribe link in every email (CAN-SPAM compliance)

**Priority:** P1
**Effort:** M (3–5 days)
**Dependencies:** Phase 2 complete, Resend API key

---

## Task 3.3: Mobile Responsiveness Audit

**Description:** Systematic review and fix of all pages for mobile viewports. The landing page already has mobile styles; this task ensures the Console, Marketplace, and asset detail pages are equally polished.

**Deliverables:**
- Audit report documenting all mobile issues across all pages
- Fixes for: layout overflow, touch targets (min 44px), font sizes, table scrolling, form usability
- Testing on: iPhone SE (375px), iPhone 14 (390px), Pixel 5 (393px), iPad (768px)
- Screenshot comparison before/after for each page

**Acceptance Criteria:**
- [ ] No horizontal scrolling on any page at 375px width
- [ ] All touch targets at least 44x44px
- [ ] Tables horizontally scrollable with sticky first column
- [ ] Order book readable on mobile (possibly simplified view)
- [ ] Price chart touch-interactive (no hover-only tooltips)
- [ ] Create asset wizard steps are full-width on mobile
- [ ] Portfolio sparklines readable at mobile sizes
- [ ] Navigation (header) collapses to hamburger menu on mobile
- [ ] All text readable without zooming (minimum 14px body text)
- [ ] Wallet connection works on mobile browsers (MetaMask mobile browser, Trust Wallet)

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Phase 2 frontend complete

---

## Task 3.4: Performance Optimization

**Description:** Identify and fix performance bottlenecks across frontend, backend, and database. Achieve target metrics from v1-spec.md.

**Deliverables:**
- Lighthouse audit report for all pages
- Frontend: code splitting, lazy loading, image optimization, prefetching
- Backend: query optimization (N+1 detection), response compression, cache hit rate analysis
- Database: slow query log analysis, index tuning, connection pool optimization
- Load test results (100 concurrent users scenario)

**Acceptance Criteria:**
- [ ] Landing page LCP < 2.0s on 4G (Lighthouse)
- [ ] Marketplace page load < 1.5s
- [ ] API p95 response time < 500ms (non-blockchain endpoints)
- [ ] Redis cache hit rate > 80% for repeated queries
- [ ] No N+1 query patterns (verified with query logging)
- [ ] Images served as WebP with lazy loading and blur placeholders
- [ ] JavaScript bundle size < 300KB (gzipped, excluding node_modules chunks)
- [ ] Load test passes: 100 concurrent users, 0% error rate, p95 < 1s

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Phase 2 complete

---

## Task 3.5: Security Audit — Smart Contracts

**Description:** Prepare contracts for audit, run internal analysis tools, and submit to external auditor.

**Deliverables:**
- Internal audit report from Slither, Mythril, and Echidna
- Fix all high and critical findings from automated tools
- Code freeze on smart contracts
- Submission to external auditor with scope document
- Remediation of audit findings
- Final audit report

**Acceptance Criteria:**
- [ ] Slither: 0 high/critical findings
- [ ] Mythril: 0 high/critical findings
- [ ] Echidna: all invariants hold after 10,000 rounds of fuzzing
- [ ] External auditor engaged with clear scope and timeline
- [ ] All critical and high findings from external audit remediated
- [ ] Medium findings documented with risk acceptance or fix plan
- [ ] Final audit report received and linked from docs

**Priority:** P0
**Effort:** XL (2+ weeks, includes auditor lead time)
**Dependencies:** Phase 1 + Phase 2 contracts finalized

---

## Task 3.6: Security Audit — Backend & Frontend

**Description:** Security review of the backend API and frontend application. Focus on auth, input validation, and data handling.

**Deliverables:**
- Automated security scan (OWASP ZAP or similar)
- Manual review of: auth flow, rate limiting, CORS, CSP, input validation, error handling
- Fix all identified vulnerabilities
- Security headers verified (HSTS, X-Frame-Options, X-Content-Type-Options, CSP)
- Dependency audit (npm audit, Snyk)

**Acceptance Criteria:**
- [ ] OWASP ZAP scan: 0 high/medium findings
- [ ] All security headers present and correctly configured
- [ ] Rate limiting verified: exceeding limit returns 429
- [ ] CORS verified: requests from unauthorized origins rejected
- [ ] JWT: expired tokens rejected, tampered tokens rejected
- [ ] File upload: malicious files rejected (polyglot, oversized, wrong MIME)
- [ ] SQL injection: all Prisma queries parameterized (no raw SQL without parameterization)
- [ ] npm audit: 0 critical/high vulnerabilities
- [ ] Error responses: no stack traces or internal details in production

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** Phase 2 complete

---

## Task 3.7: Testnet Deployment

**Description:** Deploy the complete stack to BSC Testnet for end-to-end testing with the full integration.

**Deliverables:**
- All smart contracts deployed to BSC Testnet and verified on BscScan
- Backend deployed to staging environment (Railway/Render)
- Frontend deployed to Vercel preview environment
- Subgraph deployed and synced on testnet
- Environment variables configured for testnet
- Seed data: 5+ sample assets with different types and configurations

**Acceptance Criteria:**
- [ ] All smart contracts verified on BscScan (testnet)
- [ ] Frontend accessible at staging URL
- [ ] Full user flow works: connect → KYC → create asset → trade → receive payout
- [ ] Testnet faucet instructions documented for QA team
- [ ] Error monitoring (Sentry) connected and receiving events
- [ ] No critical bugs in end-to-end testing
- [ ] Performance acceptable on testnet (accounting for testnet variability)
- [ ] At least 3 complete end-to-end test runs by different team members

**Priority:** P0
**Effort:** M (3–5 days)
**Dependencies:** All Phase 2 tasks + Tasks 3.1–3.6

---

## Task 3.8: Documentation

**Description:** Write developer documentation, API documentation, and user-facing help content.

**Deliverables:**
- API documentation auto-generated from Swagger/OpenAPI (NestJS)
- Smart contract documentation (NatSpec comments + generated docs)
- Deployment runbook: step-by-step for deploying to testnet and mainnet
- Environment setup guide for new developers
- User FAQ (integrated into landing page accordion)
- Architecture decision records (ADRs) for key technical choices

**Acceptance Criteria:**
- [ ] Swagger UI accessible at /api/docs with all endpoints documented
- [ ] Each API endpoint: description, request body schema, response schema, error codes
- [ ] Smart contracts: NatSpec comments on every public function
- [ ] Deployment runbook: a new engineer can deploy from scratch by following it
- [ ] Environment setup: a new engineer can run the project locally within 30 minutes
- [ ] ADRs documented: chain choice, token standard, backend framework, auth approach

**Priority:** P1
**Effort:** M (3–5 days)
**Dependencies:** All features finalized

---

## Task 3.9: Marketing Site Finalization

**Description:** Polish the landing page and ensure it accurately represents V1 features. Add final CTAs, social links, and legal pages.

**Deliverables:**
- Landing page: final copy review, CTA buttons linked to correct routes
- Footer: social links (Twitter/X, Discord, GitHub), legal links
- Terms of Service page
- Privacy Policy page
- Metadata: Open Graph tags, Twitter cards, favicon, site title/description
- Performance: landing page LCP < 1.5s

**Acceptance Criteria:**
- [ ] All CTA buttons link to correct pages (Launch App → /console, Marketplace → /marketplace)
- [ ] Social links open in new tabs
- [ ] Terms of Service and Privacy Policy pages exist and are linked from footer
- [ ] Open Graph tags: title, description, image render correctly when shared on Twitter/Discord
- [ ] Favicon and app icon configured
- [ ] Page title: "Clue — The Operating System for Shared Ownership"
- [ ] No placeholder text or broken images
- [ ] Background image rotation works correctly
- [ ] FAQ accordion answers are accurate for V1 features

**Priority:** P1
**Effort:** S (1–2 days)
**Dependencies:** All features finalized

---

## Task 3.10: End-to-End Testing Suite

**Description:** Build automated end-to-end tests that verify all critical user flows on testnet.

**Deliverables:**
- E2E test framework setup (Playwright or Cypress)
- Test scenarios: onboarding, KYC, create asset, buy shares, sell shares, receive payout
- CI integration: E2E tests run on staging deployment
- Test wallet management (funded testnet wallets for automation)

**Acceptance Criteria:**
- [ ] Wallet connection flow tested (mock wallet provider)
- [ ] Asset creation wizard: all steps complete successfully
- [ ] Marketplace: buy flow completes with correct balances
- [ ] Dashboard: portfolio reflects recent trades
- [ ] KYC flow: document upload and status polling
- [ ] Tests run in CI and pass consistently (< 5% flake rate)
- [ ] Test execution time < 10 minutes for full suite

**Priority:** P1
**Effort:** L (1–2 weeks)
**Dependencies:** Task 3.7 (testnet deployment)

---

## Phase 3 Summary

| Task | Priority | Effort | Dependencies | Owner |
|------|----------|--------|-------------|-------|
| 3.1 WebSocket real-time | P0 | L | Phase 2 | Backend Dev |
| 3.2 Email notifications | P1 | M | Phase 2 | Backend Dev |
| 3.3 Mobile responsiveness | P0 | M | Phase 2 frontend | Frontend Dev |
| 3.4 Performance optimization | P0 | M | Phase 2 | Full-Stack Dev |
| 3.5 Security audit (contracts) | P0 | XL | Contracts finalized | Smart Contract Dev + External |
| 3.6 Security audit (app) | P0 | M | Phase 2 | Full-Stack Dev |
| 3.7 Testnet deployment | P0 | M | Phases 1–2, 3.1–3.6 | DevOps / Full-Stack |
| 3.8 Documentation | P1 | M | Features finalized | Full team |
| 3.9 Marketing site polish | P1 | S | Features finalized | Frontend Dev |
| 3.10 E2E testing suite | P1 | L | 3.7 | QA / Full-Stack Dev |

### Parallel Work Streams

```
Week 7:
  Smart Contract Dev: 3.5 (audit prep — internal tools, code freeze, submit to auditor)
  Backend Dev:        3.1 (WebSocket) + 3.2 (email notifications)
  Frontend Dev:       3.3 (mobile audit) + 3.4 (frontend performance)

Week 8:
  Smart Contract Dev: 3.5 (waiting for audit, fixing findings as they come)
  Backend Dev:        3.4 (backend performance) + 3.6 (security review)
  Frontend Dev:       3.9 (marketing site) + 3.10 (E2E test setup)
  All:                3.7 (testnet deployment)

Week 9:
  Smart Contract Dev: 3.5 (remediation of audit findings)
  Backend Dev:        3.8 (API docs, deployment runbook)
  Frontend Dev:       3.10 (E2E tests) + bug fixes from testing
  All:                Final QA on testnet, go/no-go decision for mainnet
```

### Phase 3 Exit Criteria

- [ ] All P0 features functional and tested on BSC Testnet
- [ ] Smart contract audit: all critical/high findings remediated
- [ ] Application security review: 0 high/medium vulnerabilities
- [ ] Mobile responsive on all target devices
- [ ] Performance targets met (LCP < 2s, API p95 < 500ms)
- [ ] Real-time updates working via WebSocket
- [ ] Email notifications configured and delivering
- [ ] API documentation complete and accessible
- [ ] Deployment runbook tested by a team member who didn't write it
- [ ] Go/no-go decision made for mainnet launch
