import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public');

function imgToBase64(filename) {
  const filePath = path.join(publicDir, filename);
  if (!fs.existsSync(filePath)) return '';
  const ext = path.extname(filename).slice(1);
  const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'png' ? 'image/png' : 'image/jpeg';
  const data = fs.readFileSync(filePath).toString('base64');
  return `data:${mime};base64,${data}`;
}

const bg = imgToBase64('bg.png');
const bg4 = imgToBase64('bg4.png');
const bg5 = imgToBase64('bg5.png');
const whiteLogo = imgToBase64('white-logo.svg');
const footerLogo = imgToBase64('footer-logo.svg');
const clueColoredLogo = imgToBase64('clue-colored-logo.svg');
const privyLogo = imgToBase64('privy-logo.svg');
const diditLogo = imgToBase64('didit-logo.svg');
const ogLogo = imgToBase64('0g-logo.png');
const bnbChainLogo = imgToBase64('bnb-chain.svg');
const diditLogoWhite = imgToBase64('didit-logo-white.svg');

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;500;600;700&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'DM Sans', sans-serif;
    font-weight: 400;
    color: #000;
    background: white;
  }

  h1, h2, h3, h4 {
    font-family: 'Bricolage Grotesque', sans-serif;
    font-weight: 500;
    letter-spacing: -0.04em;
  }

  .slide {
    width: 1280px;
    height: 720px;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    page-break-inside: avoid;
  }

  .slide:last-child {
    page-break-after: auto;
  }

  .label {
    font-family: 'DM Sans', sans-serif;
    font-size: 13px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.15em;
  }

  .pill {
    display: inline-block;
    border-radius: 10px;
    background: #000;
    color: white;
    padding: 12px 20px;
    font-size: 14px;
    font-weight: 500;
  }

  /* ========== Slide 1: Title ========== */
  .slide-1 {
    background: linear-gradient(0deg, rgba(0,0,0,0.7), rgba(0,0,0,0.4)), url('${bg}');
    background-size: cover;
    background-position: center;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    padding: 80px;
  }
  .slide-1 .logo-img {
    height: 48px;
    margin-bottom: 48px;
  }
  .slide-1 h1 {
    font-size: 56px;
    color: white;
    line-height: 1.1;
    max-width: 900px;
    margin-bottom: 20px;
  }
  .slide-1 p {
    font-family: 'DM Sans', sans-serif;
    font-size: 18px;
    color: rgba(255,255,255,0.8);
    max-width: 680px;
    line-height: 1.6;
  }
  .slide-1 .bottom-pill {
    margin-top: 40px;
    padding: 10px 24px;
    background: rgba(255,255,255,0.15);
    color: white;
    border-radius: 100px;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0.05em;
    backdrop-filter: blur(8px);
  }

  /* ========== Slide 2: Problem ========== */
  .slide-2 {
    background: #000;
    display: flex;
    padding: 80px;
    gap: 60px;
    align-items: center;
  }
  .slide-2 .left { flex: 1; }
  .slide-2 .left .label {
    color: rgba(255,255,255,0.4);
    margin-bottom: 20px;
  }
  .slide-2 .left h2 {
    font-size: 44px;
    color: white;
    line-height: 1.15;
    margin-bottom: 24px;
  }
  .slide-2 .left p {
    font-size: 16px;
    color: rgba(255,255,255,0.55);
    line-height: 1.7;
  }
  .slide-2 .right {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .problem-card {
    background: rgba(255,255,255,0.08);
    border-radius: 16px;
    padding: 22px 26px;
  }
  .problem-card h4 {
    font-size: 16px;
    color: white;
    margin-bottom: 6px;
  }
  .problem-card p {
    font-size: 14px;
    color: rgba(255,255,255,0.5);
    line-height: 1.5;
  }

  /* ========== Slide 3: Solution ========== */
  .slide-3 {
    background: white;
    display: flex;
    padding: 80px;
    gap: 60px;
    align-items: center;
  }
  .slide-3 .left { flex: 1; }
  .slide-3 .left .label {
    color: rgba(0,0,0,0.4);
    margin-bottom: 20px;
  }
  .slide-3 .left h2 {
    font-size: 44px;
    color: #000;
    line-height: 1.15;
    margin-bottom: 20px;
  }
  .slide-3 .left p {
    font-size: 16px;
    color: rgba(0,0,0,0.5);
    line-height: 1.7;
  }
  .slide-3 .right {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .solution-point {
    display: flex;
    gap: 18px;
    align-items: flex-start;
  }
  .solution-point .num {
    width: 36px;
    height: 36px;
    min-width: 36px;
    border-radius: 10px;
    background: #6E98FB;
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Bricolage Grotesque', sans-serif;
    font-size: 15px;
    font-weight: 600;
  }
  .solution-point .text h4 {
    font-size: 16px;
    color: #000;
    margin-bottom: 4px;
  }
  .solution-point .text p {
    font-size: 13px;
    color: rgba(0,0,0,0.5);
    line-height: 1.5;
  }

  /* ========== Slide 4: How It Works ========== */
  .slide-4 {
    background: #F9F9F9;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 80px;
  }
  .slide-4 h2 {
    font-size: 44px;
    color: #000;
    margin-bottom: 56px;
    text-align: center;
  }
  .how-steps {
    display: flex;
    gap: 24px;
    width: 100%;
  }
  .how-step {
    flex: 1;
    border: 1px solid rgba(0,0,0,0.1);
    border-radius: 20px;
    background: white;
    padding: 36px 28px;
    text-align: center;
    position: relative;
  }
  .how-step .step-num {
    font-family: 'Bricolage Grotesque', sans-serif;
    font-size: 48px;
    font-weight: 600;
    color: #6E98FB;
    line-height: 1;
    margin-bottom: 16px;
  }
  .how-step h4 {
    font-size: 18px;
    color: #000;
    margin-bottom: 10px;
  }
  .how-step p {
    font-size: 13px;
    color: rgba(0,0,0,0.5);
    line-height: 1.6;
  }
  .how-arrow {
    position: absolute;
    right: -18px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 22px;
    color: rgba(0,0,0,0.2);
    z-index: 1;
  }

  /* ========== Slide 5: Marketplace ========== */
  .slide-5 {
    background: linear-gradient(0deg, rgba(0,0,0,0.65), rgba(0,0,0,0.4)), url('${bg4}');
    background-size: cover;
    background-position: center;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 80px;
  }
  .slide-5 .label {
    color: rgba(255,255,255,0.4);
    margin-bottom: 20px;
  }
  .slide-5 h2 {
    font-size: 44px;
    color: white;
    line-height: 1.15;
    margin-bottom: 16px;
  }
  .slide-5 .desc {
    font-size: 17px;
    color: rgba(255,255,255,0.65);
    line-height: 1.7;
    max-width: 600px;
    margin-bottom: 48px;
  }
  .market-stats {
    display: flex;
    gap: 24px;
  }
  .market-stat {
    background: rgba(255,255,255,0.1);
    border-radius: 16px;
    padding: 28px 32px;
    flex: 1;
  }
  .market-stat .val {
    font-family: 'Bricolage Grotesque', sans-serif;
    font-size: 28px;
    font-weight: 600;
    color: white;
    margin-bottom: 6px;
  }
  .market-stat .stat-label {
    font-size: 14px;
    color: rgba(255,255,255,0.5);
  }

  /* ========== Slide 6: Technology Stack ========== */
  .slide-6 {
    background: white;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 80px;
    text-align: center;
  }
  .slide-6 .label {
    color: rgba(0,0,0,0.4);
    margin-bottom: 20px;
  }
  .slide-6 h2 {
    font-size: 44px;
    color: #000;
    margin-bottom: 56px;
  }
  .tech-grid {
    display: flex;
    gap: 24px;
    width: 100%;
  }
  .tech-card {
    flex: 1;
    border: 1px solid rgba(0,0,0,0.1);
    border-radius: 20px;
    padding: 36px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .tech-card img {
    height: 36px;
    margin-bottom: 20px;
    object-fit: contain;
  }
  .tech-card h4 {
    font-size: 17px;
    color: #000;
    margin-bottom: 8px;
  }
  .tech-card p {
    font-size: 13px;
    color: rgba(0,0,0,0.5);
    line-height: 1.6;
  }

  /* ========== Slide 7: Compliance & Trust ========== */
  .slide-7 {
    background: #000;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 80px;
  }
  .slide-7 .label {
    color: rgba(255,255,255,0.4);
    margin-bottom: 20px;
  }
  .slide-7 h2 {
    font-size: 44px;
    color: white;
    line-height: 1.15;
    margin-bottom: 32px;
  }
  .partner-row {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 48px;
  }
  .partner-row img {
    height: 28px;
    object-fit: contain;
    opacity: 0.85;
  }
  .partner-row .x-sep {
    font-size: 16px;
    color: rgba(255,255,255,0.25);
    font-weight: 300;
  }
  .trust-grid {
    display: flex;
    gap: 20px;
  }
  .trust-card {
    flex: 1;
    background: rgba(255,255,255,0.06);
    border-radius: 16px;
    padding: 28px;
  }
  .trust-card .icon-circle {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: rgba(110,152,251,0.15);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 14px;
    color: #6E98FB;
    font-size: 18px;
  }
  .trust-card h4 {
    font-size: 15px;
    color: white;
    margin-bottom: 6px;
  }
  .trust-card p {
    font-size: 12px;
    color: rgba(255,255,255,0.45);
    line-height: 1.6;
  }

  /* ========== Slide 8: Settlement ========== */
  .slide-8 {
    background: #0A0A0A;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    padding: 80px;
    position: relative;
  }
  .slide-8::before {
    content: '';
    position: absolute;
    width: 500px;
    height: 500px;
    border-radius: 50%;
    border: 1px solid rgba(110,152,251,0.08);
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
  .slide-8::after {
    content: '';
    position: absolute;
    width: 700px;
    height: 700px;
    border-radius: 50%;
    border: 1px solid rgba(110,152,251,0.04);
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
  .slide-8 .label {
    color: rgba(255,255,255,0.4);
    margin-bottom: 20px;
    position: relative;
    z-index: 1;
  }
  .slide-8 h2 {
    font-size: 44px;
    color: white;
    line-height: 1.15;
    margin-bottom: 16px;
    position: relative;
    z-index: 1;
  }
  .slide-8 .desc {
    font-size: 17px;
    color: rgba(255,255,255,0.55);
    line-height: 1.7;
    max-width: 580px;
    margin-bottom: 48px;
    position: relative;
    z-index: 1;
  }
  .busd-benefits {
    display: flex;
    gap: 20px;
    position: relative;
    z-index: 1;
  }
  .busd-benefit {
    background: rgba(255,255,255,0.06);
    border-radius: 16px;
    padding: 28px 32px;
    flex: 1;
  }
  .busd-benefit .val {
    font-family: 'Bricolage Grotesque', sans-serif;
    font-size: 22px;
    font-weight: 600;
    color: #25B65A;
    margin-bottom: 6px;
  }
  .busd-benefit p {
    font-size: 13px;
    color: rgba(255,255,255,0.5);
    line-height: 1.5;
  }

  /* ========== Slide 9: Roadmap ========== */
  .slide-9 {
    background: white;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 80px;
  }
  .slide-9 .label {
    color: rgba(0,0,0,0.4);
    margin-bottom: 20px;
  }
  .slide-9 h2 {
    font-size: 44px;
    color: #000;
    margin-bottom: 56px;
  }
  .roadmap {
    display: flex;
    gap: 20px;
  }
  .phase {
    flex: 1;
    border-left: 3px solid #6E98FB;
    padding-left: 24px;
  }
  .phase.future {
    border-left-color: rgba(0,0,0,0.1);
  }
  .phase h4 {
    font-size: 14px;
    font-weight: 600;
    color: #000;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 14px;
  }
  .phase ul {
    list-style: none;
    padding: 0;
  }
  .phase li {
    font-size: 13px;
    color: rgba(0,0,0,0.5);
    line-height: 1.9;
    padding-left: 16px;
    position: relative;
  }
  .phase li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 9px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #6E98FB;
  }
  .phase.future li::before {
    background: rgba(0,0,0,0.15);
  }

  /* ========== Slide 10: CTA ========== */
  .slide-10 {
    background: linear-gradient(0deg, rgba(0,0,0,0.7), rgba(0,0,0,0.4)), url('${bg5}');
    background-size: cover;
    background-position: center;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    padding: 80px;
  }
  .slide-10 h2 {
    font-size: 48px;
    color: white;
    line-height: 1.15;
    max-width: 700px;
    margin-bottom: 16px;
  }
  .slide-10 p {
    font-size: 18px;
    color: rgba(255,255,255,0.6);
    margin-bottom: 40px;
    max-width: 520px;
    line-height: 1.6;
  }
  .slide-10 .cta-btn {
    display: inline-block;
    border-radius: 10px;
    background: #fff;
    color: #000;
    padding: 14px 32px;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  .slide-10 .contact-info {
    margin-top: 36px;
    display: flex;
    gap: 32px;
  }
  .slide-10 .contact-info span {
    font-size: 14px;
    color: rgba(255,255,255,0.45);
  }
  .slide-10 .footer-logo-img {
    margin-top: 48px;
    height: 32px;
    opacity: 0.6;
  }
</style>
</head>
<body>

<!-- Slide 1: Title -->
<div class="slide slide-1">
  <img class="logo-img" src="${whiteLogo}" alt="Clue" />
  <h1>The Operating System for Shared Ownership</h1>
  <p>Clue lets teams tokenize real-world assets, define ownership splits using ERC-1155, and receive automated payouts on BNB Chain.</p>
  <div class="bottom-pill">Built on BNB Chain</div>
</div>

<!-- Slide 2: The Problem -->
<div class="slide slide-2">
  <div class="left">
    <div class="label">The Problem</div>
    <h2>Shared Ownership is Broken</h2>
    <p>Co-owning real-world assets today means spreadsheets, legal fees, trust issues, and manual payouts. There is no infrastructure for teams to collectively own, manage, and profit from assets together.</p>
  </div>
  <div class="right">
    <div class="problem-card">
      <h4>No Transparency</h4>
      <p>Ownership records live in email threads and drawers. Disputes are common and costly.</p>
    </div>
    <div class="problem-card">
      <h4>Manual Payouts</h4>
      <p>Someone must calculate splits, collect income, and distribute — every single month.</p>
    </div>
    <div class="problem-card">
      <h4>Illiquid Positions</h4>
      <p>Once you are in, you cannot easily sell your share. Capital gets locked for years.</p>
    </div>
    <div class="problem-card">
      <h4>High Barriers</h4>
      <p>Legal fees, minimum investments, and geographic restrictions keep most people out.</p>
    </div>
  </div>
</div>

<!-- Slide 3: The Solution -->
<div class="slide slide-3">
  <div class="left">
    <div class="label">The Solution</div>
    <h2>Clue Fixes Everything</h2>
    <p>A complete operating system for shared ownership — tokenize any asset, define splits on-chain, and let smart contracts handle the rest. No spreadsheets, no middlemen.</p>
  </div>
  <div class="right">
    <div class="solution-point">
      <div class="num">1</div>
      <div class="text">
        <h4>Create an Asset</h4>
        <p>Register any real-world asset — property, business, or investment deal — in minutes.</p>
      </div>
    </div>
    <div class="solution-point">
      <div class="num">2</div>
      <div class="text">
        <h4>Define Ownership</h4>
        <p>Assign percentages to stakeholders. 40% you, 30% partner, 30% investors.</p>
      </div>
    </div>
    <div class="solution-point">
      <div class="num">3</div>
      <div class="text">
        <h4>Mint Shares (ERC-1155)</h4>
        <p>One asset = one token ID. Multiple owners hold fractional shares on-chain.</p>
      </div>
    </div>
    <div class="solution-point">
      <div class="num">4</div>
      <div class="text">
        <h4>Automated Payouts</h4>
        <p>Income flows in, BUSD payouts distribute automatically based on ownership.</p>
      </div>
    </div>
  </div>
</div>

<!-- Slide 4: How It Works -->
<div class="slide slide-4">
  <h2>How It Works</h2>
  <div class="how-steps">
    <div class="how-step">
      <div class="step-num">01</div>
      <h4>Create Asset</h4>
      <p>Upload documents, property details, and agreements. Everything is verified and stored securely.</p>
      <span class="how-arrow">&rarr;</span>
    </div>
    <div class="how-step">
      <div class="step-num">02</div>
      <h4>Define Ownership</h4>
      <p>Assign stakeholders and define splits. Like a modern cap table, but on-chain and enforceable.</p>
      <span class="how-arrow">&rarr;</span>
    </div>
    <div class="how-step">
      <div class="step-num">03</div>
      <h4>Automated Payouts</h4>
      <p>When the asset generates income, smart contracts distribute BUSD to all shareholders automatically.</p>
    </div>
  </div>
</div>

<!-- Slide 5: Marketplace -->
<div class="slide slide-5">
  <div class="label">Marketplace</div>
  <h2>The Marketplace</h2>
  <div class="desc">Real liquidity for real assets. The Clue Marketplace lets shareholders buy, sell, and trade ownership stakes at any time. No lock-ups, no waiting.</div>
  <div class="market-stats">
    <div class="market-stat">
      <div class="val">P2P Trading</div>
      <div class="stat-label">Buy and sell asset shares directly between users</div>
    </div>
    <div class="market-stat">
      <div class="val">Yield Earning</div>
      <div class="stat-label">Hold shares and earn automated income from asset revenue</div>
    </div>
    <div class="market-stat">
      <div class="val">Instant Liquidity</div>
      <div class="stat-label">Exit positions anytime — no lock-ups or waiting periods</div>
    </div>
  </div>
</div>

<!-- Slide 6: Technology Stack -->
<div class="slide slide-6">
  <div class="label">Technology</div>
  <h2>Built With the Best</h2>
  <div class="tech-grid">
    <div class="tech-card">
      <img src="${privyLogo}" alt="Privy" />
      <h4>Privy</h4>
      <p>Seamless wallet authentication and session management for all users.</p>
    </div>
    <div class="tech-card">
      <img src="${diditLogo}" alt="Didit" />
      <h4>Didit</h4>
      <p>KYC and identity verification with AML screening for regulatory compliance.</p>
    </div>
    <div class="tech-card">
      <img src="${ogLogo}" alt="0G" />
      <h4>0G</h4>
      <p>Encrypted decentralized storage for sensitive identity and compliance documents.</p>
    </div>
    <div class="tech-card">
      <img src="${bnbChainLogo}" alt="BNB Chain" />
      <h4>BNB Chain</h4>
      <p>Low-cost, high-speed blockchain for asset tokenization and settlements.</p>
    </div>
  </div>
</div>

<!-- Slide 7: Compliance & Trust -->
<div class="slide slide-7">
  <div class="label">Compliance</div>
  <h2>Trust Built Into Every Layer</h2>
  <div class="partner-row">
    <img src="${clueColoredLogo}" alt="Clue" style="filter: brightness(10);" />
    <span class="x-sep">&times;</span>
    <img src="${diditLogoWhite}" alt="Didit" />
    <span class="x-sep">&times;</span>
    <img src="${ogLogo}" alt="0G" style="filter: brightness(10);" />
  </div>
  <div class="trust-grid">
    <div class="trust-card">
      <div class="icon-circle">&#9632;</div>
      <h4>KYC Verification</h4>
      <p>Full identity verification via Didit — ID scan, liveness check, face matching.</p>
    </div>
    <div class="trust-card">
      <div class="icon-circle">&#9670;</div>
      <h4>AML Screening</h4>
      <p>Real-time anti-money laundering checks against global sanctions databases.</p>
    </div>
    <div class="trust-card">
      <div class="icon-circle">&#9679;</div>
      <h4>Encrypted Storage</h4>
      <p>Sensitive data stored on 0G with end-to-end encryption. Never on centralized servers.</p>
    </div>
    <div class="trust-card">
      <div class="icon-circle">&#9733;</div>
      <h4>On-Chain Enforcement</h4>
      <p>KYCRegistry contract enforces compliance at the transfer level. No bypasses possible.</p>
    </div>
  </div>
</div>

<!-- Slide 8: Settlement -->
<div class="slide slide-8">
  <div class="label">Settlement</div>
  <h2>Powered by BUSD on BNB Chain</h2>
  <div class="desc">All settlements and payouts use BUSD, a USD-backed stablecoin. No volatility, no surprises — just predictable value flowing to shareholders.</div>
  <div class="busd-benefits">
    <div class="busd-benefit">
      <div class="val">Zero Volatility</div>
      <p>BUSD is pegged 1:1 to USD. Payouts maintain their value.</p>
    </div>
    <div class="busd-benefit">
      <div class="val">Instant Payouts</div>
      <p>Smart contracts distribute income the moment it arrives on-chain.</p>
    </div>
    <div class="busd-benefit">
      <div class="val">Low Fees</div>
      <p>BNB Chain transactions cost fractions of a cent. More value for shareholders.</p>
    </div>
  </div>
</div>

<!-- Slide 9: Roadmap -->
<div class="slide slide-9">
  <div class="label">Roadmap</div>
  <h2>Roadmap</h2>
  <div class="roadmap">
    <div class="phase">
      <h4>Q1 2026 — MVP</h4>
      <ul>
        <li>Core smart contracts (ERC-1155)</li>
        <li>Asset onboarding system</li>
        <li>KYC integration (Didit + 0G)</li>
        <li>BNB Chain hackathon demo</li>
      </ul>
    </div>
    <div class="phase">
      <h4>Q2 2026 — Marketplace</h4>
      <ul>
        <li>Marketplace launch</li>
        <li>Automated payout engine</li>
        <li>Multi-asset support</li>
        <li>Portfolio dashboard</li>
      </ul>
    </div>
    <div class="phase future">
      <h4>Q3 2026 — Expansion</h4>
      <ul>
        <li>EU/US regulatory compliance</li>
        <li>Legal framework partnerships</li>
        <li>API for third-party integrations</li>
        <li>Mobile app</li>
      </ul>
    </div>
    <div class="phase future">
      <h4>Q4 2026 — Governance</h4>
      <ul>
        <li>DAO governance model</li>
        <li>Multi-chain expansion</li>
        <li>Institutional partnerships</li>
        <li>Cross-border asset support</li>
      </ul>
    </div>
  </div>
</div>

<!-- Slide 10: Contact / CTA -->
<div class="slide slide-10">
  <h2>Get in Touch</h2>
  <p>We are building the infrastructure for shared ownership of real-world assets. Let us talk.</p>
  <div class="cta-btn">useclue.com</div>
  <div class="contact-info">
    <span>Built on BNB Chain</span>
    <span>ERC-1155</span>
    <span>BUSD Settlements</span>
  </div>
  <img class="footer-logo-img" src="${footerLogo}" alt="Clue" />
</div>

</body>
</html>`;

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  await page.setContent(html, { waitUntil: 'domcontentloaded' });

  const outputPath = path.join(publicDir, 'clue-pitch-deck.pdf');
  await page.pdf({
    path: outputPath,
    width: '1280px',
    height: '720px',
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });

  console.log(`PDF generated: ${outputPath}`);
  await browser.close();
})();
