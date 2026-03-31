'use client';

import { usePathname } from 'next/navigation';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/users': 'Users',
  '/assets': 'Assets',
  '/kyc': 'KYC Reviews',
  '/transactions': 'Transactions',
  '/payouts': 'Payouts',
  '/marketplace': 'Marketplace',
  '/settings': 'Settings',
};

export default function TopBar() {
  const pathname = usePathname();
  const title = pageTitles[pathname ?? ''] || 'Dashboard';

  return (
    <header className="h-16 bg-white border-b border-black/[0.06] flex items-center justify-between px-6 lg:px-8 shrink-0 sticky top-0 z-20">
      <div className="lg:ml-0 ml-12">
        <h1 className="text-lg font-semibold text-[#223454]">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        {/* Search (desktop only) */}
        <div className="hidden md:flex items-center relative">
          <svg className="absolute left-3 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search..."
            className="pl-9 pr-4 py-2 w-56 bg-[#F8F9FA] border border-black/[0.06] rounded-[12px] text-sm text-[#223454] placeholder:text-gray-400 focus:outline-none focus:border-[#223454]/20 transition-colors"
          />
        </div>

        {/* Notification bell */}
        <button className="relative w-9 h-9 rounded-[10px] bg-[#F8F9FA] border border-black/[0.06] flex items-center justify-center text-[#223454]/60 hover:text-[#223454] transition-colors">
          <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
          </svg>
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center font-medium">3</span>
        </button>

        {/* Admin avatar */}
        <div className="w-9 h-9 rounded-full bg-[#223454] flex items-center justify-center text-white text-xs font-semibold">
          AD
        </div>
      </div>
    </header>
  );
}
