'use client';

import Link from 'next/link';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useWallets, usePrivy } from '@privy-io/react-auth';
import { createWalletClient, createPublicClient, custom, http, parseUnits } from 'viem';
import { bscTestnet } from 'viem/chains';
import { io, Socket } from 'socket.io-client';
import { formatCurrency, formatCompact } from '@/lib/utils';
import {
  CONTRACTS,
  BNB_TESTNET_RPC,
  MOCK_BUSD_ABI,
  CLUE_MARKETPLACE_ABI,
} from '@/lib/contracts';

type FilterType = 'all' | 'property' | 'business' | 'investment';
type TabType = 'primary' | 'secondary';

/* ── DB Asset shape (from GET /api/v1/assets) ── */
interface DbAsset {
  id: string;
  tokenId: string;
  name: string;
  assetType: string;
  location: string | null;
  description: string | null;
  totalValuation: number;
  totalShares: number;
  sharesToSell: number;
  pricePerShare: number;
  kycRequired: boolean;
  imageUrl: string | null;
  documents: unknown[];
  status: string;
  txHash: string | null;
  createdAt: string;
}

/* ── Secondary Listing shape (from GET /api/v1/listings) ── */
interface SecondaryListing {
  id: string;
  onChainId: string;
  tokenId: string;
  sellerAddress: string;
  totalShares: number;
  remaining: number;
  pricePerShare: number;
  status: 'ACTIVE' | 'SOLD' | 'CANCELLED';
  txHash: string | null;
  createdAt: string;
  asset: DbAsset | null;
}

interface ActivityItem {
  id: string;
  type: 'buy' | 'sell' | 'payout';
  user: string;
  assetId: string;
  assetName: string;
  shares: number;
  price: number;
  txHash: string;
  timestamp: string;
}

/* ── Animated countup hook ── */
function useCountUp(target: number, duration = 1800) {
  const [value, setValue] = useState(0);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, duration]);
  return value;
}

/* ── Activity type config ── */
const activityConfig: Record<string, { icon: string; color: string; bg: string }> = {
  buy: { icon: '\u2191', color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
  sell: { icon: '\u2193', color: 'text-red-500', bg: 'bg-red-500/10' },
  payout: { icon: '$', color: 'text-amber-600', bg: 'bg-amber-500/10' },
};

const typeColors: Record<string, string> = {
  property: 'bg-blue-500/20 text-blue-300',
  business: 'bg-emerald-500/20 text-emerald-300',
  investment: 'bg-amber-500/20 text-amber-300',
};

const BACKEND = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

/* ═══ Buy Listing Modal ═══ */
interface BuyListingModalProps {
  listing: SecondaryListing;
  onClose: () => void;
  onSuccess: () => void;
}

function BuyListingModal({ listing, onClose, onSuccess }: BuyListingModalProps) {
  const { getAccessToken, authenticated } = usePrivy();
  const { wallets } = useWallets();

  const [shares, setShares] = useState('1');
  const [stage, setStage] = useState<'idle' | 'approving' | 'buying' | 'confirming' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const [txHash, setTxHash] = useState('');

  const sharesNum = parseInt(shares) || 0;
  const fee = sharesNum * listing.pricePerShare * 0.025;
  const total = sharesNum * listing.pricePerShare + fee;

  const busy = stage === 'approving' || stage === 'buying' || stage === 'confirming';

  const stageMsg: Record<string, string> = {
    approving: 'Approving BUSD…',
    buying: 'Sending transaction…',
    confirming: 'Confirming on-chain…',
  };

  const handleBuy = useCallback(async () => {
    if (!authenticated) return;
    setError('');
    try {
      const embeddedWallet = wallets.find((w) => w.walletClientType === 'privy');
      if (!embeddedWallet) throw new Error('No embedded wallet found. Please log in.');

      try { await embeddedWallet.switchChain(97); } catch { /* non-fatal */ }
      const provider = await embeddedWallet.getEthereumProvider();

      const walletClient = createWalletClient({
        account: embeddedWallet.address as `0x${string}`,
        chain: bscTestnet,
        transport: custom(provider),
      });

      const publicClient = createPublicClient({
        chain: bscTestnet,
        transport: http(BNB_TESTNET_RPC),
      });

      const totalWei = parseUnits(total.toFixed(18), 18);

      // Approve BUSD for marketplace
      setStage('approving');
      const currentAllowance = await publicClient.readContract({
        address: CONTRACTS.MOCK_BUSD,
        abi: MOCK_BUSD_ABI,
        functionName: 'allowance',
        args: [embeddedWallet.address as `0x${string}`, CONTRACTS.CLUE_MARKETPLACE],
      });

      if ((currentAllowance as bigint) < totalWei) {
        const approveHash = await walletClient.writeContract({
          address: CONTRACTS.MOCK_BUSD,
          abi: MOCK_BUSD_ABI,
          functionName: 'approve',
          args: [CONTRACTS.CLUE_MARKETPLACE, totalWei],
        });
        await publicClient.waitForTransactionReceipt({ hash: approveHash, timeout: 60_000 });
      }

      // Buy listing
      setStage('buying');
      const buyHash = await walletClient.writeContract({
        address: CONTRACTS.CLUE_MARKETPLACE,
        abi: CLUE_MARKETPLACE_ABI,
        functionName: 'buyListing',
        args: [BigInt(listing.onChainId), BigInt(sharesNum)],
      });

      setStage('confirming');
      await publicClient.waitForTransactionReceipt({ hash: buyHash, timeout: 120_000 });
      setTxHash(buyHash);

      // Notify backend
      const accessToken = await getAccessToken();
      await fetch(`${BACKEND}/api/v1/listings/${listing.id}/buy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          buyerAddress: embeddedWallet.address,
          shares: sharesNum,
          txHash: buyHash,
        }),
      });

      setStage('done');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Transaction failed');
      setStage('error');
    }
  }, [authenticated, wallets, total, listing, sharesNum, getAccessToken]);

  function handleDone() {
    onSuccess();
    onClose();
  }

  const sellerShort = `${listing.sellerAddress.slice(0, 6)}…${listing.sellerAddress.slice(-4)}`;
  const assetName = listing.asset?.name ?? `Token #${listing.tokenId}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={!busy ? onClose : undefined} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-[440px] bg-white rounded-[20px] border border-black/10 p-6 font-[family-name:var(--font-google-sans)] flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h2 className="text-black text-base font-semibold font-[family-name:var(--font-bricolage)]">Buy Shares</h2>
          <button
            onClick={onClose}
            disabled={busy}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-[#F8F9FA] text-black/50 hover:text-black transition-colors disabled:opacity-50"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2L12 12M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
          </button>
        </div>

        {/* Listing info */}
        <div className="p-3 rounded-[12px] bg-[#F8F9FA] flex flex-col gap-1.5">
          <p className="text-black text-sm font-medium">{assetName}</p>
          <div className="flex items-center gap-3 text-[11px] text-black/50">
            <span>Seller: <span className="font-mono">{sellerShort}</span></span>
            <span>·</span>
            <span>{listing.remaining} shares available</span>
          </div>
        </div>

        {/* Shares input */}
        <div className="flex flex-col gap-2">
          <label className="text-black/50 text-[10px] uppercase tracking-wider">Shares to Buy</label>
          <div className="relative">
            <input
              type="number"
              min="1"
              max={listing.remaining}
              value={shares}
              onChange={(e) => setShares(e.target.value)}
              disabled={busy || stage === 'done'}
              className="w-full px-4 py-3 rounded-[12px] bg-[#F8F9FA] border-0 text-black text-sm font-medium placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/20 transition-all disabled:opacity-50"
            />
            <button
              onClick={() => setShares(String(listing.remaining))}
              disabled={busy || stage === 'done'}
              className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-slate-900/5 text-black/60 text-[9px] font-medium hover:bg-slate-900/10 disabled:opacity-50"
            >
              MAX
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-2 py-3 border-y border-black/10">
          <div className="flex justify-between text-xs">
            <span className="text-black/50">Shares</span>
            <span className="text-black font-medium">{sharesNum}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-black/50">Ask price</span>
            <span className="text-black font-medium">{formatCurrency(listing.pricePerShare)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-black/50">Marketplace fee (2.5%)</span>
            <span className="text-black/60 font-medium">{formatCurrency(fee)}</span>
          </div>
          <div className="flex justify-between text-sm pt-1">
            <span className="text-black font-medium">Total (BUSD)</span>
            <span className="text-black font-semibold text-base">{formatCurrency(total)}</span>
          </div>
        </div>

        {/* Status messages */}
        {busy && (
          <div className="flex items-center gap-2 p-3 rounded-[12px] bg-black/5">
            <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin shrink-0" />
            <p className="text-black text-xs">{stageMsg[stage]}</p>
          </div>
        )}
        {stage === 'done' && (
          <div className="p-3 rounded-[12px] bg-emerald-500/10">
            <p className="text-emerald-700 text-xs font-medium">Purchase complete!</p>
            {txHash && (
              <a href={`https://testnet.bscscan.com/tx/${txHash}`} target="_blank" rel="noreferrer"
                className="text-emerald-600 text-[10px] font-mono hover:underline">
                {txHash.slice(0, 12)}…{txHash.slice(-6)}
              </a>
            )}
          </div>
        )}
        {stage === 'error' && error && (
          <div className="p-3 rounded-[12px] bg-red-500/10">
            <p className="text-red-600 text-xs">{error}</p>
          </div>
        )}

        {/* CTA */}
        {stage === 'done' ? (
          <button
            onClick={handleDone}
            className="w-full py-3.5 rounded-[10px] bg-black text-white text-sm font-medium uppercase hover:bg-black/90 transition-all"
          >
            Done
          </button>
        ) : !authenticated ? (
          <Link
            href="/login"
            className="block w-full py-3.5 rounded-[10px] bg-black text-white text-sm font-medium uppercase text-center hover:bg-black/90 transition-all"
          >
            Connect Wallet to Buy
          </Link>
        ) : (
          <button
            onClick={handleBuy}
            disabled={sharesNum <= 0 || sharesNum > listing.remaining || busy}
            className={`w-full py-3.5 rounded-[10px] bg-black text-white text-sm font-medium uppercase transition-all active:scale-[0.98] hover:bg-black/90 ${
              (sharesNum <= 0 || sharesNum > listing.remaining || busy) ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {busy ? 'Processing…' : `Buy ${sharesNum > 0 ? `${sharesNum} ` : ''}Shares`}
          </button>
        )}
      </div>
    </div>
  );
}

/* ═══ Main Marketplace Page ═══ */
export default function Marketplace() {
  const [assets, setAssets] = useState<DbAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [tab, setTab] = useState<TabType>('primary');
  const [sortBy, setSortBy] = useState<'price' | 'valuation'>('valuation');
  const [search, setSearch] = useState('');
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [wsConnected, setWsConnected] = useState(false);

  // Secondary market
  const [secondaryListings, setSecondaryListings] = useState<SecondaryListing[]>([]);
  const [secondaryLoading, setSecondaryLoading] = useState(true);
  const [buyModalListing, setBuyModalListing] = useState<SecondaryListing | null>(null);

  /* Fetch primary assets */
  useEffect(() => {
    fetch(`${BACKEND}/api/v1/assets`)
      .then((r) => r.json())
      .then((data: DbAsset[]) => setAssets(Array.isArray(data) ? data : []))
      .catch(() => setAssets([]))
      .finally(() => setLoading(false));
  }, []);

  /* Fetch secondary listings */
  function fetchListings() {
    setSecondaryLoading(true);
    fetch(`${BACKEND}/api/v1/listings`)
      .then((r) => r.json())
      .then((data: SecondaryListing[]) => setSecondaryListings(Array.isArray(data) ? data : []))
      .catch(() => setSecondaryListings([]))
      .finally(() => setSecondaryLoading(false));
  }

  useEffect(() => {
    fetchListings();
  }, []);

  /* WebSocket: live activity */
  useEffect(() => {
    const socket: Socket = io(`${BACKEND}/events`, {
      transports: ['websocket', 'polling'],
    });
    socket.on('connect', () => setWsConnected(true));
    socket.on('disconnect', () => setWsConnected(false));
    socket.on('activity', (event: ActivityItem) => {
      setActivity((prev) => [event, ...prev].slice(0, 50));
    });
    return () => { socket.disconnect(); };
  }, []);

  /* Stats */
  const totalAssets = assets.length;
  const totalValueLocked = assets.reduce((s, a) => s + a.totalValuation, 0);
  const totalSharesListed = assets.reduce((s, a) => s + a.sharesToSell, 0);

  const animAssets = useCountUp(totalAssets, 1200);
  const animTVL = useCountUp(totalValueLocked, 2000);
  const animShares = useCountUp(totalSharesListed, 1600);

  const filtered = assets.filter((a) => {
    const matchType = filter === 'all' || a.assetType.toLowerCase() === filter;
    const matchSearch =
      search === '' ||
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      (a.location ?? '').toLowerCase().includes(search.toLowerCase()) ||
      a.tokenId.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'price') return a.pricePerShare - b.pricePerShare;
    return b.totalValuation - a.totalValuation;
  });

  return (
    <div>
      {/* Buy Listing Modal */}
      {buyModalListing && (
        <BuyListingModal
          listing={buyModalListing}
          onClose={() => setBuyModalListing(null)}
          onSuccess={fetchListings}
        />
      )}

      {/* ═══ Hero ═══ */}
      <div
        style={{
          width: '100%',
          maxWidth: '100vw',
          minHeight: '350px',
          background: `linear-gradient(0deg, rgba(0, 0, 0, 0.65) 0%, rgba(0, 0, 0, 0.35) 100%), url('/bg5.png')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}>
        <div className="flex w-full justify-center items-center pt-[80px] md:pt-[98px] px-5 md:px-0">
          <div className="flex max-w-[880px] pt-[40px] md:pt-[60px] pb-[60px] md:pb-[80px] flex-col justify-center items-center gap-5 self-stretch">
            <div className="flex flex-col justify-center items-center gap-3 md:gap-5 self-stretch">
              <h1 className="self-stretch text-white text-center font-[family-name:var(--font-bricolage)] text-[28px] md:text-[52px] not-italic font-normal leading-[34px] md:leading-[60px]">
                Marketplace
              </h1>
              <p className="self-stretch text-white/80 text-center font-[family-name:var(--font-google-sans)] text-[14px] md:text-[17px] not-italic font-normal leading-normal max-w-[600px]">
                Buy shares in real-world assets. Sell when they gain value.
                Earn automated payouts while you hold. Real liquidity for real
                assets.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ Stats Bar ═══ */}
      <div className="flex w-full justify-center items-center mt-[-40px] md:mt-[-56px] px-4 md:px-15 mb-4 md:mb-6">
        <div className="flex max-w-[1392px] w-full items-center flex-wrap gap-4 md:gap-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10 p-5 md:p-8">
          <div className="flex-1 min-w-[120px] flex flex-col items-center gap-1">
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-[10px] md:text-xs uppercase tracking-wider">Total Assets</p>
            <p className="text-black font-[family-name:var(--font-bricolage)] text-lg md:text-2xl font-medium">{loading ? '—' : animAssets}</p>
          </div>
          <div className="hidden sm:block w-px h-10 bg-black/10"></div>
          <div className="flex-1 min-w-[120px] flex flex-col items-center gap-1">
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-[10px] md:text-xs uppercase tracking-wider">Total Value Locked</p>
            <p className="text-black font-[family-name:var(--font-bricolage)] text-lg md:text-2xl font-medium">{loading ? '—' : formatCompact(animTVL)}</p>
          </div>
          <div className="hidden sm:block w-px h-10 bg-black/10"></div>
          <div className="flex-1 min-w-[120px] flex flex-col items-center gap-1">
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-[10px] md:text-xs uppercase tracking-wider">Shares Listed</p>
            <p className="text-black font-[family-name:var(--font-bricolage)] text-lg md:text-2xl font-medium">{loading ? '—' : animShares.toLocaleString()}</p>
          </div>
          <div className="hidden sm:block w-px h-10 bg-black/10"></div>
          <div className="flex-1 min-w-[120px] flex flex-col items-center gap-1">
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-[10px] md:text-xs uppercase tracking-wider">Settlement</p>
            <p className="text-emerald-600 font-[family-name:var(--font-bricolage)] text-lg md:text-2xl font-medium">BUSD</p>
          </div>
        </div>
      </div>

      {/* ═══ Search Bar ═══ */}
      <div className="flex w-full justify-center items-center px-4 md:px-15 pt-8 md:pt-10">
        <div className="flex max-w-[1392px] w-full">
          <div className="relative w-full max-w-[480px]">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35" strokeWidth="2" strokeLinecap="round"/></svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assets by name, location, or token ID..."
              className="w-full pl-11 pr-4 py-3 rounded-[10px] bg-slate-900/5 border-0 font-[family-name:var(--font-google-sans)] text-sm text-black placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/20 transition-all"
            />
          </div>
        </div>
      </div>

      {/* ═══ Tabs + Filters ═══ */}
      <div className="flex w-full justify-center items-center px-4 md:px-15 pt-4 md:pt-6 pb-4">
        <div className="flex max-w-[1392px] w-full flex-col gap-4 md:gap-6">
          <div className="flex items-center gap-0 border-b border-black/10">
            <button
              onClick={() => setTab('primary')}
              className={`px-4 md:px-6 py-3 font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium uppercase transition-colors ${
                tab === 'primary'
                  ? 'text-black border-b-2 border-black'
                  : 'text-black/40 hover:text-black/60'
              }`}>
              Primary Market
            </button>
            <button
              onClick={() => setTab('secondary')}
              className={`px-4 md:px-6 py-3 font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium uppercase transition-colors relative ${
                tab === 'secondary'
                  ? 'text-black border-b-2 border-black'
                  : 'text-black/40 hover:text-black/60'
              }`}>
              Resale Market
              <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[#6E98FB] text-white text-[9px] font-medium">
                {secondaryLoading ? '…' : secondaryListings.length}
              </span>
            </button>
          </div>

          {tab === 'primary' && (
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div className="flex items-center gap-2 md:gap-3 flex-wrap">
                {(['all', 'property', 'business', 'investment'] as FilterType[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 md:px-5 py-2 md:py-2.5 rounded-[10px] font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium capitalize transition-colors ${
                      filter === f
                        ? 'bg-black text-white'
                        : 'bg-slate-900/5 text-black hover:bg-slate-900/10'
                    }`}>
                    {f === 'all' ? 'All Assets' : f}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 md:gap-3">
                <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs md:text-sm">Sort:</p>
                {([['valuation', 'Valuation'], ['price', 'Price']] as const).map(([s, label]) => (
                  <button
                    key={s}
                    onClick={() => setSortBy(s)}
                    className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg font-[family-name:var(--font-google-sans)] text-[10px] md:text-xs font-medium capitalize transition-colors ${
                      sortBy === s
                        ? 'bg-[#6E98FB] text-white'
                        : 'bg-slate-900/5 text-black hover:bg-slate-900/10'
                    }`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ═══ Primary Market Grid + Activity Sidebar ═══ */}
      {tab === 'primary' && (
        <div className="flex w-full justify-center items-start px-4 md:px-15 pb-12 md:pb-20">
          <div className="flex max-w-[1392px] w-full gap-6">
            {/* Asset Grid */}
            <div className="flex-1 min-w-0">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="rounded-[20px] md:rounded-[24px] bg-white border border-black/10 overflow-hidden animate-pulse">
                      <div className="h-[150px] bg-slate-200" />
                      <div className="p-5 space-y-3">
                        <div className="h-4 bg-slate-200 rounded w-3/4" />
                        <div className="h-3 bg-slate-200 rounded w-1/2" />
                        <div className="h-8 bg-slate-200 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : sorted.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-sm">
                    {assets.length === 0 ? 'No assets have been tokenized yet.' : 'No assets match your search.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                  {sorted.map((asset) => {
                    const type = asset.assetType.toLowerCase() as FilterType;
                    return (
                      <Link
                        href={`/marketplace/${asset.tokenId}`}
                        key={asset.id}
                        className="flex flex-col rounded-[20px] md:rounded-[24px] overflow-hidden bg-white border border-black/10 hover:border-black/10 transition-all duration-300 cursor-pointer group">
                        {/* Image */}
                        <div
                          className="h-[150px] md:h-[170px] relative bg-slate-100"
                          style={asset.imageUrl ? {
                            background: `linear-gradient(0deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.05) 50%), url('${asset.imageUrl}')`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                          } : {}}>
                          {!asset.imageUrl && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                            </div>
                          )}
                          <div className="absolute top-3 left-3 flex items-center gap-2">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] md:text-xs font-medium backdrop-blur-sm ${typeColors[type] ?? 'bg-white/20 text-white'}`}>
                              {asset.assetType}
                            </span>
                            {asset.kycRequired && (
                              <span className="px-2 py-1 rounded-full text-[10px] font-medium bg-amber-500/20 backdrop-blur-sm text-amber-300">
                                KYC
                              </span>
                            )}
                          </div>
                          <div className="absolute bottom-3 left-3">
                            <p className="text-white font-[family-name:var(--font-google-sans)] text-[10px] opacity-80 font-mono">#{asset.tokenId}</p>
                          </div>
                        </div>

                        {/* Card Body */}
                        <div className="p-4 md:p-5 flex flex-col gap-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-[15px] font-medium leading-tight group-hover:text-[#6E98FB] transition-colors truncate">
                                {asset.name}
                              </p>
                              <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-[10px] md:text-xs mt-1">{asset.location ?? 'Location not set'}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div className="flex flex-col gap-0.5">
                              <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[9px] uppercase tracking-wider">Share Price</p>
                              <p className="text-black font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium">{formatCurrency(asset.pricePerShare)}</p>
                            </div>
                            <div className="flex flex-col gap-0.5">
                              <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[9px] uppercase tracking-wider">Valuation</p>
                              <p className="text-black font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium">{formatCompact(asset.totalValuation)}</p>
                            </div>
                            <div className="flex flex-col gap-0.5">
                              <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[9px] uppercase tracking-wider">Available</p>
                              <p className="text-black font-[family-name:var(--font-google-sans)] text-xs md:text-sm font-medium">{asset.sharesToSell.toLocaleString()}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-black/10">
                            <span className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">
                              <span className="font-medium text-black">{asset.sharesToSell.toLocaleString()}</span>/{asset.totalShares.toLocaleString()} shares avail
                            </span>
                          </div>

                          <button className="w-full flex justify-center items-center gap-1.5 px-3 py-2.5 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-[10px] md:text-xs font-medium uppercase transition-all hover:bg-black/90 active:scale-[0.98]">
                            Buy Shares
                          </button>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Activity Sidebar (desktop) ── */}
            <div className="hidden xl:block w-[320px] shrink-0">
              <div className="sticky top-24">
                <div className="bg-white rounded-[20px] border border-black/10 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-black font-[family-name:var(--font-google-sans)] text-sm font-semibold">Live Activity</h3>
                    <span className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                      <span className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">{wsConnected ? 'Live' : 'Connecting…'}</span>
                    </span>
                  </div>
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {activity.length === 0 ? (
                      <p className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs text-center py-8">
                        Waiting for activity…
                      </p>
                    ) : activity.map((item) => {
                      const config = activityConfig[item.type] ?? activityConfig.buy;
                      return (
                        <div key={item.id} className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-full ${config.bg} flex items-center justify-center shrink-0`}>
                            <span className={`text-xs font-bold ${config.color}`}>{config.icon}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-black font-[family-name:var(--font-google-sans)] text-xs leading-tight">
                              <span className="font-medium font-mono text-[10px]">{item.user}</span>
                              <span className="text-black/50"> bought </span>
                              <span className="font-medium">{item.shares} shares</span>
                            </p>
                            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] mt-0.5">
                              {item.assetName} &middot; {formatCurrency(item.price)}/share
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Mobile Activity Feed ── */}
      {tab === 'primary' && (
        <div className="xl:hidden flex w-full justify-center items-start px-4 md:px-15 pb-8">
          <div className="max-w-[1392px] w-full">
            <div className="bg-white rounded-[20px] border border-black/10 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-black font-[family-name:var(--font-google-sans)] text-sm font-semibold">Live Activity</h3>
                <span className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                  <span className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">{wsConnected ? 'Live' : 'Connecting…'}</span>
                </span>
              </div>
              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {activity.length === 0 ? (
                  <p className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs text-center py-6">Waiting for activity…</p>
                ) : activity.slice(0, 6).map((item) => {
                  const config = activityConfig[item.type] ?? activityConfig.buy;
                  return (
                    <div key={item.id} className="flex items-start gap-3">
                      <div className={`w-7 h-7 rounded-full ${config.bg} flex items-center justify-center shrink-0`}>
                        <span className={`text-[10px] font-bold ${config.color}`}>{config.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-black font-[family-name:var(--font-google-sans)] text-xs leading-tight">
                          <span className="font-mono text-[10px]">{item.user}</span>
                          <span className="text-black/50"> bought </span>
                          <span className="font-medium">{item.shares} shares</span>
                        </p>
                        <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] mt-0.5">
                          {item.assetName} &middot; {formatCurrency(item.price)}/share
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Secondary / Resale Market ═══ */}
      {tab === 'secondary' && (
        <div className="flex w-full justify-center items-start px-4 md:px-15 pb-12 md:pb-20">
          <div className="flex max-w-[1392px] w-full flex-col gap-4">
            <div className="flex items-center justify-between pb-2">
              <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-base font-medium">
                Shareholders selling their positions
              </p>
              <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs md:text-sm">
                {secondaryLoading ? '…' : secondaryListings.length} listing{secondaryListings.length !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Table Header */}
            <div className="hidden md:flex items-center gap-4 px-6 py-3 rounded-t-[14px] bg-slate-900/5">
              <p className="flex-[2] text-black/50 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider">Asset</p>
              <p className="flex-1 text-black/50 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider">Seller</p>
              <p className="flex-1 text-black/50 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider text-right">Available</p>
              <p className="flex-1 text-black/50 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider text-right">Ask Price</p>
              <p className="flex-1 text-black/50 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider text-right">Listed</p>
              <p className="w-[120px] text-black/50 font-[family-name:var(--font-google-sans)] text-xs uppercase tracking-wider text-right">Action</p>
            </div>

            {/* Loading skeleton */}
            {secondaryLoading && (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-[60px] bg-white rounded-[12px] border border-black/10 animate-pulse" />
                ))}
              </div>
            )}

            {/* Empty state */}
            {!secondaryLoading && secondaryListings.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-sm">No active resale listings.</p>
                <p className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs mt-1">Be the first to list your shares!</p>
              </div>
            )}

            {/* Listing rows */}
            {!secondaryLoading && secondaryListings.map((listing) => {
              const assetName = listing.asset?.name ?? `Token #${listing.tokenId}`;
              const sellerShort = `${listing.sellerAddress.slice(0, 6)}…${listing.sellerAddress.slice(-4)}`;
              const listedDate = new Date(listing.createdAt);
              const timeAgo = Math.floor((Date.now() - listedDate.getTime()) / 3600000);
              const listedStr = timeAgo < 1 ? 'Just now' : timeAgo < 24 ? `${timeAgo}h ago` : `${Math.floor(timeAgo / 24)}d ago`;

              return (
                <div key={listing.id}>
                  {/* Desktop row */}
                  <div className="hidden md:flex items-center gap-4 px-6 py-4 border-b border-black/10 hover:bg-slate-900/[0.02] transition-colors">
                    <div className="flex-[2] flex flex-col">
                      <Link href={`/marketplace/${listing.tokenId}`} className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium hover:underline">{assetName}</Link>
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs font-mono">#{listing.tokenId}</p>
                    </div>
                    <p className="flex-1 text-black/70 font-[family-name:var(--font-google-sans)] text-xs font-mono">{sellerShort}</p>
                    <div className="flex-1 flex flex-col items-end">
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">{listing.remaining}</p>
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">of {listing.totalShares}</p>
                    </div>
                    <div className="flex-1 flex flex-col items-end">
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">{formatCurrency(listing.pricePerShare)}</p>
                    </div>
                    <p className="flex-1 text-black/50 font-[family-name:var(--font-google-sans)] text-xs text-right">{listedStr}</p>
                    <div className="w-[120px] flex justify-end">
                      <button
                        onClick={() => setBuyModalListing(listing)}
                        className="px-4 py-2 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-xs font-medium uppercase hover:bg-black/90 transition-colors"
                      >
                        Buy
                      </button>
                    </div>
                  </div>

                  {/* Mobile card */}
                  <div className="flex md:hidden flex-col gap-3 p-4 border-b border-black/10">
                    <div className="flex justify-between items-start">
                      <div>
                        <Link href={`/marketplace/${listing.tokenId}`} className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">{assetName}</Link>
                        <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] font-mono">#{listing.tokenId} · {sellerShort}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-4">
                        <div>
                          <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[9px] uppercase">Available</p>
                          <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium">{listing.remaining}/{listing.totalShares}</p>
                        </div>
                        <div>
                          <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[9px] uppercase">Ask Price</p>
                          <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium">{formatCurrency(listing.pricePerShare)}</p>
                        </div>
                        <div>
                          <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[9px] uppercase">Listed</p>
                          <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs">{listedStr}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setBuyModalListing(listing)}
                        className="px-4 py-2 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-[10px] font-medium uppercase hover:bg-black/90 transition-colors"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Sell CTA */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mt-6 p-6 md:p-8 rounded-[20px] md:rounded-[24px] bg-[#6E98FB] gap-4">
              <div className="flex flex-col gap-2">
                <p className="text-white font-[family-name:var(--font-google-sans)] text-base md:text-xl font-medium">
                  Own shares you want to sell?
                </p>
                <p className="text-white/70 font-[family-name:var(--font-google-sans)] text-xs md:text-sm">
                  Go to an asset page and use the Sell tab to list your shares on the resale market.
                </p>
              </div>
              <Link
                href="/marketplace"
                onClick={() => setTab('primary')}
                className="flex items-center gap-1.5 px-6 py-4 rounded-[10px] bg-white text-black font-[family-name:var(--font-google-sans)] text-sm font-medium uppercase hover:bg-white/90 transition-colors shrink-0"
              >
                Browse Assets
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Bottom CTA ═══ */}
      <div className="flex justify-center items-center px-4 md:px-15 pb-12 md:pb-20">
        <div className="flex max-w-[1392px] w-full p-6 md:p-15 rounded-[24px] md:rounded-[36px] bg-black flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col gap-4 max-w-full md:max-w-[600px]">
            <p className="text-white font-[family-name:var(--font-bricolage)] text-[24px] md:text-[44px] font-normal leading-tight md:leading-normal">
              Ready to own a piece of the real world?
            </p>
            <p className="text-white/70 font-[family-name:var(--font-google-sans)] text-sm md:text-base font-normal leading-normal">
              Create your first asset, buy shares in existing ones, or list
              your own for sale. Clue makes shared ownership simple.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-6 py-4 rounded-[10px] bg-white text-black font-[family-name:var(--font-google-sans)] text-sm font-medium uppercase">
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
