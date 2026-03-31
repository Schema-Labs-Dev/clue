import React from 'react';
import Link from 'next/link';

const Footer: React.FC = () => {
  return (
    <footer className="flex flex-col bg-black">
      {/* Top section */}
      <div className="flex max-w-[1280px] w-full mx-auto px-6 md:px-[116px] pt-10 pb-10 flex-col md:flex-row justify-between items-start gap-8">
        <div className="flex flex-col items-start gap-3 max-w-[261px]">
          <img src="/white-logo.svg" alt="Clue" className="h-6 w-auto" />
          <p className="text-white font-[family-name:var(--font-bricolage)] text-lg font-medium leading-[100%] tracking-[-0.02em]">
            The Operating System for Shared Ownership
          </p>
        </div>

        <div className="flex gap-12 md:gap-[100px]">
          <div className="flex flex-col gap-3">
            <p className="text-white font-[family-name:var(--font-google-sans)] text-[13px] font-semibold uppercase tracking-wider mb-1">Essentials</p>
            <Link href="/marketplace" className="text-white font-[family-name:var(--font-google-sans)] text-[13px] font-normal hover:opacity-70 transition-opacity">
              Marketplace
            </Link>
            <Link href="#about" className="text-white font-[family-name:var(--font-google-sans)] text-[13px] font-normal hover:opacity-70 transition-opacity">
              About
            </Link>
            <Link href="#how-it-works" className="text-white font-[family-name:var(--font-google-sans)] text-[13px] font-normal hover:opacity-70 transition-opacity">
              How It Works
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-white font-[family-name:var(--font-google-sans)] text-[13px] font-semibold uppercase tracking-wider mb-1">Resources</p>
            <Link href="/privacy" className="text-white font-[family-name:var(--font-google-sans)] text-[13px] font-normal hover:opacity-70 transition-opacity">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-white font-[family-name:var(--font-google-sans)] text-[13px] font-normal hover:opacity-70 transition-opacity">
              Terms &amp; Service
            </Link>
          </div>
        </div>
      </div>

      {/* Large centered logo */}
      <div className="w-full px-6 md:px-[116px] py-10 md:py-16 flex justify-center">
        <img src="/footer-logo.svg" alt="Clue" className="h-[60px] md:h-[100px] w-auto" />
      </div>

      {/* Copyright bar */}
      <div className="max-w-[1280px] w-full mx-auto px-6 md:px-[116px] pb-10">
        <div className="border-t border-white/10 pt-6 flex flex-col md:flex-row justify-between items-center gap-2">
          <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-normal text-center">
            &copy; 2026 Clue. All rights reserved.
          </p>
          <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-normal text-center">
            Built on BNB Chain
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
