'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import StatCard from '@/component/StatCard';
import PriceChart from '@/component/PriceChart';
import MiniSparkline from '@/component/MiniSparkline';
import { useAppAuth } from '@/lib/auth/context';
import { usePrivy } from '@privy-io/react-auth';
import { createPublicClient, http } from 'viem';
import { bscTestnet } from 'viem/chains';
import { CONTRACTS, KYC_REGISTRY_ABI, BNB_TESTNET_RPC, CLUE_RWA_BUY_ABI } from '@/lib/contracts';
import { AUTH_API_BASE_URL } from '@/lib/auth/constants';
import { getPortfolioChartData } from '@/lib/mockData';
import {
  getPrimaryWallet,
  getUserDisplayName,
  truncateAddress,
} from '@/lib/auth/helpers';
import { formatCurrency, timeAgo, generateSparklineData } from '@/lib/utils';

const BACKEND = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

const publicClient = createPublicClient({
  chain: bscTestnet,
  transport: http(BNB_TESTNET_RPC),
});

// ─── Types ──────────────────────────────────────────────────────────────────

interface BackendAsset {
  tokenId: string;
  name: string;
  assetType: string;
  imageUrl: string | null;
  pricePerShare: number;
  totalShares: number;
  sharesToSell: number;
  totalValuation: number;
}

interface HoldingRecord {
  tokenId: string;
  assetName: string;
  assetType: string;
  imageUrl: string | null;
  currentPrice: number;
  totalShares: number;
  avgBuyPrice: number;
  costBasis: number;
}

interface HoldingView {
  tokenId: string;
  assetName: string;
  assetType: string;
  imageUrl: string | null;
  sharesOwned: number;
  currentPrice: number;
  currentValue: number;
  costBasis: number;
  unrealizedPnL: number;
  pendingBusd: number;
  sparklineData: number[];
}

interface Transaction {
  id: string;
  type: 'buy' | 'sell' | 'payout';
  assetName: string;
  tokenId: string;
  shares: number;
  pricePerShare: number;
  total: number;
  timestamp: string;
  status: string;
  txHash: string | null;
}

interface Payout {
  id: string;
  tokenId: string;
  holderAddress: string;
  amount: number;
  txHash: string | null;
  claimedAt: string;
  asset: { name: string } | null;
}

// ─── Skeletons ──────────────────────────────────────────────────────────────

function SkeletonStatCard() {
  return (
    <div className="flex flex-col gap-2 p-4 md:p-5 rounded-[20px] md:rounded-[24px] bg-white border border-black/10 animate-pulse">
      <div className="h-2.5 w-20 bg-black/10 rounded" />
      <div className="h-6 w-28 bg-black/10 rounded" />
      <div className="h-2 w-16 bg-black/5 rounded" />
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-3 py-3.5 border-b border-black/10 animate-pulse">
      <div className="w-9 h-9 rounded-xl bg-black/10 shrink-0" />
      <div className="flex-1 flex flex-col gap-1.5">
        <div className="h-3 w-32 bg-black/10 rounded" />
        <div className="h-2 w-20 bg-black/5 rounded" />
      </div>
      <div className="h-3 w-16 bg-black/10 rounded" />
    </div>
  );
}

function SkeletonSidebarItem() {
  return (
    <div className="flex items-center gap-3 py-2 border-b border-black/10 animate-pulse">
      <div className="w-8 h-8 rounded-xl bg-black/10 shrink-0" />
      <div className="flex-1 flex flex-col gap-1">
        <div className="h-2.5 w-24 bg-black/10 rounded" />
        <div className="h-2 w-16 bg-black/5 rounded" />
      </div>
      <div className="h-3 w-12 bg-black/10 rounded" />
    </div>
  );
}

// ─── Main page ──────────────────────────────────────────────────────────────

export default function ConsoleDashboard() {
  const { user } = useAppAuth();
  const { getAccessToken } = usePrivy();

  // KYC state
  const [kycVerified, setKycVerified] = useState<boolean | null>(null);
  const [kycLoading, setKycLoading] = useState(false);
  const [kycError, setKycError] = useState('');

  // Data state
  const [loading, setLoading] = useState(true);
  const [holdings, setHoldings] = useState<HoldingView[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);

  const primaryWalletAddress = useMemo(() => {
    if (!user?.wallets?.length) return null;
    const w = user.wallets.find((w) => w.isPrimary) ?? user.wallets[0];
    return w?.address ?? null;
  }, [user]);

  // Check on-chain KYC status on load
  useEffect(() => {
    if (!primaryWalletAddress) return;
    publicClient
      .readContract({
        address: CONTRACTS.KYC_REGISTRY,
        abi: KYC_REGISTRY_ABI,
        functionName: 'isVerified',
        args: [primaryWalletAddress as `0x${string}`],
      })
      .then((v) => setKycVerified(v as boolean))
      .catch(() => setKycVerified(false));
  }, [primaryWalletAddress]);

  const handleDevVerify = useCallback(async () => {
    setKycLoading(true);
    setKycError('');
    try {
      const accessToken = await getAccessToken();
      const res = await fetch(`${AUTH_API_BASE_URL}/kyc/dev-verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken ?? ''}` },
      });
      const data = await res.json();
      if (data.success) {
        setKycVerified(true);
      } else {
        setKycError(data.error ?? 'Verification failed');
      }
    } catch (e: any) {
      setKycError(e?.message ?? 'Request failed');
    } finally {
      setKycLoading(false);
    }
  }, [getAccessToken]);

  // ── Load real data ──────────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    if (!primaryWalletAddress) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      const authHeaders: Record<string, string> = accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : {};

      // Fetch in parallel: assets, holdings, transactions, payouts
      const [assetsRes, holdingsRes, txRes, payoutsRes] = await Promise.all([
        fetch(`${BACKEND}/assets`),
        fetch(`${BACKEND}/portfolio/holdings`, {
          headers: authHeaders,
          cache: 'no-store',
        }),
        fetch(`${BACKEND}/portfolio/transactions`, {
          headers: authHeaders,
          cache: 'no-store',
        }),
        fetch(`${BACKEND}/portfolio/payouts`, {
          headers: authHeaders,
          cache: 'no-store',
        }),
      ]);

      const allAssets: BackendAsset[] = assetsRes.ok ? await assetsRes.json() : [];
      const holdingRecords: HoldingRecord[] = holdingsRes.ok ? await holdingsRes.json() : [];
      const txData: Transaction[] = txRes.ok ? await txRes.json() : [];
      const payoutData: Payout[] = payoutsRes.ok ? await payoutsRes.json() : [];

      setTransactions(txData);
      setPayouts(payoutData);

      if (allAssets.length === 0) {
        setHoldings([]);
        setLoading(false);
        return;
      }

      // On-chain balanceOf multicall for all assets
      const balanceResults = await publicClient.multicall({
        contracts: allAssets.map((a) => ({
          address: CONTRACTS.CLUE_RWA as `0x${string}`,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'balanceOf' as const,
          args: [primaryWalletAddress as `0x${string}`, BigInt(a.tokenId)],
        })),
        allowFailure: true,
      });

      // Filter to assets user owns on-chain
      const ownedAssets: { asset: BackendAsset; balance: bigint }[] = [];
      for (let i = 0; i < allAssets.length; i++) {
        const result = balanceResults[i];
        if (result.status === 'success' && (result.result as bigint) > BigInt(0)) {
          ownedAssets.push({ asset: allAssets[i], balance: result.result as bigint });
        }
      }

      // On-chain pendingDividend multicall for owned assets
      let pendingResults: any[] = [];
      if (ownedAssets.length > 0) {
        pendingResults = await publicClient.multicall({
          contracts: ownedAssets.map((o) => ({
            address: CONTRACTS.CLUE_RWA as `0x${string}`,
            abi: CLUE_RWA_BUY_ABI,
            functionName: 'pendingDividend' as const,
            args: [BigInt(o.asset.tokenId), primaryWalletAddress as `0x${string}`],
          })),
          allowFailure: true,
        });
      }

      // Build holding views
      const holdingViews: HoldingView[] = ownedAssets.map((o, i) => {
        const sharesOwned = Number(o.balance);
        const currentPrice = o.asset.pricePerShare;
        const currentValue = sharesOwned * currentPrice;

        // Find cost basis from backend records
        const record = holdingRecords.find((r) => r.tokenId === o.asset.tokenId);
        const costBasis = record?.costBasis ?? currentValue;

        const pendingWei = pendingResults[i]?.status === 'success'
          ? (pendingResults[i].result as bigint)
          : BigInt(0);
        const pendingBusd = Number(pendingWei) / 1e18;

        return {
          tokenId: o.asset.tokenId,
          assetName: o.asset.name,
          assetType: o.asset.assetType,
          imageUrl: o.asset.imageUrl,
          sharesOwned,
          currentPrice,
          currentValue,
          costBasis,
          unrealizedPnL: currentValue - costBasis,
          pendingBusd,
          sparklineData: generateSparklineData(currentPrice, 20),
        };
      });

      setHoldings(holdingViews);
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  }, [primaryWalletAddress, getAccessToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Computed stats ────────────────────────────────────────────────────

  const portfolioTotal = holdings.reduce((s, h) => s + h.currentValue, 0);
  const totalCostBasis = holdings.reduce((s, h) => s + h.costBasis, 0);
  const totalGains = portfolioTotal - totalCostBasis;
  const gainPercent = totalCostBasis > 0 ? ((totalGains / totalCostBasis) * 100).toFixed(1) : '0';
  const totalPendingYield = holdings.reduce((s, h) => s + h.pendingBusd, 0);
  const totalShares = holdings.reduce((s, h) => s + h.sharesOwned, 0);

  const chartData = useMemo(() => getPortfolioChartData(), []);

  const recentTx = transactions.slice(0, 5);
  const recentPayouts = payouts.slice(0, 3);

  const txTypeIcon: Record<string, { bg: string; icon: string }> = {
    buy: { bg: 'bg-emerald-100 text-emerald-600', icon: '+' },
    sell: { bg: 'bg-red-100 text-red-500', icon: '-' },
    payout: { bg: 'bg-blue-100 text-blue-600', icon: '$' },
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const primaryWallet = getPrimaryWallet(user);
  const welcomeLabel = getUserDisplayName(user);
  const walletLabel = primaryWallet ? truncateAddress(primaryWallet.address) : '';

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {/* Dev KYC verify button */}
      {!kycVerified && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-[10px] bg-black/5 border border-black/10">
          <div className="flex-1">
            <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium">Dev mode: bypass KYC</p>
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-[10px] mt-0.5">
              Instantly grants BASIC KYC on-chain to your connected wallet.
            </p>
          </div>
          {kycError && (
            <p className="text-red-500 font-[family-name:var(--font-google-sans)] text-xs">{kycError}</p>
          )}
          <button
            onClick={handleDevVerify}
            disabled={kycLoading}
            className="px-3 py-1.5 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-black/90 transition-colors disabled:opacity-50 shrink-0"
          >
            {kycLoading ? 'Verifying…' : 'Verify KYC'}
          </button>
        </div>
      )}

      {/* KYC pending banner */}
      {!kycVerified && <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 md:p-5 rounded-[16px] bg-[#6E98FB]/[0.06] border border-[#6E98FB]/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#6E98FB]/10 flex items-center justify-center shrink-0">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M9 2L3 5.5V9.5C3 13.58 5.7 17.36 9 18.5C12.3 17.36 15 13.58 15 9.5V5.5L9 2Z" stroke="#6E98FB" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M9 7V10" stroke="#6E98FB" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="9" cy="12.5" r="0.6" fill="#6E98FB" />
            </svg>
          </div>
          <div>
            <p className="text-black text-sm font-medium font-[family-name:var(--font-google-sans)]">Complete your identity verification to start trading</p>
            <p className="text-black/50 text-xs font-[family-name:var(--font-google-sans)] mt-0.5">KYC verification is required to buy, sell, and receive payouts.</p>
          </div>
        </div>
        <Link
          href="/console/kyc"
          className="px-4 py-2 rounded-[10px] bg-black text-white text-sm font-medium font-[family-name:var(--font-google-sans)] hover:bg-black/90 transition-colors shrink-0 text-center"
        >
          Verify Now
        </Link>
      </div>}

      {/* Welcome banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-5 md:p-6 rounded-[20px] md:rounded-[24px] bg-gradient-to-r from-black to-black/90">
        <div>
          <p className="text-white/60 font-[family-name:var(--font-google-sans)] text-xs md:text-sm">Welcome back</p>
          <p className="text-white font-[family-name:var(--font-google-sans)] text-lg md:text-xl font-semibold mt-0.5">
            {welcomeLabel}
          </p>
          <p className="text-white/50 font-[family-name:var(--font-google-sans)] text-xs mt-1">
            {walletLabel}
          </p>
        </div>
        <p className="text-white/50 font-[family-name:var(--font-google-sans)] text-xs md:text-sm">{today}</p>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-3">
        <Link
          href="/marketplace"
          className="flex items-center gap-2 px-4 md:px-5 py-2.5 md:py-3 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium hover:bg-black/90 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          Buy Shares
        </Link>
        <Link
          href="/console/create"
          className="flex items-center gap-2 px-4 md:px-5 py-2.5 md:py-3 rounded-[10px] bg-[#6E98FB] text-white font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium hover:bg-[#5a87e8] transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" /><path d="M8 5.5V10.5M5.5 8H10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          Create Asset
        </Link>
        <Link
          href="/console/portfolio"
          className="flex items-center gap-2 px-4 md:px-5 py-2.5 md:py-3 rounded-[10px] bg-white border border-black/10 text-black font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium hover:bg-black/5 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 12L5.5 7L8.5 9.5L11.5 5L14 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          View Portfolio
        </Link>
      </div>

      {/* Stats row */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonStatCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <StatCard
            label="Total Portfolio Value"
            value={formatCurrency(portfolioTotal)}
            change={totalCostBasis > 0 ? `${formatCurrency(totalCostBasis)} invested` : 'No investments yet'}
            changeType="neutral"
          />
          <StatCard
            label="Total Gains"
            value={totalGains !== 0 ? `${totalGains > 0 ? '+' : ''}${formatCurrency(totalGains)}` : '$0'}
            change={totalCostBasis > 0 ? `${totalGains >= 0 ? '+' : ''}${gainPercent}% all time` : '—'}
            changeType={totalGains > 0 ? 'up' : totalGains < 0 ? 'down' : 'neutral'}
          />
          <StatCard
            label="Pending Yield"
            value={totalPendingYield > 0 ? formatCurrency(totalPendingYield) : '$0'}
            change={totalPendingYield > 0 ? 'Claimable BUSD' : 'No pending dividends'}
            changeType={totalPendingYield > 0 ? 'up' : 'neutral'}
          />
          <StatCard
            label="Assets Owned"
            value={`${holdings.length}`}
            change={holdings.length > 0 ? `${totalShares} total shares` : 'Buy shares to get started'}
            changeType="neutral"
          />
        </div>
      )}

      {/* Chart */}
      <div className="p-5 md:p-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-base font-semibold">Portfolio Value</p>
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs mt-0.5">Last 90 days (simulated)</p>
          </div>
          <div className="text-right">
            <p className="text-black font-[family-name:var(--font-google-sans)] text-lg md:text-xl font-semibold">{formatCurrency(portfolioTotal)}</p>
            {totalCostBasis > 0 && (
              <p className={`font-[family-name:var(--font-google-sans)] text-xs font-medium ${totalGains >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                {totalGains >= 0 ? '+' : ''}{gainPercent}%
              </p>
            )}
          </div>
        </div>
        <div className="w-full overflow-x-auto">
          <div className="min-w-[600px]">
            <PriceChart data={chartData} width={900} height={320} color="#6E98FB" />
          </div>
        </div>
      </div>

      {/* Two-column: Holdings + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Holdings table */}
        <div className="lg:col-span-2 p-5 md:p-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">
          <div className="flex items-center justify-between mb-5">
            <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-base font-semibold">Holdings Overview</p>
            <Link href="/console/portfolio" className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-xs font-medium hover:underline">
              View All
            </Link>
          </div>

          {loading ? (
            <div>{Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)}</div>
          ) : holdings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-black/30">
                  <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
                </svg>
              </div>
              <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-sm">No assets yet</p>
              <Link href="/marketplace" className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-xs font-medium hover:underline">
                Browse Marketplace →
              </Link>
            </div>
          ) : (
            <>
              {/* Table header */}
              <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-3 px-3 pb-3 border-b border-black/10">
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider">Asset</p>
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider text-right">Shares</p>
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider text-right">Value</p>
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider text-right">Yield</p>
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider text-right">P&L</p>
              </div>

              {/* Rows */}
              {holdings.map((h) => (
                <div key={h.tokenId} className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-2 md:gap-3 px-3 py-3 md:py-3.5 border-b border-black/10 hover:bg-black/[0.02] transition-colors">
                  {/* Asset name + sparkline */}
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-xl overflow-hidden bg-black/5 shrink-0"
                      style={h.imageUrl ? { backgroundImage: `url(${h.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium truncate">{h.assetName}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">#{h.tokenId}</span>
                        <MiniSparkline data={h.sparklineData} color={h.unrealizedPnL >= 0 ? '#16a34a' : '#ef4444'} width={60} height={18} />
                      </div>
                    </div>
                  </div>

                  {/* Mobile row details */}
                  <div className="flex md:hidden items-center justify-between gap-2 pl-12">
                    <div className="flex gap-4">
                      <div>
                        <p className="text-black/40 text-[9px] uppercase">Shares</p>
                        <p className="text-black text-xs font-medium">{h.sharesOwned}</p>
                      </div>
                      <div>
                        <p className="text-black/40 text-[9px] uppercase">Value</p>
                        <p className="text-black text-xs font-medium">{formatCurrency(h.currentValue)}</p>
                      </div>
                      <div>
                        <p className="text-black/40 text-[9px] uppercase">Yield</p>
                        <p className="text-black text-xs font-medium">{h.pendingBusd > 0 ? formatCurrency(h.pendingBusd) : '—'}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-medium ${h.unrealizedPnL >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                      {h.unrealizedPnL >= 0 ? '+' : ''}{formatCurrency(h.unrealizedPnL)}
                    </span>
                  </div>

                  {/* Desktop cells */}
                  <p className="hidden md:flex items-center justify-end text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">
                    {h.sharesOwned}
                  </p>
                  <p className="hidden md:flex items-center justify-end text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">
                    {formatCurrency(h.currentValue)}
                  </p>
                  <p className="hidden md:flex items-center justify-end text-black font-[family-name:var(--font-google-sans)] text-sm">
                    {h.pendingBusd > 0 ? formatCurrency(h.pendingBusd) : '—'}
                  </p>
                  <div className="hidden md:flex items-center justify-end">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${h.unrealizedPnL >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                      {h.unrealizedPnL >= 0 ? '+' : ''}{formatCurrency(h.unrealizedPnL)}
                    </span>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Sidebar column */}
        <div className="flex flex-col gap-4 md:gap-6">
          {/* Recent Transactions */}
          <div className="p-5 md:p-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">
            <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-base font-semibold mb-4">Recent Transactions</p>
            {loading ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 3 }).map((_, i) => <SkeletonSidebarItem key={i} />)}
              </div>
            ) : recentTx.length === 0 ? (
              <div className="flex flex-col items-center py-8 gap-2">
                <p className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs">No transactions yet</p>
                <Link href="/marketplace" className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-xs font-medium hover:underline">
                  Browse Marketplace →
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {recentTx.map((tx) => {
                  const ti = txTypeIcon[tx.type] || txTypeIcon.buy;
                  return (
                    <div key={tx.id} className="flex items-center gap-3 py-2 border-b border-black/10 last:border-0">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${ti.bg}`}>
                        {ti.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium truncate">{tx.assetName}</p>
                        <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">
                          {tx.type === 'payout' ? 'Yield payout' : `${tx.shares} shares`} &middot; {timeAgo(tx.timestamp)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end shrink-0">
                        <p className={`font-[family-name:var(--font-google-sans)] text-xs font-medium ${tx.type === 'payout' ? 'text-blue-600' : 'text-black'}`}>
                          {tx.type === 'payout' ? '+' : '-'}{formatCurrency(tx.total)}
                        </p>
                        <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600">
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Payouts */}
          <div className="p-5 md:p-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">
            <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-base font-semibold mb-4">Recent Payouts</p>
            {loading ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 2 }).map((_, i) => <SkeletonSidebarItem key={i} />)}
              </div>
            ) : recentPayouts.length === 0 ? (
              <div className="flex flex-col items-center py-8 gap-2">
                <p className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs text-center">No payouts yet</p>
                <p className="text-black/20 font-[family-name:var(--font-google-sans)] text-[10px] text-center">Payouts appear when asset creators distribute income</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {recentPayouts.map((po) => (
                  <div key={po.id} className="flex items-center justify-between py-2 border-b border-black/10 last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium truncate">{po.asset?.name ?? po.tokenId}</p>
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">
                        {new Date(po.claimedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <p className="text-emerald-600 font-[family-name:var(--font-google-sans)] text-xs font-semibold">+{formatCurrency(po.amount)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
