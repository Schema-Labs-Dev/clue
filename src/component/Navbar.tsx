'use client';

import LaunchAppLink from '@/component/LaunchAppLink';
import Link from 'next/link';
import {useState} from 'react';

const navItems = [
  {name: 'About', link: '#about'},
  {name: 'Marketplace', link: '/marketplace'},
  {name: 'How it Works', link: '#how-it-works'},
  {name: 'FAQs', link: '#faqs'},
];

function Navbar({theme = 'dark'}: {theme?: 'dark' | 'light'}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDark = theme === 'dark';

  return (
    <nav
      className={`flex max-w-[1280px] w-full items-center justify-between pl-4 pr-2.5 py-2.5 rounded-[16px] backdrop-blur-[15px] relative transition-colors duration-300 ${
        isDark ? 'bg-black/10' : 'bg-white/70'
      }`}>
      {/* Left: Logo */}
      <Link href="/">
        <img
          src={isDark ? '/white-logo.svg' : '/clue-colored-logo.svg'}
          alt="Clue"
          className="h-6 transition-opacity duration-300"
        />
      </Link>

      {/* Center: nav links — hidden on mobile */}
      <div className="hidden md:flex items-center gap-8">
        {navItems.map((item) => (
          <Link
            key={item.name}
            href={item.link}
            className={`font-[family-name:var(--font-google-sans)] text-sm font-medium leading-normal hover:opacity-80 transition-all duration-300 whitespace-nowrap ${
              isDark ? 'text-white' : 'text-black'
            }`}>
            {item.name}
          </Link>
        ))}
      </div>

      {/* Right: Launch App button (desktop) + hamburger (mobile) */}
      <div className="flex items-center gap-3">
        <LaunchAppLink
          hrefIfAuthenticated="/console"
          next="/console"
          className={`hidden md:flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] transition-colors duration-300 ${
            isDark
              ? 'bg-white hover:bg-white/90'
              : 'bg-black hover:bg-black/90'
          }`}>
          <span className={`font-[family-name:var(--font-google-sans)] text-sm font-medium ${
            isDark ? 'text-black' : 'text-white'
          }`}>
            Launch App
          </span>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke={isDark ? '#000' : '#fff'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 10.5L10.5 3.5M10.5 3.5H4.5M10.5 3.5V9.5" />
          </svg>
        </LaunchAppLink>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className={`md:hidden flex p-2 items-center rounded-lg border transition-colors duration-300 ${
            isDark ? 'border-white/20' : 'border-black/10'
          }`}>
          {isDark ? (
            <img src="/menu.png" className="w-[18px] h-[18px]" alt="Menu" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 mx-2 p-4 rounded-[14px] bg-black/80 backdrop-blur-xl flex flex-col gap-3 md:hidden z-50">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.link}
              onClick={() => setMobileOpen(false)}
              className="text-white font-[family-name:var(--font-google-sans)] text-sm font-medium py-2 hover:opacity-80">
              {item.name}
            </Link>
          ))}
          <LaunchAppLink
            hrefIfAuthenticated="/console"
            next="/console"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center gap-1.5 px-4 py-3 rounded-[10px] bg-white mt-1">
            <span className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">Launch App</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 10.5L10.5 3.5M10.5 3.5H4.5M10.5 3.5V9.5" />
            </svg>
          </LaunchAppLink>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
