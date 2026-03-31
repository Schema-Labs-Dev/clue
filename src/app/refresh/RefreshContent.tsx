'use client';

import {useEffect} from 'react';
import {useRouter, useSearchParams} from 'next/navigation';
import {useAppAuth} from '@/lib/auth/context';
import {buildLoginHref, getAuthRedirectPath} from '@/lib/auth/helpers';

export default function RefreshContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = getAuthRedirectPath(searchParams);
  const {authenticated, ensureSession, ready, status, user} = useAppAuth();

  useEffect(() => {
    if (!ready) return;

    if (!authenticated) {
      router.replace(buildLoginHref(redirectPath));
      return;
    }

    void ensureSession()
      .then(() => router.replace(redirectPath))
      .catch(() => router.replace(buildLoginHref(redirectPath)));
  }, [authenticated, ensureSession, ready, redirectPath, router]);

  return (
    <div className="min-h-screen bg-[#F8F9FA] px-6 py-10 flex items-center justify-center">
      <div className="w-full max-w-[520px] rounded-[28px] border border-black/10 bg-white p-8">
        <span className="inline-flex items-center rounded-full bg-black/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-black/70">
          Restoring Session
        </span>
        <h1 className="mt-5 text-3xl font-semibold text-black font-[family-name:var(--font-bricolage)]">
          Refreshing your Clue session
        </h1>
        <p className="mt-3 text-sm leading-6 text-black/60 font-[family-name:var(--font-google-sans)]">
          Privy is renewing your session cookies so the protected console route
          can continue on the next request.
        </p>
        <p className="mt-5 text-xs uppercase tracking-[0.18em] text-black/35">
          Status: {ready ? (authenticated ? (user ? 'ready' : status) : 'signed out') : 'initializing'}
        </p>
      </div>
    </div>
  );
}
