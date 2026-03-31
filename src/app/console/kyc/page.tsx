'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/lib/auth/context';
import { getPrimaryWallet } from '@/lib/auth/helpers';

type KycState = 'not_started' | 'loading' | 'redirecting' | 'pending' | 'verified' | 'error';

export default function KycPage() {
  const { user } = useAppAuth();
  const wallet = getPrimaryWallet(user);
  const walletAddress = wallet?.address || '';

  const [state, setState] = useState<KycState>('not_started');
  const [sessionUrl, setSessionUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || '';

  // Check on-chain KYC status + handle Didit callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const callbackStatus = params.get('status');

    async function checkStatus() {
      if (!walletAddress || !apiBase) return;

      try {
        const res = await fetch(`${apiBase}/kyc/status/${walletAddress}`);
        const data = await res.json();
        if (data.verified) {
          setState('verified');
          return true;
        }
      } catch {}
      return false;
    }

    if (callbackStatus === 'complete' || callbackStatus === 'done') {
      // Returning from Didit — check if on-chain status is set yet
      setState('pending');

      // Poll every 5s for up to 60s (webhook → backend → on-chain takes a few seconds)
      let attempts = 0;
      const poll = setInterval(async () => {
        attempts++;
        const verified = await checkStatus();
        if (verified || attempts >= 12) {
          clearInterval(poll);
        }
      }, 5000);

      return () => clearInterval(poll);
    }

    // Normal page load — check if already verified
    checkStatus();
  }, [walletAddress, apiBase]);

  async function startVerification() {
    if (!walletAddress) {
      setError('Please connect your wallet first.');
      return;
    }

    setState('loading');
    setError(null);

    try {
      const res = await fetch('/api/kyc/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.detail || errData?.error || 'Failed to create verification session');
      }

      const data = await res.json();

      if (data.url) {
        setSessionUrl(data.url);
        setState('redirecting');
        window.location.href = data.url;
      } else {
        throw new Error('No verification URL received');
      }
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'Something went wrong');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-black text-2xl font-bold font-[family-name:var(--font-bricolage)]">Identity Verification</h1>
        <p className="text-black/50 text-sm font-[family-name:var(--font-google-sans)] mt-1">
          Verify your identity to trade, earn payouts, and create assets on Clue.
        </p>
      </div>

      {/* Not Started */}
      {state === 'not_started' && (
        <div className="bg-white rounded-[20px] border border-black/10 p-8 md:p-12">
          <div className="max-w-[560px] mx-auto text-center">
            <div className="w-16 h-16 rounded-[20px] bg-black/5 flex items-center justify-center mx-auto mb-6">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2L3 7v5c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5z" strokeLinejoin="round"/><path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <h2 className="text-black font-[family-name:var(--font-bricolage)] text-xl md:text-2xl font-medium mb-3">
              Verify your identity
            </h2>
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm leading-relaxed mb-8">
              To comply with regulations and protect all participants, Clue requires identity verification
              before you can trade or create assets. Your documents are verified by Didit and stored
              encrypted on 0G — no centralized database ever sees your raw data.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 text-left">
              <div className="p-4 rounded-[14px] bg-[#F8F9FA] border border-black/10">
                <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium mb-1">1. Scan your ID</p>
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">Passport, driver&apos;s license, or national ID from 220+ countries</p>
              </div>
              <div className="p-4 rounded-[14px] bg-[#F8F9FA] border border-black/10">
                <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium mb-1">2. Selfie check</p>
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">Quick liveness detection and face match — under 15 seconds</p>
              </div>
              <div className="p-4 rounded-[14px] bg-[#F8F9FA] border border-black/10">
                <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium mb-1">3. AML screening</p>
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">Screened against 1,300+ global watchlists automatically</p>
              </div>
            </div>

            <button
              onClick={startVerification}
              className="px-8 py-4 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-sm font-medium uppercase hover:bg-black/90 transition-colors">
              Start Verification
            </button>

            <p className="text-black/25 font-[family-name:var(--font-google-sans)] text-[11px] mt-6">
              Powered by Didit &middot; Documents encrypted via 0G Storage &middot; KYC status enforced on-chain
            </p>
          </div>
        </div>
      )}

      {/* Loading */}
      {state === 'loading' && (
        <div className="bg-white rounded-[20px] border border-black/10 p-12 text-center">
          <div className="w-10 h-10 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-4" />
          <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">Creating verification session...</p>
        </div>
      )}

      {/* Redirecting */}
      {state === 'redirecting' && (
        <div className="bg-white rounded-[20px] border border-black/10 p-12 text-center">
          <div className="w-10 h-10 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-4" />
          <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium mb-2">Redirecting to Didit verification...</p>
          {sessionUrl && (
            <a href={sessionUrl} className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs underline">
              Click here if not redirected
            </a>
          )}
        </div>
      )}

      {/* Error */}
      {state === 'error' && (
        <div className="bg-white rounded-[20px] border border-black/10 p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" stroke="#EF4444" strokeWidth="1.5"/><path d="M10 6v5M10 13.5v.5" stroke="#EF4444" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </div>
          <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium mb-2">Verification failed</p>
          <p className="text-red-500 font-[family-name:var(--font-google-sans)] text-xs mb-4">{error}</p>
          <button
            onClick={() => { setState('not_started'); setError(null); }}
            className="px-6 py-3 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-sm font-medium">
            Try Again
          </button>
        </div>
      )}

      {/* Pending Review */}
      {state === 'pending' && (
        <div className="space-y-5">
          <div className="bg-white rounded-[20px] border border-black/10 p-6 md:p-8">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-[16px] bg-amber-50 flex items-center justify-center shrink-0">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2" strokeLinecap="round"/></svg>
              </div>
              <div>
                <h2 className="text-black font-[family-name:var(--font-bricolage)] text-lg font-medium">Verification in progress</h2>
                <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm mt-1">
                  Your identity documents are being reviewed. This typically takes under 2 minutes.
                  You&apos;ll receive a notification when complete.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-black/10 p-6">
            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider mb-4">What&apos;s being checked</p>
            <div className="space-y-3">
              {[
                { label: 'Identity verification', desc: 'Document authenticity and data extraction', status: 'checking' },
                { label: 'Liveness detection', desc: 'Confirming you are a real person', status: 'checking' },
                { label: 'Face match', desc: 'Matching selfie to ID photo', status: 'checking' },
                { label: 'AML screening', desc: 'Checking against 1,300+ global watchlists', status: 'checking' },
                { label: 'On-chain registration', desc: 'Writing KYC status to KYCRegistry contract', status: 'waiting' },
              ].map(check => (
                <div key={check.label} className="flex items-center justify-between py-2 border-b border-black/10 last:border-0">
                  <div>
                    <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">{check.label}</p>
                    <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">{check.desc}</p>
                  </div>
                  {check.status === 'checking' ? (
                    <div className="w-4 h-4 border-2 border-amber-300/30 border-t-amber-400 rounded-full animate-spin" />
                  ) : (
                    <span className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs">Waiting</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 px-1">
            <img src="/didit-logo.svg" alt="Didit" className="h-4 w-auto opacity-40" />
            <span className="text-black/25 font-[family-name:var(--font-google-sans)] text-[11px]">Powered by Didit &middot; Documents encrypted via 0G Storage</span>
          </div>
        </div>
      )}

      {/* Verified */}
      {state === 'verified' && (
        <div className="space-y-5">
          <div className="bg-white rounded-[20px] border border-black/10 p-6 md:p-8">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-[16px] bg-emerald-50 flex items-center justify-center shrink-0">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="1.5"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" strokeLinecap="round"/><path d="M22 4L12 14.01l-3-3" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <div>
                <h2 className="text-black font-[family-name:var(--font-bricolage)] text-lg font-medium">Identity verified</h2>
                <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm mt-1">
                  Your identity has been verified and your KYC status is recorded on-chain. You can now trade, earn payouts, and create assets.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-[20px] border border-black/10 p-5">
              <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider mb-3">Verification details</p>
              <div className="space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm">Status</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-xs font-medium font-[family-name:var(--font-google-sans)]">Verified</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm">Wallet</span>
                  <span className="text-black font-[family-name:var(--font-google-sans)] text-sm font-mono">{walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm">Verified on</span>
                  <span className="text-black font-[family-name:var(--font-google-sans)] text-sm">{new Date().toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm">Expires</span>
                  <span className="text-black font-[family-name:var(--font-google-sans)] text-sm">{new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm">On-chain</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-black/5 text-black text-xs font-medium font-[family-name:var(--font-google-sans)]">KYCRegistry</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[20px] border border-black/10 p-5">
              <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider mb-3">What you can do</p>
              <div className="space-y-3">
                <Link href="/marketplace" className="flex items-center gap-3 p-3 rounded-[12px] bg-[#F8F9FA] hover:bg-[#F0F1F3] transition-colors border border-black/10">
                  <span className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">Buy &amp; sell shares</span>
                </Link>
                <Link href="/console/portfolio" className="flex items-center gap-3 p-3 rounded-[12px] bg-[#F8F9FA] hover:bg-[#F0F1F3] transition-colors border border-black/10">
                  <span className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">Receive payouts</span>
                </Link>
                <Link href="/console/create" className="flex items-center gap-3 p-3 rounded-[12px] bg-[#F8F9FA] hover:bg-[#F0F1F3] transition-colors border border-black/10">
                  <span className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">Create assets</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
