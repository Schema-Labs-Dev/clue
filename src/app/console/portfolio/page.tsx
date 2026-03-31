'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { createPublicClient, encodeFunctionData, http } from 'viem';
import { bscTestnet } from 'viem/chains';
import PortfolioDonut from '@/component/PortfolioDonut';
import { formatCurrency, formatPercent } from '@/lib/utils';
import { CONTRACTS, BNB_TESTNET_RPC, CLUE_RWA_BUY_ABI } from '@/lib/contracts';

const BACKEND = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

const DONUT_COLORS = ['#000000', '#6E98FB', '#3b82f6', '#f59e0b', '#8b5cf6'];

const typeColors: Record<string, string> = {
  property: 'bg-blue-100 text-blue-700',
  business: 'bg-emerald-100 text-emerald-700',
  investment: 'bg-amber-100 text-amber-700',
  real_estate: 'bg-blue-100 text-blue-700',
};

// ─── Types ────────────────────────────────────────────────────────────────────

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

interface DividendClaim {
  id: string;
  tokenId: string;
  holderAddress: string;
  amount: number;
  txHash: string | null;
  claimedAt: string;
  asset: { name: string } | null;
}

interface HoldingView {
  tokenId: string;
  assetName: string;
  assetType: string;
  imageUrl: string | null;
  sharesOwned: number;
  totalShares: number;
  currentPrice: number;
  currentValue: number;
  avgBuyPrice: number;
  costBasis: number;
  unrealizedPnL: number;
  unrealizedPnLPct: number;
  pendingWei: bigint;
  pendingBusd: number;
}

// ─── Public viem client ───────────────────────────────────────────────────────

const publicClient = createPublicClient({
  chain: bscTestnet,
  transport: http(BNB_TESTNET_RPC),
});

// ─── Skeleton ────────────────────────────────────────────────────────────────

function SkeletonCard() {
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
    <div className="hidden lg:grid grid-cols-[2.5fr_0.8fr_0.8fr_0.8fr_1fr_1fr_0.8fr_1fr_1.2fr] gap-3 px-3 py-3.5 border-b border-black/10 items-center animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-black/10 shrink-0" />
        <div className="flex flex-col gap-1.5">
          <div className="h-3 w-28 bg-black/10 rounded" />
          <div className="h-2 w-16 bg-black/5 rounded" />
        </div>
      </div>
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="h-3 bg-black/10 rounded" />
      ))}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function PortfolioPage() {
  const { getAccessToken, authenticated } = usePrivy();
  const { wallets } = useWallets();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [holdings, setHoldings] = useState<HoldingView[]>([]);
  const [payouts, setPayouts] = useState<DividendClaim[]>([]);
  const [claimingTokenId, setClaimingTokenId] = useState<string | null>(null);
  const [claimAllBusy, setClaimAllBusy] = useState(false);

  // Find the primary embedded wallet
  const privyWallet = wallets.find((w) => w.walletClientType === 'privy') ?? wallets[0];
  const walletAddress = privyWallet?.address ?? null;

  // ── Fetch & compute data ──────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    if (!walletAddress) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const accessToken = await getAccessToken();

      // 1. Fetch all assets from backend
      const assetsRes = await fetch(`${BACKEND}/assets`);
      if (!assetsRes.ok) throw new Error('Failed to fetch assets');
      const allAssets: BackendAsset[] = await assetsRes.json();

      if (allAssets.length === 0) {
        setHoldings([]);
        setPayouts([]);
        setLoading(false);
        return;
      }

      // 2. Fetch cost-basis holdings from backend (auth-guarded)
      let holdingRecords: HoldingRecord[] = [];
      if (accessToken) {
        const holdingsRes = await fetch(`${BACKEND}/portfolio/holdings`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (holdingsRes.ok) {
          holdingRecords = await holdingsRes.json();
        }
      }

      // 3. Batch-read balanceOf for all assets
      const balanceResults = await publicClient.multicall({
        contracts: allAssets.map((a) => ({
          address: CONTRACTS.CLUE_RWA as `0x${string}`,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'balanceOf' as const,
          args: [walletAddress as `0x${string}`, BigInt(a.tokenId)],
        })),
        allowFailure: true,
      });

      // 4. Filter to assets where balance > 0
      const ownedAssets: { asset: BackendAsset; balance: bigint }[] = [];
      for (let i = 0; i < allAssets.length; i++) {
        const result = balanceResults[i];
        if (result.status === 'success' && (result.result as bigint) > BigInt(0)) {
          ownedAssets.push({ asset: allAssets[i], balance: result.result as bigint });
        }
      }

      if (ownedAssets.length === 0) {
        // Fetch payouts even if no on-chain holdings
        if (accessToken) {
          const payoutsRes = await fetch(`${BACKEND}/portfolio/payouts`, {
            headers: { Authorization: `Bearer ${accessToken}` },
            cache: 'no-store',
          });
          if (payoutsRes.ok) setPayouts(await payoutsRes.json());
        }
        setHoldings([]);
        setLoading(false);
        return;
      }

      // 5. Batch-read pendingDividend for owned assets
      const pendingResults = await publicClient.multicall({
        contracts: ownedAssets.map(({ asset }) => ({
          address: CONTRACTS.CLUE_RWA as `0x${string}`,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'pendingDividend' as const,
          args: [BigInt(asset.tokenId), walletAddress as `0x${string}`],
        })),
        allowFailure: true,
      });

      // 6. Build combined view
      const holdingMap = new Map(holdingRecords.map((h) => [h.tokenId, h]));

      const combined: HoldingView[] = ownedAssets.map(({ asset, balance }, i) => {
        const sharesOwned = Number(balance);
        const currentValue = sharesOwned * asset.pricePerShare;
        const record = holdingMap.get(asset.tokenId);
        const avgBuyPrice = record?.avgBuyPrice ?? 0;
        const costBasis = record ? avgBuyPrice * sharesOwned : 0;
        const unrealizedPnL = costBasis > 0 ? currentValue - costBasis : 0;
        const unrealizedPnLPct = costBasis > 0 ? (unrealizedPnL / costBasis) * 100 : 0;

        const pendingResult = pendingResults[i];
        const pendingWei =
          pendingResult.status === 'success' ? (pendingResult.result as bigint) : BigInt(0);
        const pendingBusd = Number(pendingWei) / 1e18;

        return {
          tokenId: asset.tokenId,
          assetName: asset.name,
          assetType: asset.assetType,
          imageUrl: asset.imageUrl,
          sharesOwned,
          totalShares: asset.totalShares,
          currentPrice: asset.pricePerShare,
          currentValue,
          avgBuyPrice,
          costBasis,
          unrealizedPnL,
          unrealizedPnLPct,
          pendingWei,
          pendingBusd,
        };
      });

      setHoldings(combined);

      // 7. Fetch payout history
      if (accessToken) {
        const payoutsRes = await fetch(`${BACKEND}/portfolio/payouts`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (payoutsRes.ok) setPayouts(await payoutsRes.json());
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load portfolio data');
    } finally {
      setLoading(false);
    }
  }, [walletAddress, getAccessToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Claim single ──────────────────────────────────────────────────────────

  async function handleClaim(tokenId: string, pendingWei: bigint) {
    if (!walletAddress || !privyWallet) return;
    setClaimingTokenId(tokenId);
    try {
      // Simulate first to surface exact revert reason before sending
      await publicClient.simulateContract({
        address: CONTRACTS.CLUE_RWA,
        abi: CLUE_RWA_BUY_ABI,
        functionName: 'claimDividend',
        args: [BigInt(tokenId)],
        account: walletAddress as `0x${string}`,
      });

      const provider = await privyWallet.getEthereumProvider();
      const gasPrice = await publicClient.getGasPrice();
      const feeHex = `0x${gasPrice.toString(16)}` as `0x${string}`;
      const claimData = encodeFunctionData({
        abi: CLUE_RWA_BUY_ABI,
        functionName: 'claimDividend',
        args: [BigInt(tokenId)],
      });
      const txHash: string = await provider.request({
        method: 'eth_sendTransaction',
        params: [
          {
            from: walletAddress,
            to: CONTRACTS.CLUE_RWA,
            data: claimData,
            gas: '0x186A0', // 100,000
            maxFeePerGas: feeHex,
            maxPriorityFeePerGas: feeHex,
          },
        ],
      });

      // Wait for receipt
      await publicClient.waitForTransactionReceipt({ hash: txHash as `0x${string}` });

      const amount = Number(pendingWei) / 1e18;
      const accessToken = await getAccessToken();
      await fetch(`${BACKEND}/portfolio/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ tokenId, holderAddress: walletAddress, amount, txHash }),
      });

      // Update local state: set pending to 0 for this tokenId
      setHoldings((prev) =>
        prev.map((h) =>
          h.tokenId === tokenId ? { ...h, pendingWei: BigInt(0), pendingBusd: 0 } : h
        )
      );

      // Append to payout history locally
      setPayouts((prev) => [
        {
          id: txHash,
          tokenId,
          holderAddress: walletAddress,
          amount,
          txHash,
          claimedAt: new Date().toISOString(),
          asset: { name: holdings.find((h) => h.tokenId === tokenId)?.assetName ?? tokenId },
        },
        ...prev,
      ]);
    } catch (err: unknown) {
      console.error('Claim failed:', err);
      const msg = err instanceof Error ? err.message : String(err);
      alert(`Claim failed: ${msg}`);
    } finally {
      setClaimingTokenId(null);
    }
  }

  // ── Claim all ─────────────────────────────────────────────────────────────

  async function handleClaimAll() {
    if (!walletAddress || !privyWallet) return;
    const pendingHoldings = holdings.filter((h) => h.pendingWei > BigInt(0));
    if (pendingHoldings.length === 0) return;

    setClaimAllBusy(true);
    try {
      const tokenIds = pendingHoldings.map((h) => BigInt(h.tokenId));

      // Simulate first to surface exact revert reason
      await publicClient.simulateContract({
        address: CONTRACTS.CLUE_RWA,
        abi: CLUE_RWA_BUY_ABI,
        functionName: 'claimDividendBatch',
        args: [tokenIds],
        account: walletAddress as `0x${string}`,
      });

      const provider = await privyWallet.getEthereumProvider();
      const gasPrice = await publicClient.getGasPrice();
      const feeHex = `0x${gasPrice.toString(16)}` as `0x${string}`;
      const batchData = encodeFunctionData({
        abi: CLUE_RWA_BUY_ABI,
        functionName: 'claimDividendBatch',
        args: [tokenIds],
      });
      const txHash: string = await provider.request({
        method: 'eth_sendTransaction',
        params: [
          {
            from: walletAddress,
            to: CONTRACTS.CLUE_RWA,
            data: batchData,
            gas: '0x30D40', // 200,000 (multiple claims)
            maxFeePerGas: feeHex,
            maxPriorityFeePerGas: feeHex,
          },
        ],
      });

      await publicClient.waitForTransactionReceipt({ hash: txHash as `0x${string}` });

      const accessToken = await getAccessToken();
      const now = new Date().toISOString();
      for (const h of pendingHoldings) {
        const amount = Number(h.pendingWei) / 1e18;
        await fetch(`${BACKEND}/portfolio/claim`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({
            tokenId: h.tokenId,
            holderAddress: walletAddress,
            amount,
            txHash,
          }),
        });
      }

      // Clear pending for all claimed
      const claimedIds = new Set(pendingHoldings.map((h) => h.tokenId));
      setHoldings((prev) =>
        prev.map((h) =>
          claimedIds.has(h.tokenId) ? { ...h, pendingWei: BigInt(0), pendingBusd: 0 } : h
        )
      );

      const newPayouts: DividendClaim[] = pendingHoldings.map((h) => ({
        id: `${txHash}-${h.tokenId}`,
        tokenId: h.tokenId,
        holderAddress: walletAddress,
        amount: Number(h.pendingWei) / 1e18,
        txHash,
        claimedAt: now,
        asset: { name: h.assetName },
      }));
      setPayouts((prev) => [...newPayouts, ...prev]);
    } catch (err: unknown) {
      console.error('Claim all failed:', err);
      const msg = err instanceof Error ? err.message : String(err);
      alert(`Claim All failed: ${msg}`);
    } finally {
      setClaimAllBusy(false);
    }
  }

  // ── Computations ──────────────────────────────────────────────────────────

  const portfolioTotal = holdings.reduce((s, h) => s + h.currentValue, 0);
  const totalCostBasis = holdings.reduce((s, h) => s + h.costBasis, 0);
  const totalPnL = holdings.reduce((s, h) => s + h.unrealizedPnL, 0);
  const totalPnLPct = totalCostBasis > 0 ? (totalPnL / totalCostBasis) * 100 : 0;
  const totalPending = holdings.reduce((s, h) => s + h.pendingBusd, 0);
  const hasPending = holdings.some((h) => h.pendingWei > BigInt(0));

  const donutSegments = holdings.map((h, i) => ({
    label: h.assetName.split(' ').slice(0, 2).join(' '),
    value: h.currentValue,
    color: DONUT_COLORS[i % DONUT_COLORS.length],
  }));

  // ─── Render: no wallet ────────────────────────────────────────────────────

  if (!authenticated || !walletAddress) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-8 rounded-[24px] bg-white border border-black/10 text-center max-w-sm">
          <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-black/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-semibold mb-1">Connect your wallet</p>
          <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs">Connect your wallet to view your portfolio and claim dividends.</p>
        </div>
      </div>
    );
  }

  // ─── Render: error ────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
        <div className="p-6 rounded-[20px] bg-red-50 border border-red-100 text-center max-w-md">
          <p className="text-red-600 font-[family-name:var(--font-google-sans)] text-sm font-semibold mb-1">Failed to load portfolio</p>
          <p className="text-red-500/80 font-[family-name:var(--font-google-sans)] text-xs mb-3">{error}</p>
          <button
            onClick={loadData}
            className="px-4 py-2 rounded-[10px] bg-red-600 text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ─── Render: main ─────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6 md:gap-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs md:text-sm uppercase tracking-wider">
            Total Portfolio Value
          </p>
          {loading ? (
            <div className="h-10 w-40 bg-black/10 rounded mt-1 animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-3 mt-1">
              <p className="text-black font-[family-name:var(--font-google-sans)] text-3xl md:text-4xl font-bold">
                {formatCurrency(portfolioTotal)}
              </p>
              {totalCostBasis > 0 && (
                <span className={`px-2.5 py-1 rounded-xl font-[family-name:var(--font-google-sans)] text-sm font-semibold ${totalPnLPct >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                  {formatPercent(totalPnLPct)}
                </span>
              )}
            </div>
          )}
          {!loading && walletAddress && (
            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs mt-1 font-mono">
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {hasPending && (
            <button
              onClick={handleClaimAll}
              disabled={claimAllBusy}
              className="px-4 py-2.5 rounded-[10px] bg-emerald-600 text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-emerald-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {claimAllBusy ? 'Claiming...' : `Claim All (${formatCurrency(totalPending)})`}
            </button>
          )}
          <Link
            href="/marketplace"
            className="px-4 py-2.5 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-black/90 transition-colors"
          >
            Buy More
          </Link>
          <Link
            href="/console/create"
            className="px-4 py-2.5 rounded-[10px] bg-[#6E98FB] text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-[#5a87e8] transition-colors"
          >
            Create Asset
          </Link>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            {[
              {
                label: 'Total Value',
                value: formatCurrency(portfolioTotal),
                sub: `${holdings.length} asset${holdings.length !== 1 ? 's' : ''}`,
                color: '',
              },
              {
                label: 'Cost Basis',
                value: formatCurrency(totalCostBasis),
                sub: 'Total invested',
                color: '',
              },
              {
                label: 'Unrealized P&L',
                value: totalCostBasis > 0
                  ? `${totalPnL >= 0 ? '+' : ''}${formatCurrency(totalPnL)}`
                  : '—',
                sub: totalCostBasis > 0 ? formatPercent(totalPnLPct) : 'No purchase records',
                color: totalCostBasis > 0
                  ? (totalPnL >= 0 ? 'text-emerald-600' : 'text-red-500')
                  : 'text-black/40',
              },
              {
                label: 'Claimable Dividends',
                value: formatCurrency(totalPending),
                sub: 'In BUSD',
                color: totalPending > 0 ? 'text-emerald-600' : '',
              },
            ].map((s, i) => (
              <div key={i} className="flex flex-col gap-2 p-4 md:p-5 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] md:text-[11px] uppercase tracking-wider">{s.label}</p>
                <p className={`font-[family-name:var(--font-google-sans)] text-lg md:text-xl font-semibold ${s.color || 'text-black'}`}>{s.value}</p>
                <p className={`font-[family-name:var(--font-google-sans)] text-[10px] md:text-xs ${s.color || 'text-black/50'}`}>{s.sub}</p>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Donut + quick stats */}
      {!loading && holdings.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          <div className="p-5 md:p-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10 flex flex-col items-center justify-center">
            <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-semibold mb-4">Asset Allocation</p>
            <PortfolioDonut segments={donutSegments} />
          </div>
          <div className="lg:col-span-2 grid grid-cols-1 gap-3">
            {holdings.map((h, i) => (
              <div key={h.tokenId} className="flex items-center justify-between px-4 py-3 rounded-[16px] bg-white border border-black/10">
                <div className="flex items-center gap-3">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }}
                  />
                  <div>
                    <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">{h.assetName}</p>
                    <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">{h.sharesOwned} shares</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-semibold">{formatCurrency(h.currentValue)}</p>
                  <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">
                    {portfolioTotal > 0 ? ((h.currentValue / portfolioTotal) * 100).toFixed(1) : '0.0'}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Holdings table */}
      <div className="p-5 md:p-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">
        <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-base font-semibold mb-5">Holdings</p>

        {loading ? (
          <>
            {/* Desktop skeleton header */}
            <div className="hidden lg:grid grid-cols-[2.5fr_0.8fr_0.8fr_0.8fr_1fr_1fr_0.8fr_1fr_1.2fr] gap-3 px-3 pb-3 border-b border-black/10">
              {['Asset', 'Type', 'Shares', 'Avg Cost', 'Current', 'Value', 'P&L', 'Pending', 'Actions'].map((h) => (
                <p key={h} className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider">{h}</p>
              ))}
            </div>
            {Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)}
          </>
        ) : holdings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center">
              <svg className="w-5 h-5 text-black/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm text-center">
              No holdings found. Your shares will appear here after purchasing.
            </p>
            <Link
              href="/marketplace"
              className="mt-1 px-4 py-2 rounded-[12px] bg-black text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-black/90 transition-colors"
            >
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop header */}
            <div className="hidden lg:grid grid-cols-[2.5fr_0.8fr_0.8fr_0.8fr_1fr_1fr_0.8fr_1fr_1.2fr] gap-3 px-3 pb-3 border-b border-black/10">
              {['Asset', 'Type', 'Shares', 'Avg Cost', 'Current', 'Value', 'P&L', 'Pending', 'Actions'].map((h) => (
                <p key={h} className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider">{h}</p>
              ))}
            </div>

            {holdings.map((h) => (
              <div key={h.tokenId}>
                {/* Desktop row */}
                <div className="hidden lg:grid grid-cols-[2.5fr_0.8fr_0.8fr_0.8fr_1fr_1fr_0.8fr_1fr_1.2fr] gap-3 px-3 py-3.5 border-b border-black/10 items-center hover:bg-black/[0.015] transition-colors">
                  {/* Asset */}
                  <div className="flex items-center gap-3">
                    {h.imageUrl ? (
                      <div
                        className="w-10 h-10 rounded-xl overflow-hidden bg-black/5 shrink-0"
                        style={{ backgroundImage: `url(${h.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-black/5 shrink-0 flex items-center justify-center">
                        <span className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs font-bold">
                          {h.assetName.charAt(0)}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium truncate">{h.assetName}</p>
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] font-mono">#{h.tokenId}</p>
                    </div>
                  </div>
                  {/* Type */}
                  <span className={`inline-flex items-center justify-center w-fit px-2 py-0.5 rounded-lg text-[10px] font-medium capitalize ${typeColors[h.assetType] ?? 'bg-gray-100 text-gray-600'}`}>
                    {h.assetType.replace(/_/g, ' ')}
                  </span>
                  {/* Shares */}
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-sm">{h.sharesOwned.toLocaleString()}</p>
                  {/* Avg Cost */}
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-sm">
                    {h.costBasis > 0 ? formatCurrency(h.avgBuyPrice) : '—'}
                  </p>
                  {/* Current */}
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">{formatCurrency(h.currentPrice)}</p>
                  {/* Value */}
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-semibold">{formatCurrency(h.currentValue)}</p>
                  {/* P&L */}
                  <div className="flex flex-col">
                    {h.costBasis > 0 ? (
                      <>
                        <span className={`text-sm font-medium ${h.unrealizedPnL >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {h.unrealizedPnL >= 0 ? '+' : ''}{formatCurrency(h.unrealizedPnL)}
                        </span>
                        <span className={`text-[10px] ${h.unrealizedPnL >= 0 ? 'text-emerald-500' : 'text-red-400'}`}>
                          {formatPercent(h.unrealizedPnLPct)}
                        </span>
                      </>
                    ) : (
                      <span className="text-black/30 font-[family-name:var(--font-google-sans)] text-sm">—</span>
                    )}
                  </div>
                  {/* Pending dividend */}
                  <p className={`font-[family-name:var(--font-google-sans)] text-sm font-medium ${h.pendingBusd > 0 ? 'text-emerald-600' : 'text-black/30'}`}>
                    {h.pendingBusd > 0 ? formatCurrency(h.pendingBusd) : '—'}
                  </p>
                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    {h.pendingWei > BigInt(0) && (
                      <button
                        onClick={() => handleClaim(h.tokenId, h.pendingWei)}
                        disabled={claimingTokenId === h.tokenId}
                        className="px-2.5 py-1.5 rounded-[10px] bg-emerald-50 text-emerald-600 font-[family-name:var(--font-google-sans)] text-[10px] font-medium hover:bg-emerald-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {claimingTokenId === h.tokenId ? '...' : 'Claim'}
                      </button>
                    )}
                    <Link
                      href={`/marketplace/${h.tokenId}`}
                      className="px-2.5 py-1.5 rounded-[10px] bg-red-50 text-red-500 font-[family-name:var(--font-google-sans)] text-[10px] font-medium hover:bg-red-100 transition-colors"
                    >
                      Sell
                    </Link>
                    <Link
                      href={`/marketplace/${h.tokenId}`}
                      className="px-2.5 py-1.5 rounded-[10px] bg-black/5 text-black font-[family-name:var(--font-google-sans)] text-[10px] font-medium hover:bg-black/10 transition-colors"
                    >
                      View
                    </Link>
                  </div>
                </div>

                {/* Mobile card */}
                <div className="lg:hidden p-4 border-b border-black/10">
                  <div className="flex items-start gap-3">
                    {h.imageUrl ? (
                      <div
                        className="w-11 h-11 rounded-xl overflow-hidden bg-black/5 shrink-0"
                        style={{ backgroundImage: `url(${h.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-black/5 shrink-0 flex items-center justify-center">
                        <span className="text-black/30 font-[family-name:var(--font-google-sans)] text-sm font-bold">
                          {h.assetName.charAt(0)}
                        </span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium truncate">{h.assetName}</p>
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-medium capitalize ${typeColors[h.assetType] ?? 'bg-gray-100 text-gray-600'}`}>
                          {h.assetType.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] mt-0.5">
                        #{h.tokenId} &middot; {h.sharesOwned.toLocaleString()} shares
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mt-3 pl-14">
                    <div>
                      <p className="text-black/40 text-[9px] uppercase">Value</p>
                      <p className="text-black text-xs font-semibold">{formatCurrency(h.currentValue)}</p>
                    </div>
                    <div>
                      <p className="text-black/40 text-[9px] uppercase">P&L</p>
                      {h.costBasis > 0 ? (
                        <p className={`text-xs font-medium ${h.unrealizedPnL >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {h.unrealizedPnL >= 0 ? '+' : ''}{formatCurrency(h.unrealizedPnL)}
                        </p>
                      ) : (
                        <p className="text-black/30 text-xs">—</p>
                      )}
                    </div>
                    <div>
                      <p className="text-black/40 text-[9px] uppercase">Pending</p>
                      <p className={`text-xs font-medium ${h.pendingBusd > 0 ? 'text-emerald-600' : 'text-black/30'}`}>
                        {h.pendingBusd > 0 ? formatCurrency(h.pendingBusd) : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3 pl-14">
                    {h.pendingWei > BigInt(0) && (
                      <button
                        onClick={() => handleClaim(h.tokenId, h.pendingWei)}
                        disabled={claimingTokenId === h.tokenId}
                        className="px-3 py-1.5 rounded-[10px] bg-emerald-50 text-emerald-600 font-[family-name:var(--font-google-sans)] text-[10px] font-medium disabled:opacity-60"
                      >
                        {claimingTokenId === h.tokenId ? 'Claiming...' : 'Claim'}
                      </button>
                    )}
                    <Link
                      href={`/marketplace/${h.tokenId}`}
                      className="px-3 py-1.5 rounded-[10px] bg-red-50 text-red-500 font-[family-name:var(--font-google-sans)] text-[10px] font-medium"
                    >
                      Sell
                    </Link>
                    <Link
                      href={`/marketplace/${h.tokenId}`}
                      className="px-3 py-1.5 rounded-[10px] bg-black/5 text-black font-[family-name:var(--font-google-sans)] text-[10px] font-medium"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Payout History */}
      <div className="p-5 md:p-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">
        <div className="flex items-center justify-between mb-5">
          <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-base font-semibold">Payout History</p>
          {payouts.length > 0 && (
            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">
              Total claimed:{' '}
              <span className="text-emerald-600 font-medium">
                {formatCurrency(payouts.reduce((s, p) => s + p.amount, 0))}
              </span>
            </p>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-10 bg-black/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : payouts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-sm">No dividend claims yet.</p>
            <p className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs">Claims will appear here after you collect dividends.</p>
          </div>
        ) : (
          <>
            {/* Desktop header */}
            <div className="hidden md:grid grid-cols-[1fr_1.8fr_1fr_1.4fr] gap-3 px-3 pb-3 border-b border-black/10">
              {['Date', 'Asset', 'Amount (BUSD)', 'Tx Hash'].map((h) => (
                <p key={h} className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider">{h}</p>
              ))}
            </div>

            {payouts.map((po) => (
              <div key={po.id}>
                {/* Desktop */}
                <div className="hidden md:grid grid-cols-[1fr_1.8fr_1fr_1.4fr] gap-3 px-3 py-3 border-b border-black/10 items-center hover:bg-black/[0.015] transition-colors">
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-sm">
                    {new Date(po.claimedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium truncate">
                    {po.asset?.name ?? po.tokenId}
                  </p>
                  <p className="text-emerald-600 font-[family-name:var(--font-google-sans)] text-sm font-medium">
                    {formatCurrency(po.amount)}
                  </p>
                  {po.txHash ? (
                    <a
                      href={`https://testnet.bscscan.com/tx/${po.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] font-mono truncate hover:text-black/70 transition-colors"
                    >
                      {po.txHash.slice(0, 10)}...{po.txHash.slice(-4)}
                    </a>
                  ) : (
                    <p className="text-black/20 font-[family-name:var(--font-google-sans)] text-[10px]">—</p>
                  )}
                </div>
                {/* Mobile */}
                <div className="md:hidden flex items-center justify-between p-3 border-b border-black/10">
                  <div>
                    <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium">
                      {po.asset?.name ?? po.tokenId}
                    </p>
                    <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">
                      {new Date(po.claimedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <p className="text-emerald-600 font-[family-name:var(--font-google-sans)] text-sm font-semibold">
                    +{formatCurrency(po.amount)}
                  </p>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

