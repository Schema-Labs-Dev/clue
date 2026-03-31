'use client';

import Link from 'next/link';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {useEffect, useMemo} from 'react';
import {useAppAuth} from '@/lib/auth/context';
import {buildLoginHref} from '@/lib/auth/helpers';

export default function ConsoleAuthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {authenticated, ensureSession, error, ready, status, user} =
    useAppAuth();

  const nextPath = useMemo(() => {
    const search = searchParams.toString();
    return search ? `${pathname}?${search}` : pathname;
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!ready) return;

    if (!authenticated) {
      router.replace(buildLoginHref(nextPath));
      return;
    }

    if (status === 'loading' && !user) {
      void ensureSession().catch(() => undefined);
    }
  }, [authenticated, ensureSession, nextPath, ready, router, status, user]);

  // Loading
  if (!ready || status === 'loading' || status === 'syncing') {
    return (
      <div className="fixed inset-0 z-50 bg-[#F8F9FA] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#223454]/15 border-t-[#223454] rounded-full animate-spin" />
          <p className="text-[#223454]/40 font-['DM_Sans'] text-sm">Loading console...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!authenticated || status === 'anonymous') {
    return (
      <div className="fixed inset-0 z-50 bg-[#F8F9FA] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#223454]/15 border-t-[#223454] rounded-full animate-spin" />
          <p className="text-[#223454]/40 font-['DM_Sans'] text-sm">Redirecting to sign in...</p>
        </div>
      </div>
    );
  }

  // Error
  if (status === 'error') {
    const isFetchError = error?.toLowerCase().includes('fetch') || error?.toLowerCase().includes('network');
    const isTokenError = error?.toLowerCase().includes('token') || error?.toLowerCase().includes('unauthorized');

    let title = 'Sign-in issue';
    let message = error ?? 'Something went wrong. Please try again.';

    if (isFetchError) {
      title = 'Connection issue';
      message = 'Could not connect to the server. Please check your connection and try again.';
    } else if (isTokenError) {
      title = 'Session expired';
      message = 'Your session has expired. Please sign in again.';
    }

    return (
      <div className="fixed inset-0 z-50 bg-[#F8F9FA] flex items-center justify-center px-6">
        <div className="w-full max-w-[400px] bg-white rounded-[20px] border border-black/5 p-8 text-center">
          <div className="w-10 h-10 rounded-[14px] bg-amber-50 flex items-center justify-center mx-auto mb-5">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M10 2L2 18h16L10 2z" stroke="#F59E0B" strokeWidth="1.5" strokeLinejoin="round"/><path d="M10 8v4M10 14.5v.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </div>
          <h2 className="text-[#223454] font-['DM_Sans'] text-lg font-medium mb-2">{title}</h2>
          <p className="text-[#223454]/50 font-['DM_Sans'] text-sm mb-6 leading-relaxed">{message}</p>
          <div className="flex gap-3">
            <button
              onClick={() => void ensureSession({force: true})}
              className="flex-1 px-5 py-3 rounded-[14px] bg-[#223454] text-white font-['DM_Sans'] text-sm font-medium hover:bg-[#1b2a45] transition-colors">
              Try again
            </button>
            <Link
              href="/login"
              className="flex-1 px-5 py-3 rounded-[14px] border border-black/[0.06] text-[#223454] font-['DM_Sans'] text-sm font-medium hover:bg-[#F8F9FA] transition-colors text-center">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Syncing user
  if (!user) {
    return (
      <div className="fixed inset-0 z-50 bg-[#F8F9FA] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#223454]/15 border-t-[#223454] rounded-full animate-spin" />
          <p className="text-[#223454]/40 font-['DM_Sans'] text-sm">Syncing account...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
