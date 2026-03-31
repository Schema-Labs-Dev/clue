import {
  AccordionComponent,
} from '@/component/AccordionComponent';
import ContactForm from '@/component/ContactForm';
import HeroBackground from '@/component/HeroBackground';
import LaunchAppLink from '@/component/LaunchAppLink';
import Link from 'next/link';
import ScrollReveal from '@/component/ScrollReveal';
import {
  landingFaqs,
  landingFeatureCards,
  landingTrustCards,
  landingComplianceSteps,
} from '@/lib/mockData';

/* ------------------------------------------------------------------ */
/* Inline SVG icon helper for feature cards                            */
/* ------------------------------------------------------------------ */
function FeatureIcon({type}: {type: string}) {
  const color = '#6E98FB';
  switch (type) {
    case 'boxes':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z" />
          <path d="M7 16.5l-4.74-2.85" />
          <path d="M7 16.5l5-3" />
          <path d="M7 16.5v5.17" />
          <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z" />
          <path d="M17 16.5l-5-3" />
          <path d="M17 16.5l4.74-2.85" />
          <path d="M17 16.5v5.17" />
          <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z" />
          <path d="M12 8L7.26 5.15" />
          <path d="M12 8l4.74-2.85" />
          <path d="M12 13.5V8" />
        </svg>
      );
    case 'repeat':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m17 2 4 4-4 4" />
          <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
          <path d="m7 22-4-4 4-4" />
          <path d="M21 13v1a4 4 0 0 1-4 4H3" />
        </svg>
      );
    case 'users':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'trending-up':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Arrow Up Right SVG                                                  */
/* ------------------------------------------------------------------ */
function ArrowUpRight({color = '#000', size = 14}: {color?: string; size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 10.5L10.5 3.5M10.5 3.5H4.5M10.5 3.5V9.5" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Trust card icon helper                                              */
/* ------------------------------------------------------------------ */
function TrustIcon({type}: {type: string}) {
  const color = '#6E98FB';
  switch (type) {
    case 'badge-check':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'scan-search':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" /><path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" />
          <circle cx="12" cy="12" r="3" /><path d="m16 16-1.9-1.9" />
        </svg>
      );
    case 'shield-check':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'check-check':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 6 7 17l-5-5" /><path d="m22 10-7.5 7.5L13 16" />
        </svg>
      );
    default:
      return null;
  }
}

export default function Home() {
  return (
    <div>
      {/* ============================================================ */}
      {/* 1. Hero Section                                               */}
      {/* ============================================================ */}
      <div data-navbar-theme="dark" className="relative w-full min-h-screen overflow-hidden">
        <HeroBackground />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 to-black/40" />
        <div className="relative flex w-full justify-center items-center pt-[140px] md:pt-[195px] pb-[40px] md:pb-[60px] px-6">
          <div className="flex max-w-[940px] flex-col justify-center items-center gap-6">
            <h1 className="text-white text-center font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-[64px] tracking-[-0.02em] leading-[100%]">
              The Operating System for Shared Ownership
            </h1>
            <p className="max-w-[600px] text-white/80 text-center font-[family-name:var(--font-google-sans)] text-base md:text-[20px] leading-[1.5]">
              Clue helps teams structure and manage shared ownership of real-world assets — property, businesses, and investment deals with automated on-chain payouts on BNB Chain. Not just another RWA project. It&apos;s the infrastructure behind them.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
              <LaunchAppLink
                hrefIfAuthenticated="/console"
                next="/console"
                className="flex items-center gap-2 px-4 py-3 rounded-[10px] bg-black text-white"
              >
                <span className="font-[family-name:var(--font-google-sans)] text-sm font-medium">
                  Launch App
                </span>
                <ArrowUpRight color="#fff" />
              </LaunchAppLink>
              <Link
                href="/marketplace"
                className="flex items-center gap-2 px-4 py-3 rounded-[10px] bg-white text-black"
              >
                <span className="font-[family-name:var(--font-google-sans)] text-sm font-medium">
                  Marketplace
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. Beyond Tokenized Real Estate                               */}
      {/* ============================================================ */}
      <div id="about" data-navbar-theme="light" className="bg-white py-6 md:py-[24px] md:pb-[120px]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-[116px]">
          <div className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
            <ScrollReveal className="flex flex-col items-start gap-6 max-w-[600px]">
              <p className="font-[family-name:var(--font-google-sans)] text-base text-black/50">About Us</p>
              <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black">
                Beyond Tokenized Real Estate
              </h2>
              <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-black/70">
                Clue is more than property. It is infrastructure for any shared asset — businesses, investment deals, rental properties, and anything else that generates value. Create an asset, define ownership splits, and let smart contracts handle the rest. One asset equals one token ID, with multiple owners and automated payouts.
              </p>
              <LaunchAppLink
                hrefIfAuthenticated="/marketplace"
                next="/marketplace"
                className="flex items-center gap-2 px-4 py-3 rounded-[10px] bg-black text-white"
              >
                <span className="font-[family-name:var(--font-google-sans)] text-sm font-medium">
                  Explore Assets
                </span>
                <ArrowUpRight color="#fff" />
              </LaunchAppLink>
            </ScrollReveal>
            <ScrollReveal delay={200} className="w-full max-w-[448px] flex items-center justify-center">
              <img src="/clue-animated-icon-logo.gif" alt="Clue" className="w-[300px] md:w-[400px] h-auto" />
            </ScrollReveal>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 3. How It Works                                               */}
      {/* ============================================================ */}
      <div id="how-it-works" data-navbar-theme="light" className="bg-[#F9F9F9] py-[60px] md:py-[120px]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-[116px]">
          {/* Header */}
          <ScrollReveal className="flex flex-col items-center gap-6 mb-12 md:mb-16">
            <p className="font-[family-name:var(--font-google-sans)] text-base text-black/50">How it Works</p>
            <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black text-center max-w-[700px]">
              This Is How Clue Turns Work Into Ownership
            </h2>
            <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-black/60 text-center max-w-[600px]">
              Create an asset. Define ownership. Get paid automatically. Clue combines a team workspace with ERC-1155 smart contracts and an automated payout engine — like Notion + cap table + smart contracts.
            </p>
          </ScrollReveal>

          {/* Dashboard screenshot - cut in half, bleeds into next section */}
          <ScrollReveal delay={200} className="max-w-[976px] mx-auto relative mb-[-60px] md:mb-[-120px] z-0 overflow-hidden max-h-[280px] md:max-h-[500px]">
            <img src="/how-it-works.png" className="w-full rounded-t-[16px] md:rounded-t-[20px]" alt="How Clue Works" />
          </ScrollReveal>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 4. Why Shared Ownership Needs an OS                           */}
      {/* ============================================================ */}
      <div data-navbar-theme="light" className="bg-white pt-[100px] md:pt-[180px] pb-[60px] md:pb-[120px] relative z-10">
        <div className="max-w-[1280px] mx-auto px-6 md:px-[116px]">
          <div className="flex flex-col md:flex-row items-start gap-10 md:gap-16">
            {/* Left text */}
            <ScrollReveal className="flex flex-col items-start gap-6 md:max-w-[440px]">
              <p className="font-[family-name:var(--font-google-sans)] text-base text-black/50">Clue&apos;s Approach</p>
              <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black">
                Why Shared Ownership Needs an OS
              </h2>
              <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-black/70">
                Traditional co-ownership is messy — spreadsheets, legal fees, trust issues, manual payouts. Clue replaces all of that with a single platform where assets are tokenized, ownership is transparent, and payouts are automatic. Built on BNB Chain for speed and low fees.
              </p>
            </ScrollReveal>

            {/* Right feature cards */}
            <ScrollReveal delay={200} className="flex-1 flex flex-col gap-4">
              {landingFeatureCards.map((card, i) => (
                <div key={i} className="bg-[#FAFAFA] rounded-[16px] p-6 flex flex-col gap-3">
                  <FeatureIcon type={card.iconType} />
                  <p className="font-[family-name:var(--font-google-sans)] text-base font-medium text-black">
                    {card.title}. <span className="font-normal text-black/60">{card.description}</span>
                  </p>
                </div>
              ))}
            </ScrollReveal>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 5. Powered by BUSD on BNB Chain                               */}
      {/* ============================================================ */}
      <div
        data-navbar-theme="dark"
        className="py-16 relative overflow-hidden border-t border-[#262626]"
        style={{
          backgroundColor: '#000',
          backgroundImage: 'url("/rings-illustration.svg")',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right center',
          backgroundSize: 'auto 100%',
        }}
      >
        <ScrollReveal className="max-w-[1280px] mx-auto px-6 md:px-[116px] relative z-10">
          <div className="max-w-[600px]">
            <p className="font-[family-name:var(--font-google-sans)] text-base text-white/50 mb-4">Learn More</p>
            <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-white mb-6">
              Powered by BUSD on BNB Chain
            </h2>
            <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-white/60 mb-8">
              All transactions on Clue are settled in BUSD — a fully regulated, 1:1 USD-backed stablecoin on BNB Chain. No volatility risk. Asset shares are represented as ERC-1155 tokens — each asset gets a unique token ID with fractional shares distributed to owners. Invest with crypto or card, receive payouts in BUSD instantly.
            </p>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <a href="#" className="flex items-center gap-2 px-4 py-3 rounded-[10px] bg-white/[0.03] border border-white/20 backdrop-blur-[12px] text-white">
                <span className="font-[family-name:var(--font-google-sans)] text-sm font-medium">Learn about BUSD</span>
              </a>
              <Link href="/marketplace" className="flex items-center gap-2 px-4 py-3 rounded-[10px] bg-white text-black">
                <span className="font-[family-name:var(--font-google-sans)] text-sm font-medium">Marketplace</span>
                <ArrowUpRight color="#000" />
              </Link>
            </div>
            <a href="#" className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-sm underline">
              Read the Docs
            </a>
          </div>
        </ScrollReveal>
      </div>

      {/* ============================================================ */}
      {/* 6. Asset Onboarding + Turn Ownership into Profit              */}
      {/* ============================================================ */}
      <div data-navbar-theme="light" className="bg-white py-[60px] md:pb-[120px]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-[116px] flex flex-col gap-[60px]">
          {/* Row 1: Asset Onboarding */}
          <ScrollReveal className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
            {/* Left card */}
            <div className="w-full md:w-1/2 rounded-[16px] overflow-hidden">
              <img src="/asset-onboarding-1.png" alt="Asset Onboarding" className="w-full h-auto rounded-[16px]" />
            </div>

            {/* Right text */}
            <div className="flex flex-col items-start gap-6 md:w-1/2">
              <p className="font-[family-name:var(--font-google-sans)] text-base text-black/50">Clue&apos;s Approach</p>
              <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black">
                Asset Onboarding System
              </h2>
              <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-black/70">
                Clue&apos;s onboarding system lets you register any real-world asset — a rental property, a small business, an investment deal. Upload documents, define ownership structure, assign stakeholders, and mint your ERC-1155 shares. Everything verified, everything on-chain.
              </p>
              <LaunchAppLink
                hrefIfAuthenticated="/console/create"
                next="/console/create"
                className="flex items-center gap-2 px-4 py-3 rounded-[10px] bg-black text-white"
              >
                <span className="font-[family-name:var(--font-google-sans)] text-sm font-medium">Create an Asset</span>
                <ArrowUpRight color="#fff" />
              </LaunchAppLink>
            </div>
          </ScrollReveal>

          {/* Row 2: Turn Ownership into Profit */}
          <ScrollReveal className="flex flex-col md:flex-row-reverse items-center gap-10 md:gap-16">
            {/* Right card */}
            <div className="w-full md:w-1/2 rounded-[16px] overflow-hidden">
              <img src="/asset-onboarding-2.png" alt="Marketplace" className="w-full h-auto rounded-[16px]" />
            </div>

            {/* Left text */}
            <div className="flex flex-col items-start gap-6 md:w-1/2">
              <p className="font-[family-name:var(--font-google-sans)] text-base text-black/50">Trade With Ease</p>
              <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black">
                Turn Ownership into Profit
              </h2>
              <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-black/70">
                The Clue Marketplace lets you buy and sell shares of real-world assets. Invested in a property that&apos;s grown in value? List your shares. Looking for new opportunities? Browse assets, check yields, and buy in. Real liquidity for real assets.
              </p>
              <Link href="/marketplace" className="flex items-center gap-2 px-4 py-3 rounded-[10px] bg-black text-white">
                <span className="font-[family-name:var(--font-google-sans)] text-sm font-medium">Explore Marketplace</span>
                <ArrowUpRight color="#fff" />
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 7. Trust Built Into Every Layer                                */}
      {/* ============================================================ */}
      <div data-navbar-theme="light" className="bg-[#F9F9F9] pt-[60px] md:pt-[120px] pb-[60px] md:pb-[120px]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-[116px]">
          {/* Header */}
          <ScrollReveal className="flex flex-col items-center gap-4 mb-8">
            <p className="font-[family-name:var(--font-google-sans)] text-base text-black/50">Why use Clue?</p>
            <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black text-center">
              We have Trust Built Into Every Layer
            </h2>
          </ScrollReveal>

          {/* Partner logos */}
          <div className="flex items-center justify-center gap-4 md:gap-6 py-10 md:py-16 flex-wrap">
            <img src="/clue-colored-logo.svg" alt="Clue" className="h-9 w-auto" />
            <span className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-lg font-light">x</span>
            <img src="/didit-logo.svg" alt="Didit" className="h-7 md:h-9 w-auto" />
            <span className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-lg font-light">x</span>
            <img src="/0g-logo.png" alt="0G" className="h-7 md:h-9 w-auto" />
          </div>

          {/* Description */}
          <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-black/60 text-center max-w-[700px] mx-auto mb-12">
            Every participant on Clue is protected by Didit&apos;s identity verification, 0G&apos;s decentralized storage, and on-chain compliance enforcement — from KYC to AML screening to immutable audit trails. Your identity stays private. Your assets stay secure.
          </p>

          {/* Trust cards 2x2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-16">
            {landingTrustCards.map((card, i) => (
              <div key={i} className="bg-white border border-black/10 rounded-[20px] p-5 min-h-[210px] flex flex-col gap-4">
                <TrustIcon type={card.iconType} />
                <div>
                  <p className="font-[family-name:var(--font-google-sans)] text-base font-medium text-black">
                    {card.title}.{' '}
                    <span className="font-normal text-black/60">{card.description}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* From Upload to Enforcement */}
          <h3 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black text-center mb-12">
            From Upload to Enforcement
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            {landingComplianceSteps.map((step) => (
              <div key={step.num} className="flex flex-col items-center text-center gap-4">
                <div className="w-[72px] h-[72px] bg-black/[0.03] rounded-[12px] flex items-center justify-center">
                  <span className="font-[family-name:var(--font-bricolage)] text-[36px] font-medium text-[#6E98FB]">{step.num}</span>
                </div>
                <p className="font-[family-name:var(--font-google-sans)] text-base font-bold text-black">{step.title}</p>
                <p className="font-[family-name:var(--font-google-sans)] text-sm text-black/50 leading-5">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 8. Built With the Best                                        */}
      {/* ============================================================ */}
      <div data-navbar-theme="light" className="bg-white py-[60px] md:py-[120px]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-[116px]">
          <div className="flex flex-col items-center gap-6 mb-12">
            <p className="font-[family-name:var(--font-google-sans)] text-base text-black/50">Our Arsenal</p>
            <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black text-center">
              Built With the Best
            </h2>
            <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-black/60 text-center max-w-[600px]">
              Clue is built on BNB Chain and integrates with leading Web3 infrastructure. Our partners and integrations ensure security, speed, and seamless user experience from onboarding to payouts.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 max-w-[700px] mx-auto">
            <div className="bg-[#FAFAFA] rounded-[16px] h-[150px] flex items-center justify-center">
              <img src="/privy-logo.svg" alt="Privy" className="h-9 w-auto" />
            </div>
            <div className="bg-[#FAFAFA] rounded-[16px] h-[150px] flex items-center justify-center">
              <img src="/didit-logo.svg" alt="Didit" className="h-9 w-auto" />
            </div>
            <div className="bg-[#FAFAFA] rounded-[16px] h-[150px] flex items-center justify-center">
              <img src="/black-0g-logo.svg" alt="0G" className="h-9 w-auto" />
            </div>
            <div className="bg-[#FAFAFA] rounded-[16px] h-[150px] flex items-center justify-center">
              <img src="/bnb-chain.svg" alt="BNB Chain" className="h-9 w-auto" />
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 9. Want the full picture?                                     */}
      {/* ============================================================ */}
      <div
        data-navbar-theme="dark"
        className="py-16 relative overflow-hidden border-t border-[#262626]"
        style={{
          backgroundColor: '#000',
          backgroundImage: 'url("/rings-illustration.svg")',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right center',
          backgroundSize: 'auto 100%',
        }}
      >
        <ScrollReveal className="max-w-[1280px] mx-auto px-6 md:px-[116px] relative z-10">
          <div className="max-w-[500px]">
            <p className="font-[family-name:var(--font-google-sans)] text-base text-white/50 mb-4">Learn More</p>
            <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-white mb-6">
              Want the full<br />picture?
            </h2>
            <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-white/60 mb-8">
              Download our pitch deck — 10 slides covering the problem, solution, marketplace, tokenomics, roadmap, and live demo.
            </p>
            <a
              href="/clue-pitch-deck.pdf"
              target="_blank"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-[10px] bg-white text-black"
            >
              <span className="font-[family-name:var(--font-google-sans)] text-sm font-medium">Download Pitch Deck</span>
              <ArrowUpRight color="#000" />
            </a>
          </div>
        </ScrollReveal>
      </div>

      {/* ============================================================ */}
      {/* 10. Get in Touch                                              */}
      {/* ============================================================ */}
      <div
        data-navbar-theme="light"
        className="relative py-[60px] md:py-[120px]"
        style={{
          backgroundImage: 'url("/get-in-touch.jpg")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="relative z-10 max-w-[1280px] mx-auto px-6 md:px-[116px]">
          <div className="flex flex-col items-center gap-6 mb-10">
            <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-white text-center">
              Get in Touch
            </h2>
            <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-white/80 text-center max-w-[500px]">
              Have questions about Clue, asset onboarding, or shared ownership? Building something that could use Clue&apos;s infrastructure? Reach out and we&apos;ll get back to you soon.
            </p>
          </div>
          <div className="max-w-[600px] mx-auto bg-white rounded-[24px] p-6">
            <ContactForm />
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 11. FAQs                                                      */}
      {/* ============================================================ */}
      <div id="faqs" data-navbar-theme="light" className="bg-white py-[60px] md:py-[120px]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-[116px]">
          <div className="flex flex-col md:flex-row items-start gap-10 md:gap-16">
            {/* Left */}
            <div className="md:max-w-[400px] shrink-0 flex flex-col gap-4">
              <p className="font-[family-name:var(--font-google-sans)] text-base text-black/50">FAQs</p>
              <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-[32px] md:text-5xl tracking-[-0.04em] leading-[100%] text-black">
                Frequently Asked Questions
              </h2>
              <p className="font-[family-name:var(--font-google-sans)] text-base leading-6 text-black/60">
                Everything you need to know about Clue and shared asset ownership.
              </p>
            </div>

            {/* Right accordion */}
            <div className="flex-1 w-full">
              <AccordionComponent data={landingFaqs} variant="light" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
