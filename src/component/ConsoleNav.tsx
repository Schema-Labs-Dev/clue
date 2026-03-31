'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { useAppAuth } from '@/lib/auth/context';
import {
  getPrimaryWallet,
  getUserDisplayName,
  getUserInitials,
  truncateAddress,
} from '@/lib/auth/helpers';

const NAV_ITEMS = [
  {
    label: 'Dashboard',
    href: '/console',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <rect x="11" y="2" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <rect x="2" y="11" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <rect x="11" y="11" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    label: 'Portfolio',
    href: '/console/portfolio',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 15L6 9L10 12L14 6L18 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 18H18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'My Assets',
    href: '/console/assets',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 2L17 5.5V14.5L10 18L3 14.5V5.5L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M10 10L17 5.5M10 10V18M10 10L3 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Verification',
    href: '/console/kyc',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 2L3 6V10C3 14.97 6.11 19.64 10 21C13.89 19.64 17 14.97 17 10V6L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M7 10L9.5 12.5L13.5 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Activity',
    href: '/console/activity',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 6V10L13 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Create Asset',
    href: '/console/create',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 6V14M6 10H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Marketplace',
    href: '/marketplace',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 4H18V7L16 9V16C16 16.5523 15.5523 17 15 17H5C4.44772 17 4 16.5523 4 16V9L2 7V4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M8 12H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
];

interface ConsoleNavProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export default function ConsoleNav({ mobileOpen, onClose }: ConsoleNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAppAuth();
  const [userPopoverOpen, setUserPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const primaryWallet = getPrimaryWallet(user);
  const accountLabel = getUserDisplayName(user);

  const isActive = (href: string) => {
    if (href === '/console') return pathname === '/console';
    return pathname.startsWith(href);
  };

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setUserPopoverOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static top-0 left-0 h-full w-[260px] bg-black flex flex-col z-50 transition-transform duration-300 md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-6 py-6 border-b border-white/10">
          <Link href="/console"><img src="/white-logo.svg" alt="Clue" className="h-6" /></Link>
          <button
            onClick={onClose}
            className="md:hidden text-white/60 hover:text-white transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 flex flex-col gap-1 px-3 py-4">
          <p className="px-3 pb-2 text-white/30 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-widest">
            Main
          </p>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-[family-name:var(--font-google-sans)] text-sm transition-all ${
                isActive(item.href)
                  ? 'bg-white/15 text-white font-medium'
                  : 'text-white/50 hover:text-white/80 hover:bg-white/5'
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Bottom section with user popover */}
        <div className="px-4 py-4 border-t border-white/10 relative" ref={popoverRef}>
          {/* Upward popover */}
          {userPopoverOpen && (
            <div className="absolute bottom-full left-3 right-3 mb-2 bg-white rounded-xl border border-black/10 overflow-hidden z-50">
              <div className="py-1">
                <Link
                  href="#"
                  onClick={() => setUserPopoverOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F8F9FA] transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="1" y="2" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" />
                    <path d="M1 6H15" stroke="currentColor" strokeWidth="1.3" />
                  </svg>
                  <span className="text-black text-sm font-[family-name:var(--font-google-sans)]">Workspaces</span>
                </Link>
                <Link
                  href="#"
                  onClick={() => setUserPopoverOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F8F9FA] transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="6" cy="6" r="3" stroke="currentColor" strokeWidth="1.3" />
                    <circle cx="11" cy="10" r="3" stroke="currentColor" strokeWidth="1.3" />
                    <path d="M9 8C8.2 7.2 7.5 6.8 6.5 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                  <span className="text-black text-sm font-[family-name:var(--font-google-sans)]">Teams</span>
                </Link>
                <Link
                  href="/console/settings"
                  onClick={() => setUserPopoverOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F8F9FA] transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.3" />
                    <path d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.05 3.05L4.1 4.1M11.9 11.9L12.95 12.95M12.95 3.05L11.9 4.1M4.1 11.9L3.05 12.95" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                  <span className="text-black text-sm font-[family-name:var(--font-google-sans)]">Settings</span>
                </Link>
                <Link
                  href="/console/kyc"
                  onClick={() => setUserPopoverOpen(false)}
                  className="flex items-center justify-between px-4 py-2.5 hover:bg-[#F8F9FA] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 1.5L3 4V7C3 10.87 5.11 14.44 8 15.5C10.89 14.44 13 10.87 13 7V4L8 1.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                      <path d="M6 8L7.5 9.5L10.5 6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="text-black text-sm font-[family-name:var(--font-google-sans)]">KYC Verification</span>
                  </div>
                  <span className="text-[10px] font-medium font-[family-name:var(--font-google-sans)] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                    Pending
                  </span>
                </Link>
                <div className="border-t border-black/10 my-1" />
                <button
                  onClick={() => {
                    setUserPopoverOpen(false);
                    void logout().then(() => {
                      router.replace('/login');
                    });
                  }}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 transition-colors w-full text-left"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M6 2H3.5C2.67 2 2 2.67 2 3.5V12.5C2 13.33 2.67 14 3.5 14H6" stroke="#EF4444" strokeWidth="1.3" strokeLinecap="round" />
                    <path d="M11 11L14 8L11 5" stroke="#EF4444" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M6 8H14" stroke="#EF4444" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                  <span className="text-red-500 text-sm font-[family-name:var(--font-google-sans)]">Sign Out</span>
                </button>
              </div>
            </div>
          )}

          <button
            onClick={() => setUserPopoverOpen(!userPopoverOpen)}
            className="flex items-center gap-3 px-2 w-full rounded-xl hover:bg-white/5 transition-colors py-1"
          >
            <div className="w-9 h-9 rounded-full bg-[#6E98FB] flex items-center justify-center">
              <span className="text-white font-[family-name:var(--font-google-sans)] text-xs font-medium">
                {getUserInitials(user)}
              </span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-white font-[family-name:var(--font-google-sans)] text-sm font-medium truncate">
                {accountLabel}
              </p>
              <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-[10px]">
                {primaryWallet
                  ? `${truncateAddress(primaryWallet.address)} · BNB Testnet`
                  : 'Embedded wallet provisioning'}
              </p>
            </div>
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className={`text-white/40 transition-transform ${userPopoverOpen ? 'rotate-180' : ''}`}
            >
              <path d="M4 10L8 6L12 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </aside>
    </>
  );
}
