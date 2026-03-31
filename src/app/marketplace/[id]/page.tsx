'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { useWallets, usePrivy } from '@privy-io/react-auth';
import { createPublicClient, encodeFunctionData, http, parseUnits, decodeEventLog } from 'viem';
import { bscTestnet } from 'viem/chains';
import { io, Socket } from 'socket.io-client';
import { formatCurrency, formatCompact } from '@/lib/utils';
import {
  CONTRACTS,
  BNB_TESTNET_RPC,
  MOCK_BUSD_ABI,
  CLUE_RWA_BUY_ABI,
  CLUE_MARKETPLACE_ABI,
} from '@/lib/contracts';

/* ═══ Types ═══ */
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
  documents: { name?: string; type?: string; url?: string; rootHash?: string }[];
  status: string;
  txHash: string | null;
  createdAt: string;
}

interface ActivityItem {
  id: string;
  type: 'buy';
  user: string;
  assetId: string;
  assetName: string;
  shares: number;
  price: number;
  txHash: string;
  timestamp: string;
}

/* ═══ Constants ═══ */
const typeStyles: Record<string, { bg: string; text: string }> = {
  property: { bg: 'bg-blue-500/20', text: 'text-blue-300' },
  business: { bg: 'bg-emerald-500/20', text: 'text-emerald-300' },
  investment: { bg: 'bg-amber-500/20', text: 'text-amber-300' },
};

const activityCfg = {
  buy: { icon: '\u2191', color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
};

const BACKEND = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

/** Estimate gas via eth_estimateGas, add 20% buffer */
async function estimateGas(
  provider: { request: (args: { method: string; params: unknown[] }) => Promise<unknown> },
  tx: { from: string; to: string; data: string; value?: string },
): Promise<string> {
  const estimate = await provider.request({
    method: 'eth_estimateGas',
    params: [tx],
  }) as string;
  const gas = BigInt(estimate);
  const buffered = gas + gas / BigInt(5); // +20%
  return `0x${buffered.toString(16)}`;
}

/* ═══ Page Component ═══ */
export default function AssetDetailPage() {
  const params = useParams();
  const tokenId = params.id as string;

  const { getAccessToken, authenticated } = usePrivy();
  const { wallets } = useWallets();

  const [asset, setAsset] = useState<DbAsset | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [tradeTab, setTradeTab] = useState<'buy' | 'sell'>('buy');
  const [tradeAmount, setTradeAmount] = useState('');
  const [buyStage, setBuyStage] = useState<'idle' | 'approving' | 'buying' | 'confirming' | 'done' | 'error' | 'listing'>('idle');
  const [buyError, setBuyError] = useState('');
  const [buyTxHash, setBuyTxHash] = useState('');

  // Sell tab state
  const [sellShares, setSellShares] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [sellStage, setSellStage] = useState<'idle' | 'approving' | 'listing' | 'confirming' | 'done' | 'error'>('idle');
  const [sellError, setSellError] = useState('');
  const [sellTxHash, setSellTxHash] = useState('');
  const [ownedShares, setOwnedShares] = useState<number | null>(null);

  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [wsConnected, setWsConnected] = useState(false);

  /* Fetch asset */
  useEffect(() => {
    fetch(`${BACKEND}/api/v1/assets/${tokenId}`)
      .then((r) => {
        if (!r.ok) { setNotFound(true); return null; }
        return r.json();
      })
      .then((data: DbAsset | null) => {
        if (data) {
          data.documents = Array.isArray(data.documents) ? data.documents : [];
          setAsset(data);
          setSellPrice(String(data.pricePerShare));
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [tokenId]);

  /* Fetch owned shares when sell tab selected */
  useEffect(() => {
    if (tradeTab !== 'sell' || !asset) return;
    const embeddedWallet = wallets.find((w) => w.walletClientType === 'privy');
    if (!embeddedWallet) return;
    const publicClient = createPublicClient({ chain: bscTestnet, transport: http(BNB_TESTNET_RPC) });
    publicClient.readContract({
      address: CONTRACTS.CLUE_RWA,
      abi: CLUE_RWA_BUY_ABI,
      functionName: 'balanceOf',
      args: [embeddedWallet.address as `0x${string}`, BigInt(tokenId)],
    }).then((bal) => {
      setOwnedShares(Number(bal as bigint));
    }).catch(() => setOwnedShares(0));
  }, [tradeTab, asset, wallets, tokenId]);

  /* WebSocket: live activity for this asset */
  useEffect(() => {
    const socket: Socket = io(`${BACKEND}/events`, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => setWsConnected(true));
    socket.on('disconnect', () => setWsConnected(false));
    socket.on('activity', (event: ActivityItem) => {
      if (event.assetId === tokenId) {
        setActivity((prev) => [event, ...prev].slice(0, 20));
      }
    });
    return () => { socket.disconnect(); };
  }, [tokenId]);

  const sharesNum = parseInt(tradeAmount) || 0;
  const totalCost = sharesNum * (asset?.pricePerShare ?? 0);

  /* Buy flow */
  const handleBuy = useCallback(async () => {
    if (!asset || sharesNum <= 0) return;
    setBuyError('');
    setBuyTxHash('');

    try {
      const embeddedWallet = wallets.find((w) => w.walletClientType === 'privy');
      if (!embeddedWallet) throw new Error('No embedded wallet found. Please log in.');

      try { await embeddedWallet.switchChain(97); } catch { /* non-fatal */ }
      const provider = await embeddedWallet.getEthereumProvider();
      const from = embeddedWallet.address as `0x${string}`;

      const publicClient = createPublicClient({
        chain: bscTestnet,
        transport: http(BNB_TESTNET_RPC),
      });

      setBuyStage('approving');

      // Read price, fee, allowance, gasPrice, balance — all at once from the chain
      const [onChainAsset, feeBps, currentAllowance, gasPrice, busdBalance] = await Promise.all([
        publicClient.readContract({
          address: CONTRACTS.CLUE_RWA,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'assets',
          args: [BigInt(tokenId)],
        }),
        publicClient.readContract({
          address: CONTRACTS.CLUE_RWA,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'platformFeeBps',
        }),
        publicClient.readContract({
          address: CONTRACTS.MOCK_BUSD,
          abi: MOCK_BUSD_ABI,
          functionName: 'allowance',
          args: [from, CONTRACTS.CLUE_RWA],
        }),
        publicClient.getGasPrice(),
        publicClient.readContract({
          address: CONTRACTS.MOCK_BUSD,
          abi: MOCK_BUSD_ABI,
          functionName: 'balanceOf',
          args: [from],
        }),
      ]);

      // assets() tuple: [creator, name, assetType, totalShares, primarySaleShares, pricePerShare, ...]
      const onChainPrice = (onChainAsset as readonly unknown[])[5] as bigint;
      const subtotal = BigInt(sharesNum) * onChainPrice;
      const fee = (subtotal * (feeBps as bigint)) / BigInt(10_000);
      const totalWithFee = subtotal + fee;
      // Use gasPrice for both EIP-1559 fields so Privy can't override with zeros
      const feeHex = `0x${gasPrice.toString(16)}` as `0x${string}`;

      console.log('[buy] pre-flight check', {
        from,
        tokenId,
        shares: sharesNum,
        onChainPrice: onChainPrice.toString(),
        feeBps: (feeBps as bigint).toString(),
        subtotal: subtotal.toString(),
        fee: fee.toString(),
        totalWithFee: totalWithFee.toString(),
        currentAllowance: (currentAllowance as bigint).toString(),
        busdBalance: (busdBalance as bigint).toString(),
        gasPrice: gasPrice.toString(),
      });

      if ((busdBalance as bigint) < totalWithFee) {
        throw new Error(
          `Insufficient BUSD balance. You have ${(busdBalance as bigint).toString()} wei but need ${totalWithFee.toString()} wei. ` +
          `Go to the console to mint test BUSD first.`
        );
      }

      if ((currentAllowance as bigint) < totalWithFee) {
        const approveData = encodeFunctionData({
          abi: MOCK_BUSD_ABI,
          functionName: 'approve',
          args: [CONTRACTS.CLUE_RWA, totalWithFee],
        });
        console.log('[buy] approving', { spender: CONTRACTS.CLUE_RWA, amount: totalWithFee.toString() });
        const approveGas = await estimateGas(provider, { from, to: CONTRACTS.MOCK_BUSD, data: approveData });
        const approveHash = await provider.request({
          method: 'eth_sendTransaction',
          params: [{ from, to: CONTRACTS.MOCK_BUSD, data: approveData, gas: approveGas, maxFeePerGas: feeHex, maxPriorityFeePerGas: feeHex }],
        }) as `0x${string}`;
        console.log('[buy] approve hash:', approveHash);
        const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveHash, timeout: 60_000 });
        console.log('[buy] approve receipt status:', approveReceipt.status);
        if (approveReceipt.status === 'reverted') {
          throw new Error('BUSD approval transaction reverted on-chain.');
        }

        // Re-read allowance to confirm the approve is visible on-chain
        const confirmedAllowance = await publicClient.readContract({
          address: CONTRACTS.MOCK_BUSD,
          abi: MOCK_BUSD_ABI,
          functionName: 'allowance',
          args: [from, CONTRACTS.CLUE_RWA],
        }) as bigint;
        console.log('[buy] confirmed allowance after approve:', confirmedAllowance.toString(), 'needed:', totalWithFee.toString());
        if (confirmedAllowance < totalWithFee) {
          throw new Error(`Allowance still insufficient after approval. Got ${confirmedAllowance}, need ${totalWithFee}. Please try again.`);
        }
      } else {
        console.log('[buy] allowance already sufficient, skipping approve');
      }

      setBuyStage('buying');
      console.log('[buy] sending buyPrimaryShares', { tokenId, shares: sharesNum, totalWithFee: totalWithFee.toString() });
      const buyData = encodeFunctionData({
        abi: CLUE_RWA_BUY_ABI,
        functionName: 'buyPrimaryShares',
        args: [BigInt(tokenId), BigInt(sharesNum)],
      });
      const buyGas = await estimateGas(provider, { from, to: CONTRACTS.CLUE_RWA, data: buyData });
      const buyHash = await provider.request({
        method: 'eth_sendTransaction',
        params: [{ from, to: CONTRACTS.CLUE_RWA, data: buyData, gas: buyGas, maxFeePerGas: feeHex, maxPriorityFeePerGas: feeHex }],
      }) as `0x${string}`;

      setBuyStage('confirming');
      const buyReceipt = await publicClient.waitForTransactionReceipt({ hash: buyHash, timeout: 120_000 });
      console.log('[buy] buy receipt status:', buyReceipt.status, 'hash:', buyHash);
      if (buyReceipt.status === 'reverted') {
        throw new Error(`buyPrimaryShares reverted on-chain. Check BSCScan: https://testnet.bscscan.com/tx/${buyHash}`);
      }
      setBuyTxHash(buyHash);

      const accessToken = await getAccessToken();
      console.log('[buy] posting to backend', { tokenId, shares: sharesNum, pricePerShare: asset.pricePerShare, txHash: buyHash });
      const buyRes = await fetch(`${BACKEND}/api/v1/assets/${tokenId}/buy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          buyerAddress: embeddedWallet.address,
          shares: sharesNum,
          pricePerShare: asset.pricePerShare,
          txHash: buyHash,
        }),
      });
      console.log('[buy] backend response status:', buyRes.status);

      const refreshRes = await fetch(`${BACKEND}/api/v1/assets/${tokenId}`);
      const refreshed = await refreshRes.json().catch(() => null);
      if (refreshed && !refreshed.error) {
        refreshed.documents = Array.isArray(refreshed.documents) ? refreshed.documents : [];
        setAsset(refreshed);
      }

      setBuyStage('done');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transaction failed';
      setBuyError(msg);
      setBuyStage('error');
    }
  }, [asset, sharesNum, totalCost, wallets, tokenId, getAccessToken]);

  /* Sell / List flow */
  const handleSell = useCallback(async () => {
    if (!asset) return;
    const sharesToList = parseInt(sellShares) || 0;
    const listingPrice = parseFloat(sellPrice) || 0;
    if (sharesToList <= 0 || listingPrice <= 0) return;

    setSellError('');
    setSellTxHash('');

    try {
      const embeddedWallet = wallets.find((w) => w.walletClientType === 'privy');
      if (!embeddedWallet) throw new Error('No embedded wallet found. Please log in.');

      try { await embeddedWallet.switchChain(97); } catch { /* non-fatal */ }
      const provider = await embeddedWallet.getEthereumProvider();
      const from = embeddedWallet.address as `0x${string}`;

      const publicClient = createPublicClient({
        chain: bscTestnet,
        transport: http(BNB_TESTNET_RPC),
      });

      // Check/set approval for marketplace
      setSellStage('approving');
      const [isApproved, sellGasPrice] = await Promise.all([
        publicClient.readContract({
          address: CONTRACTS.CLUE_RWA,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'isApprovedForAll',
          args: [from, CONTRACTS.CLUE_MARKETPLACE],
        }),
        publicClient.getGasPrice(),
      ]);
      const feeHex = `0x${sellGasPrice.toString(16)}` as `0x${string}`;

      if (!isApproved) {
        const approveData = encodeFunctionData({
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'setApprovalForAll',
          args: [CONTRACTS.CLUE_MARKETPLACE, true],
        });
        const sellApproveGas = await estimateGas(provider, { from, to: CONTRACTS.CLUE_RWA, data: approveData });
        const approveHash = await provider.request({
          method: 'eth_sendTransaction',
          params: [{ from, to: CONTRACTS.CLUE_RWA, data: approveData, gas: sellApproveGas, maxFeePerGas: feeHex, maxPriorityFeePerGas: feeHex }],
        }) as `0x${string}`;
        await publicClient.waitForTransactionReceipt({ hash: approveHash, timeout: 60_000 });

        // Re-read approval to confirm it's visible on-chain before proceeding
        const confirmedApproval = await publicClient.readContract({
          address: CONTRACTS.CLUE_RWA,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'isApprovedForAll',
          args: [from, CONTRACTS.CLUE_MARKETPLACE],
        });
        if (!confirmedApproval) {
          throw new Error('Marketplace approval not yet visible on-chain. Please try again in a few seconds.');
        }
      }

      // Pre-check: verify the user owns enough shares
      const userBalance = await publicClient.readContract({
        address: CONTRACTS.CLUE_RWA,
        abi: CLUE_RWA_BUY_ABI,
        functionName: 'balanceOf',
        args: [from, BigInt(tokenId)],
      }) as bigint;
      if (userBalance < BigInt(sharesToList)) {
        throw new Error(`Insufficient shares. You own ${userBalance.toString()} share(s) but tried to list ${sharesToList}.`);
      }

      // Create listing
      setSellStage('listing');
      const priceWei = parseUnits(listingPrice.toFixed(18), 18);
      const listData = encodeFunctionData({
        abi: CLUE_MARKETPLACE_ABI,
        functionName: 'createListing',
        args: [BigInt(tokenId), BigInt(sharesToList), priceWei],
      });
      const listGas = await estimateGas(provider, { from, to: CONTRACTS.CLUE_MARKETPLACE, data: listData });
      const listHash = await provider.request({
        method: 'eth_sendTransaction',
        params: [{ from, to: CONTRACTS.CLUE_MARKETPLACE, data: listData, gas: listGas, maxFeePerGas: feeHex, maxPriorityFeePerGas: feeHex }],
      }) as `0x${string}`;

      setSellStage('confirming');
      const receipt = await publicClient.waitForTransactionReceipt({ hash: listHash, timeout: 120_000 });
      if (receipt.status === 'reverted') {
        // Try to decode the revert reason via eth_call
        let reason = 'unknown reason';
        try {
          await publicClient.simulateContract({
            address: CONTRACTS.CLUE_MARKETPLACE,
            abi: CLUE_MARKETPLACE_ABI,
            functionName: 'createListing',
            args: [BigInt(tokenId), BigInt(sharesToList), priceWei],
            account: from,
          });
        } catch (simErr: unknown) {
          reason = simErr instanceof Error ? simErr.message : String(simErr);
        }
        throw new Error(`createListing failed: ${reason}`);
      }
      setSellTxHash(listHash);

      // Decode Listed event to get listingId
      let listingId = '0';
      for (const log of receipt.logs) {
        try {
          const decoded = decodeEventLog({
            abi: CLUE_MARKETPLACE_ABI,
            data: log.data,
            topics: log.topics,
            eventName: 'Listed',
          });
          if (decoded && decoded.args) {
            listingId = String((decoded.args as { listingId: bigint }).listingId);
          }
          break;
        } catch { /* not this log */ }
      }

      // Notify backend
      const accessToken = await getAccessToken();
      await fetch(`${BACKEND}/api/v1/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          onChainId: listingId,
          tokenId,
          sellerAddress: embeddedWallet.address,
          shares: sharesToList,
          pricePerShare: listingPrice,
          txHash: listHash,
        }),
      });

      setSellStage('done');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transaction failed';
      setSellError(msg);
      setSellStage('error');
    }
  }, [asset, sellShares, sellPrice, wallets, tokenId, getAccessToken]);

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin" />
        <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm">Loading asset…</p>
      </div>
    );
  }

  /* ── Not Found ── */
  if (notFound || !asset) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-4">
        <div className="w-20 h-20 rounded-full bg-slate-900/5 flex items-center justify-center">
          <svg className="w-8 h-8 text-black/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 className="text-black font-[family-name:var(--font-bricolage)] text-2xl font-medium">Asset Not Found</h1>
        <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm text-center max-w-md">
          The asset with ID &ldquo;{tokenId}&rdquo; does not exist or has been removed from the marketplace.
        </p>
        <Link
          href="/marketplace"
          className="px-6 py-3 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-sm font-medium uppercase hover:bg-black/90 transition-colors">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const ts = typeStyles[asset.assetType.toLowerCase()] ?? { bg: 'bg-white/15', text: 'text-white' };

  return (
    <div className="font-[family-name:var(--font-google-sans)]">
      {/* ═══ Hero Banner ═══ */}
      <div
        className="relative w-full overflow-visible"
        style={{
          minHeight: '360px',
          background: asset.imageUrl
            ? `linear-gradient(0deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.3) 60%, rgba(0,0,0,0.15) 100%), url('${asset.imageUrl}')`
            : 'linear-gradient(135deg, #000000 0%, #1a1a1a 100%)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}>
        <div className="flex w-full justify-center items-end px-4 md:px-15 pb-14 pt-[100px] md:pt-[120px]">
          <div className="max-w-[1392px] w-full flex flex-col gap-4">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-white/60 text-xs">
              <Link href="/marketplace" className="hover:text-white transition-colors">Marketplace</Link>
              <span>/</span>
              <span className="text-white">{asset.name}</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${ts.bg} ${ts.text}`}>
                    {asset.assetType}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-300 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                    Active
                  </span>
                  {asset.kycRequired && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300">
                      KYC Required
                    </span>
                  )}
                </div>
                <h1 className="text-white text-2xl md:text-4xl font-normal leading-tight font-[family-name:var(--font-bricolage)]">{asset.name}</h1>
                <div className="flex items-center gap-4 text-white/70 text-sm">
                  {asset.location && <span>{asset.location}</span>}
                  {asset.location && <span className="text-white/30">|</span>}
                  <span className="font-mono text-xs">Token #{asset.tokenId}</span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-white/60 text-xs uppercase tracking-wider">Share Price</p>
                  <p className="text-white text-2xl md:text-3xl font-medium">{formatCurrency(asset.pricePerShare)}</p>
                  <p className="text-white/60 text-xs mt-1">BUSD · BNB Chain</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ Stats Row ═══ */}
      <div className="relative z-10 flex w-full justify-center items-center -mt-8 px-4 md:px-15">
        <div className="max-w-[1392px] w-full grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          {[
            { label: 'Total Valuation', value: formatCompact(asset.totalValuation) },
            { label: 'Share Price', value: formatCurrency(asset.pricePerShare) },
            { label: 'Total Shares', value: asset.totalShares.toLocaleString() },
            { label: 'Available', value: `${asset.sharesToSell.toLocaleString()}` },
            { label: 'Documents', value: String(asset.documents.length) },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-[16px] p-4 border border-black/10 flex flex-col gap-1">
              <p className="text-black/50 text-[10px] uppercase tracking-wider">{stat.label}</p>
              <p className="text-lg md:text-xl font-medium text-black font-[family-name:var(--font-bricolage)]">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ═══ Main Content: Two Columns ═══ */}
      <div className="flex w-full justify-center items-start px-4 md:px-15 pt-8 md:pt-10 pb-16 md:pb-24">
        <div className="max-w-[1392px] w-full flex flex-col lg:flex-row gap-8">

          {/* ── Mobile: Trade Panel first ── */}
          <div className="lg:hidden">
            <TradePanelWidget
              asset={asset}
              tradeTab={tradeTab}
              setTradeTab={setTradeTab}
              tradeAmount={tradeAmount}
              setTradeAmount={setTradeAmount}
              sharesNum={sharesNum}
              totalCost={totalCost}
              buyStage={buyStage}
              buyError={buyError}
              buyTxHash={buyTxHash}
              onBuy={handleBuy}
              authenticated={authenticated}
              sellShares={sellShares}
              setSellShares={setSellShares}
              sellPrice={sellPrice}
              setSellPrice={setSellPrice}
              sellStage={sellStage}
              sellError={sellError}
              sellTxHash={sellTxHash}
              onSell={handleSell}
              ownedShares={ownedShares}
            />
          </div>

          {/* ══ LEFT COLUMN ══ */}
          <div className="flex-1 min-w-0 flex flex-col gap-8">

            {/* About Section */}
            <div className="bg-white rounded-[20px] border border-black/10 p-5 md:p-6">
              <h2 className="text-black text-base font-semibold font-[family-name:var(--font-bricolage)] mb-4">About This Asset</h2>
              <p className="text-black/70 text-sm leading-relaxed mb-6">
                {asset.description ?? 'No description provided.'}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: 'Created', value: new Date(asset.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) },
                  { label: 'Token Standard', value: 'ERC-1155' },
                  { label: 'Chain', value: 'BNB Smart Chain' },
                  { label: 'Settlement', value: 'BUSD' },
                  { label: 'Token ID', value: `#${asset.tokenId}` },
                  ...(asset.txHash ? [{ label: 'Creation Tx', value: `${asset.txHash.slice(0, 8)}…${asset.txHash.slice(-4)}` }] : []),
                ].map((detail, i) => (
                  <div key={i} className="flex flex-col gap-1">
                    <p className="text-black/40 text-[10px] uppercase tracking-wider">{detail.label}</p>
                    <p className="text-black text-sm font-medium font-mono">{detail.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Share Allocation */}
            <div className="bg-white rounded-[20px] border border-black/10 p-5 md:p-6">
              <h2 className="text-black text-base font-semibold font-[family-name:var(--font-bricolage)] mb-4">Share Allocation</h2>
              <div className="flex w-full h-5 rounded-full overflow-hidden mb-4 bg-slate-100">
                <div
                  className="h-full bg-black transition-all duration-700"
                  style={{ width: `${Math.max(0, Math.min(100, ((asset.totalShares - asset.sharesToSell) / asset.totalShares) * 100))}%` }}
                />
                <div
                  className="h-full bg-[#6E98FB]"
                  style={{ width: `${Math.max(0, Math.min(100, (asset.sharesToSell / asset.totalShares) * 100))}%` }}
                />
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-black" />
                  <p className="text-black/70 text-xs">Sold — {(asset.totalShares - asset.sharesToSell).toLocaleString()} shares</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#6E98FB]" />
                  <p className="text-black/70 text-xs">Available — {asset.sharesToSell.toLocaleString()} shares</p>
                </div>
              </div>
            </div>

            {/* Documents */}
            {asset.documents.length > 0 && (
              <div className="bg-white rounded-[20px] border border-black/10 p-5 md:p-6">
                <h2 className="text-black text-base font-semibold font-[family-name:var(--font-bricolage)] mb-4">Supporting Documents</h2>
                <div className="space-y-3">
                  {asset.documents.map((doc, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-[12px] bg-slate-900/[0.03]">
                      <div className="w-8 h-8 rounded-[8px] bg-black/5 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4 text-black/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-black text-xs font-medium truncate">{doc.name ?? 'Document'}</p>
                        {doc.rootHash && (
                          <p className="text-black/40 text-[10px] font-mono truncate">0G: {doc.rootHash.slice(0, 16)}…</p>
                        )}
                      </div>
                      {doc.rootHash && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[9px] font-medium shrink-0">0G Verified</span>
                      )}
                      {doc.url && (
                        <a href={doc.url} target="_blank" rel="noreferrer" className="text-black/50 hover:text-black transition-colors shrink-0">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Activity */}
            <div className="bg-white rounded-[20px] border border-black/10 p-5 md:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-black text-base font-semibold font-[family-name:var(--font-bricolage)]">Recent Activity</h2>
                <span className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                  <span className="text-black/40 text-[10px]">{wsConnected ? 'Live' : 'Connecting…'}</span>
                </span>
              </div>
              {activity.length === 0 ? (
                <p className="text-black/40 text-sm">No activity yet. Be the first to buy shares.</p>
              ) : (
                <div className="space-y-3">
                  {activity.map((item) => {
                    const cfg = activityCfg.buy;
                    return (
                      <div key={item.id} className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full ${cfg.bg} flex items-center justify-center shrink-0`}>
                          <span className={`text-xs font-bold ${cfg.color}`}>{cfg.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-black text-xs">
                            <span className="font-mono text-[10px]">{item.user}</span>
                            <span className="text-black/50"> bought </span>
                            <span className="font-medium">{item.shares} shares</span>
                            <span className="text-black/40"> at {formatCurrency(item.price)}</span>
                          </p>
                        </div>
                        <p className="text-black/40 text-[10px] shrink-0">{new Date(item.timestamp).toLocaleTimeString()}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ══ RIGHT COLUMN (sticky) ══ */}
          <div className="hidden lg:flex w-[380px] shrink-0 flex-col gap-8">
            <div className="sticky top-24 flex flex-col gap-8">
              <TradePanelWidget
                asset={asset}
                tradeTab={tradeTab}
                setTradeTab={setTradeTab}
                tradeAmount={tradeAmount}
                setTradeAmount={setTradeAmount}
                sharesNum={sharesNum}
                totalCost={totalCost}
                buyStage={buyStage}
                buyError={buyError}
                buyTxHash={buyTxHash}
                onBuy={handleBuy}
                authenticated={authenticated}
                sellShares={sellShares}
                setSellShares={setSellShares}
                sellPrice={sellPrice}
                setSellPrice={setSellPrice}
                sellStage={sellStage}
                sellError={sellError}
                sellTxHash={sellTxHash}
                onSell={handleSell}
                ownedShares={ownedShares}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TRADE PANEL WIDGET
   ═══════════════════════════════════════════════════════════════ */
type BuyStage = 'idle' | 'approving' | 'buying' | 'confirming' | 'done' | 'error' | 'listing';
type SellStage = 'idle' | 'approving' | 'listing' | 'confirming' | 'done' | 'error';

interface TradePanelProps {
  asset: DbAsset;
  tradeTab: 'buy' | 'sell';
  setTradeTab: (t: 'buy' | 'sell') => void;
  tradeAmount: string;
  setTradeAmount: (v: string) => void;
  sharesNum: number;
  totalCost: number;
  buyStage: BuyStage;
  buyError: string;
  buyTxHash: string;
  onBuy: () => void;
  authenticated: boolean;
  // Sell
  sellShares: string;
  setSellShares: (v: string) => void;
  sellPrice: string;
  setSellPrice: (v: string) => void;
  sellStage: SellStage;
  sellError: string;
  sellTxHash: string;
  onSell: () => void;
  ownedShares: number | null;
}

const buyStageLabel: Record<BuyStage, string> = {
  idle: '',
  approving: 'Approving BUSD…',
  buying: 'Sending transaction…',
  confirming: 'Confirming on-chain…',
  listing: 'Listing…',
  done: 'Purchase complete!',
  error: '',
};

const sellStageLabel: Record<SellStage, string> = {
  idle: '',
  approving: 'Setting marketplace approval…',
  listing: 'Creating listing on-chain…',
  confirming: 'Confirming on-chain…',
  done: 'Listed successfully!',
  error: '',
};

function TradePanelWidget({
  asset, tradeTab, setTradeTab, tradeAmount, setTradeAmount,
  sharesNum, totalCost, buyStage, buyError, buyTxHash, onBuy, authenticated,
  sellShares, setSellShares, sellPrice, setSellPrice,
  sellStage, sellError, sellTxHash, onSell, ownedShares,
}: TradePanelProps) {
  const buyBusy = buyStage === 'approving' || buyStage === 'buying' || buyStage === 'confirming';
  const sellBusy = sellStage === 'approving' || sellStage === 'listing' || sellStage === 'confirming';

  const sellSharesNum = parseInt(sellShares) || 0;
  const sellPriceNum = parseFloat(sellPrice) || 0;
  const totalReceive = sellSharesNum * sellPriceNum;

  return (
    <div className="bg-white rounded-[20px] border border-black/10 p-5 font-[family-name:var(--font-google-sans)]">
      {/* Tab toggle */}
      <div className="flex rounded-[12px] bg-slate-900/5 p-1 mb-5">
        <button
          onClick={() => setTradeTab('buy')}
          className={`flex-1 py-2.5 rounded-[10px] text-xs font-medium uppercase transition-all duration-200 ${
            tradeTab === 'buy' ? 'bg-black text-white' : 'text-black/60 hover:text-black'
          }`}>
          Buy
        </button>
        <button
          onClick={() => setTradeTab('sell')}
          className={`flex-1 py-2.5 rounded-[10px] text-xs font-medium uppercase transition-all duration-200 ${
            tradeTab === 'sell' ? 'bg-red-500 text-white' : 'text-black/60 hover:text-black'
          }`}>
          Sell
        </button>
      </div>

      {/* BUY TAB */}
      {tradeTab === 'buy' && (
        <>
          {/* Price display */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-black/40 text-[10px] uppercase tracking-wider">Share Price</p>
              <p className="text-black text-xl font-medium">{formatCurrency(asset.pricePerShare)}</p>
            </div>
            <div className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-900/5 text-black/60">
              BUSD
            </div>
          </div>

          {/* Shares input */}
          <div className="mb-4">
            <label className="text-black/50 text-[10px] uppercase tracking-wider block mb-2">
              Number of Shares
            </label>
            <div className="relative">
              <input
                type="number"
                min="1"
                max={asset.sharesToSell}
                value={tradeAmount}
                onChange={(e) => setTradeAmount(e.target.value)}
                placeholder="0"
                disabled={buyBusy}
                className="w-full px-4 py-3 rounded-[12px] bg-slate-900/5 border-0 text-black text-sm font-medium placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/20 transition-all disabled:opacity-50"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {[1, 10, 50, 100].map((q) => (
                  <button
                    key={q}
                    onClick={() => setTradeAmount(q.toString())}
                    disabled={buyBusy}
                    className="px-1.5 py-0.5 rounded-md bg-slate-900/5 text-black/60 text-[9px] font-medium hover:bg-slate-900/10 transition-colors disabled:opacity-50">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Summary */}
          <div className="space-y-2 mb-5 py-3 border-y border-black/10">
            <div className="flex justify-between text-xs">
              <span className="text-black/50">Shares</span>
              <span className="text-black font-medium">{sharesNum}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-black/50">Price per share</span>
              <span className="text-black font-medium">{formatCurrency(asset.pricePerShare)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-black/50">Platform fee (2.5%)</span>
              <span className="text-black/60 font-medium">{formatCurrency(totalCost * 0.025)}</span>
            </div>
            <div className="flex justify-between text-sm pt-1">
              <span className="text-black font-medium">Total (BUSD)</span>
              <span className="text-black font-semibold text-base">{formatCurrency(totalCost * 1.025)}</span>
            </div>
          </div>

          {/* Status messages */}
          {buyBusy && (
            <div className="mb-4 flex items-center gap-2 p-3 rounded-[12px] bg-black/5">
              <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin shrink-0" />
              <p className="text-black text-xs">{buyStageLabel[buyStage]}</p>
            </div>
          )}
          {buyStage === 'done' && (
            <div className="mb-4 p-3 rounded-[12px] bg-emerald-500/10">
              <p className="text-emerald-700 text-xs font-medium">Purchase complete!</p>
              {buyTxHash && (
                <a
                  href={`https://testnet.bscscan.com/tx/${buyTxHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-600 text-[10px] font-mono hover:underline">
                  {buyTxHash.slice(0, 12)}…{buyTxHash.slice(-6)}
                </a>
              )}
            </div>
          )}
          {buyStage === 'error' && buyError && (
            <div className="mb-4 p-3 rounded-[12px] bg-red-500/10">
              <p className="text-red-600 text-xs">{buyError}</p>
            </div>
          )}

          {/* CTA */}
          {!authenticated ? (
            <Link
              href="/login"
              className="block w-full py-3.5 rounded-[10px] bg-black text-white text-sm font-medium uppercase text-center hover:bg-black/90 transition-all">
              Connect Wallet to Buy
            </Link>
          ) : (
            <button
              onClick={onBuy}
              disabled={sharesNum === 0 || buyBusy || buyStage === 'done'}
              className={`w-full py-3.5 rounded-[10px] text-white text-sm font-medium uppercase transition-all duration-200 active:scale-[0.98] bg-black hover:bg-black/90 ${
                (sharesNum === 0 || buyBusy || buyStage === 'done') ? 'opacity-50 cursor-not-allowed' : ''
              }`}>
              {buyBusy ? 'Processing…' : buyStage === 'done' ? 'Purchased!' : `Buy ${sharesNum > 0 ? `${sharesNum} ` : ''}Shares`}
            </button>
          )}
        </>
      )}

      {/* SELL TAB */}
      {tradeTab === 'sell' && (
        <>
          {/* Owned shares */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-black/40 text-[10px] uppercase tracking-wider">Shares You Own</p>
              <p className="text-black text-xl font-medium">
                {ownedShares === null ? (
                  <span className="inline-block w-16 h-5 bg-slate-100 rounded animate-pulse" />
                ) : ownedShares}
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-500">
              Resale
            </div>
          </div>

          {/* Shares to list */}
          <div className="mb-4">
            <label className="text-black/50 text-[10px] uppercase tracking-wider block mb-2">
              Shares to List
            </label>
            <div className="relative">
              <input
                type="number"
                min="1"
                max={ownedShares ?? 0}
                value={sellShares}
                onChange={(e) => setSellShares(e.target.value)}
                placeholder="0"
                disabled={sellBusy}
                className="w-full px-4 py-3 rounded-[12px] bg-slate-900/5 border-0 text-black text-sm font-medium placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/20 transition-all disabled:opacity-50"
              />
              {ownedShares !== null && ownedShares > 0 && (
                <button
                  onClick={() => setSellShares(String(ownedShares))}
                  disabled={sellBusy}
                  className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-slate-900/5 text-black/60 text-[9px] font-medium hover:bg-slate-900/10 transition-colors disabled:opacity-50">
                  MAX
                </button>
              )}
            </div>
          </div>

          {/* Ask price */}
          <div className="mb-4">
            <label className="text-black/50 text-[10px] uppercase tracking-wider block mb-2">
              Ask Price per Share (BUSD)
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={sellPrice}
              onChange={(e) => setSellPrice(e.target.value)}
              disabled={sellBusy}
              className="w-full px-4 py-3 rounded-[12px] bg-slate-900/5 border-0 text-black text-sm font-medium placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/20 transition-all disabled:opacity-50"
            />
          </div>

          {/* Summary */}
          <div className="space-y-2 mb-5 py-3 border-y border-black/10">
            <div className="flex justify-between text-xs">
              <span className="text-black/50">Shares to list</span>
              <span className="text-black font-medium">{sellSharesNum}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-black/50">Ask price</span>
              <span className="text-black font-medium">{formatCurrency(sellPriceNum)}</span>
            </div>
            <div className="flex justify-between text-sm pt-1">
              <span className="text-black font-medium">You&apos;ll receive (BUSD)</span>
              <span className="text-black font-semibold text-base">{formatCurrency(totalReceive)}</span>
            </div>
          </div>

          {/* Sell status messages */}
          {sellBusy && (
            <div className="mb-4 flex items-center gap-2 p-3 rounded-[12px] bg-black/5">
              <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin shrink-0" />
              <p className="text-black text-xs">{sellStageLabel[sellStage]}</p>
            </div>
          )}
          {sellStage === 'done' && (
            <div className="mb-4 p-3 rounded-[12px] bg-emerald-500/10">
              <p className="text-emerald-700 text-xs font-medium">Listing created successfully!</p>
              {sellTxHash && (
                <a
                  href={`https://testnet.bscscan.com/tx/${sellTxHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-600 text-[10px] font-mono hover:underline">
                  {sellTxHash.slice(0, 12)}…{sellTxHash.slice(-6)}
                </a>
              )}
            </div>
          )}
          {sellStage === 'error' && sellError && (
            <div className="mb-4 p-3 rounded-[12px] bg-red-500/10">
              <p className="text-red-600 text-xs">{sellError}</p>
            </div>
          )}

          {/* Sell CTA */}
          {!authenticated ? (
            <Link
              href="/login"
              className="block w-full py-3.5 rounded-[10px] bg-red-500 text-white text-sm font-medium uppercase text-center hover:bg-red-600 transition-all">
              Connect Wallet to Sell
            </Link>
          ) : (
            <button
              onClick={onSell}
              disabled={sellSharesNum <= 0 || sellPriceNum <= 0 || sellBusy || sellStage === 'done' || (ownedShares !== null && sellSharesNum > ownedShares)}
              className={`w-full py-3.5 rounded-[10px] text-white text-sm font-medium uppercase transition-all duration-200 active:scale-[0.98] bg-red-500 hover:bg-red-600 ${
                (sellSharesNum <= 0 || sellPriceNum <= 0 || sellBusy || sellStage === 'done') ? 'opacity-50 cursor-not-allowed' : ''
              }`}>
              {sellBusy ? 'Processing…' : sellStage === 'done' ? 'Listed!' : `List ${sellSharesNum > 0 ? `${sellSharesNum} ` : ''}Shares for Sale`}
            </button>
          )}
        </>
      )}

      <p className="text-black/30 text-[10px] text-center mt-3">
        {asset.sharesToSell.toLocaleString()} shares available · Settlement in BUSD
      </p>

      {asset.kycRequired && (
        <p className="text-amber-600 text-[10px] text-center mt-1">
          ⚠ KYC verification required to purchase
        </p>
      )}
    </div>
  );
}
