'use client';

import { Suspense, useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import ConsoleAuthGate from '@/component/ConsoleAuthGate';
import ConsoleNav from '@/component/ConsoleNav';
import { useAppAuth } from '@/lib/auth/context';
import { usePrivy } from '@privy-io/react-auth';
import { getPrimaryWallet, truncateAddress } from '@/lib/auth/helpers';
import { timeAgo } from '@/lib/utils';

const BACKEND = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

interface Notification {
  id: string;
  description: string;
  timestamp: string;
  status: 'completed' | 'pending' | 'info';
}

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAppAuth();
  const { getAccessToken } = usePrivy();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifLoaded, setNotifLoaded] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const primaryWallet = getPrimaryWallet(user);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch notifications (recent activity) when dropdown opens
  const loadNotifications = useCallback(async () => {
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) return;
      const res = await fetch(`${BACKEND}/portfolio/activity`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.slice(0, 6));
        setNotifLoaded(true);
      }
    } catch {
      // silent
    }
  }, [getAccessToken]);

  const handleBellClick = useCallback(() => {
    const opening = !notifOpen;
    setNotifOpen(opening);
    if (opening && !notifLoaded) {
      loadNotifications();
    }
  }, [notifOpen, notifLoaded, loadNotifications]);

  const unreadCount = notifLoaded ? notifications.filter((n) => n.status !== 'info').length : 0;

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center"><span className="text-black/40 font-[family-name:var(--font-google-sans)] text-sm">Loading...</span></div>}>
    <ConsoleAuthGate>
      <div className="fixed inset-0 z-50 flex font-[family-name:var(--font-google-sans)] bg-[#F8F9FA] min-h-screen overflow-hidden">
        {/* Sidebar */}
        <ConsoleNav mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

        {/* Main content area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Top bar */}
          <header className="flex items-center justify-between h-[60px] md:h-[68px] px-4 md:px-8 bg-white border-b border-black/10 shrink-0">
            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden flex items-center justify-center w-9 h-9 rounded-xl bg-black/5 text-black"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M2 4.5H16M2 9H16M2 13.5H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>

            {/* Breadcrumb area */}
            <div className="hidden md:flex items-center gap-2">
              <span className="text-black/30 text-sm">Console</span>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-3">
              {/* Notifications bell */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={handleBellClick}
                  className="relative w-9 h-9 rounded-xl bg-black/5 flex items-center justify-center text-black/60 hover:bg-black/10 transition-colors"
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M13.5 6.75C13.5 5.5576 13.0259 4.41403 12.182 3.56802C11.338 2.72201 10.1935 2.25 9 2.25C7.80653 2.25 6.66193 2.72201 5.81802 3.56802C4.97411 4.41403 4.5 5.5576 4.5 6.75C4.5 12 2.25 13.5 2.25 13.5H15.75C15.75 13.5 13.5 12 13.5 6.75Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M10.2975 15.75C10.1657 15.9773 9.9764 16.166 9.7486 16.2971C9.5208 16.4283 9.2625 16.4973 9 16.4973C8.7375 16.4973 8.4792 16.4283 8.2514 16.2971C8.0236 16.166 7.8343 15.9773 7.7025 15.75" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {(!notifLoaded || unreadCount > 0) && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
                  )}
                </button>

                {/* Notification popover */}
                {notifOpen && (
                  <div className="absolute right-0 top-full mt-2 w-[340px] bg-white rounded-xl border border-black/10 overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-black/10">
                      <p className="text-black text-sm font-semibold">Notifications</p>
                    </div>
                    <div className="max-h-[320px] overflow-y-auto">
                      {!notifLoaded ? (
                        <div className="px-4 py-6 text-center">
                          <p className="text-black/30 text-xs">Loading…</p>
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <p className="text-black/30 text-xs">No notifications yet</p>
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className="px-4 py-3 border-b border-black/10 hover:bg-[#F8F9FA] transition-colors cursor-pointer"
                          >
                            <div className="flex items-start gap-3">
                              {n.status !== 'info' ? (
                                <span className="mt-1.5 w-2 h-2 rounded-full bg-black shrink-0" />
                              ) : (
                                <span className="mt-1.5 w-2 h-2 shrink-0" />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-black text-sm leading-snug">{n.description}</p>
                                <p className="text-black/40 text-xs mt-1">{timeAgo(n.timestamp)}</p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="px-4 py-2.5 border-t border-black/10">
                      <Link
                        href="/console/activity"
                        onClick={() => setNotifOpen(false)}
                        className="text-black/60 text-xs font-medium hover:text-black transition-colors w-full text-center block"
                      >
                        View all notifications
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Wallet chip */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/5">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-black text-xs font-medium font-mono">
                  {primaryWallet
                    ? truncateAddress(primaryWallet.address)
                    : 'Wallet pending'}
                </span>
              </div>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-6 md:py-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </ConsoleAuthGate>
    </Suspense>
  );
}
