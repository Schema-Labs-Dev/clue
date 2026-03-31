'use client';

import {useLogin} from '@privy-io/react-auth';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {useEffect, useState, useTransition} from 'react';
import {useAppAuth} from '@/lib/auth/context';
import {
  getAuthRedirectPath,
  parseAuthError,
} from '@/lib/auth/helpers';

export default function AuthScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = getAuthRedirectPath(searchParams);

  const {authenticated, ensureSession, ready} = useAppAuth();

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const busy = isPending || !ready;

  const {login} = useLogin({
    onComplete: () => {
      startTransition(() => {
        void completeAuthentication();
      });
    },
    onError: (authError) => {
      setFeedback(null);
      const msg = parseAuthError(authError);
      if (msg) {
        setError(msg);
      } else {
        setError(null);
      }
    },
  });

  async function completeAuthentication() {
    setError(null);
    setFeedback('Setting up your workspace...');

    try {
      await ensureSession();
      router.replace(redirectPath);
    } catch (authError) {
      setFeedback(null);
      const msg = parseAuthError(authError);
      if (msg) {
        setError(msg);
      }
    }
  }

  function openPrivyModal(loginMethods?: Array<'wallet' | 'google' | 'email'>) {
    setError(null);
    setFeedback(null);

    if (!ready) {
      setFeedback('Initializing... please wait.');
      return;
    }

    try {
      login({
        loginMethods: loginMethods ?? ['wallet', 'google', 'email'],
      });
    } catch {
      setError('Could not open authentication. Please refresh the page and try again.');
    }
  }

  useEffect(() => {
    if (!ready || !authenticated) return;
    void ensureSession()
      .then(() => router.replace(redirectPath))
      .catch(() => {});
  }, [authenticated, ensureSession, ready, redirectPath, router]);

  return (
    <div className="min-h-screen flex">
      {/* Left: hero panel */}
      <div className="hidden lg:flex relative w-[55%] overflow-hidden">
        <img
          src="/bg.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 to-black/40" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Link href="/">
            <img src="/white-logo.svg" alt="Clue" className="h-7" />
          </Link>

          <div className="max-w-[480px]">
            <h1 className="text-white font-[family-name:var(--font-bricolage)] text-[40px] font-medium leading-[1.1] tracking-[-0.02em]">
              The Operating System for Shared Ownership
            </h1>
            <p className="text-white/60 font-[family-name:var(--font-google-sans)] text-base mt-5 leading-relaxed">
              Tokenize real-world assets, define ownership splits, and receive
              automated payouts — all on BNB Chain.
            </p>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[10px] bg-white/10 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2L3 7v5c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-[family-name:var(--font-google-sans)] text-sm font-medium">On-Chain KYC</p>
                <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-xs">Verified & enforced</p>
              </div>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[10px] bg-white/10 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" />
                </svg>
              </div>
              <div>
                <p className="text-white font-[family-name:var(--font-google-sans)] text-sm font-medium">Auto Payouts</p>
                <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-xs">BUSD settlements</p>
              </div>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[10px] bg-white/10 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z" />
                  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z" />
                  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-[family-name:var(--font-google-sans)] text-sm font-medium">ERC-1155</p>
                <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-xs">Fractional shares</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: auth form */}
      <div className="flex-1 bg-white flex items-center justify-center px-6 py-10 min-h-screen">
        <div className="w-full max-w-[420px]">
          {/* Mobile logo */}
          <Link href="/" className="lg:hidden block mb-10">
            <img src="/clue-colored-logo.svg" alt="Clue" className="h-8" />
          </Link>

          <div>
            <h2 className="text-black font-[family-name:var(--font-bricolage)] text-[28px] font-medium leading-tight tracking-[-0.02em]">
              Get started
            </h2>
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm mt-2">
              Sign in or create an account to access your console, portfolio, and assets.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={() => openPrivyModal()}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-black px-5 py-4 text-white font-[family-name:var(--font-google-sans)] text-sm font-medium transition-colors hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-50">
              Continue
            </button>

            <button
              type="button"
              onClick={() => openPrivyModal(['wallet'])}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-black/10 bg-white px-5 py-4 text-black font-[family-name:var(--font-google-sans)] text-sm font-medium transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
              </svg>
              Connect Wallet
            </button>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <div className="flex-1 h-px bg-black/10" />
            <span className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-black/10" />
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => openPrivyModal(['google'])}
              disabled={busy}
              className="flex-1 flex items-center justify-center gap-2 rounded-[10px] border border-black/10 px-4 py-3.5 text-black font-[family-name:var(--font-google-sans)] text-sm font-medium transition-colors hover:bg-black/5 disabled:opacity-50">
              <img src="/google-icon.svg" alt="" className="w-4 h-4" />
              Google
            </button>
            <button
              type="button"
              onClick={() => openPrivyModal(['email'])}
              disabled={busy}
              className="flex-1 flex items-center justify-center gap-2 rounded-[10px] border border-black/10 px-4 py-3.5 text-black font-[family-name:var(--font-google-sans)] text-sm font-medium transition-colors hover:bg-black/5 disabled:opacity-50">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              Email
            </button>
          </div>

          {feedback && (
            <div className="mt-5 rounded-[10px] border border-black/10 bg-black/[0.03] px-4 py-3 text-sm text-black/60 font-[family-name:var(--font-google-sans)]">
              {feedback}
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 font-[family-name:var(--font-google-sans)]">
              <p className="text-red-600 text-sm">{error}</p>
              <button
                onClick={() => setError(null)}
                className="text-red-400 text-xs mt-1 hover:text-red-500 underline">
                Dismiss
              </button>
            </div>
          )}

          <p className="mt-10 text-black/25 font-[family-name:var(--font-google-sans)] text-[11px] text-center leading-relaxed">
            By continuing, you agree to Clue&apos;s Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
