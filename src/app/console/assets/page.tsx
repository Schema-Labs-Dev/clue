'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { createPublicClient, encodeFunctionData, http, parseUnits } from 'viem';
import { bscTestnet } from 'viem/chains';
import { AUTH_API_BASE_URL } from '@/lib/auth/constants';
import { formatCurrency } from '@/lib/utils';
import { CONTRACTS, BNB_TESTNET_RPC, CLUE_RWA_BUY_ABI, MOCK_BUSD_ABI } from '@/lib/contracts';

const publicClient = createPublicClient({
  chain: bscTestnet,
  transport: http(BNB_TESTNET_RPC),
});

const BACKEND = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface AssetDocument {
  name: string;
  type: string;
  url: string;
  mimeType: string;
  rootHash?: string;
}

interface Asset {
  id: string;
  tokenId: string;
  name: string;
  assetType: string;
  location?: string;
  description?: string;
  totalValuation: number;
  totalShares: number;
  sharesToSell: number;
  pricePerShare: number;
  kycRequired: boolean;
  imageUrl?: string;
  documents: AssetDocument[];
  status: 'ACTIVE' | 'INACTIVE';
  txHash?: string;
  createdAt: string;
}

const typeColors: Record<string, { bg: string; text: string }> = {
  property:   { bg: 'bg-blue-50',   text: 'text-blue-600' },
  business:   { bg: 'bg-emerald-50', text: 'text-emerald-600' },
  investment: { bg: 'bg-amber-50',  text: 'text-amber-600' },
};

/* ═══ Edit Modal ═══ */
interface EditModalProps {
  asset: Asset;
  onClose: () => void;
  onSaved: (updated: Asset) => void;
}

function EditModal({ asset, onClose, onSaved }: EditModalProps) {
  const { getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageUrl, setImageUrl] = useState(asset.imageUrl ?? '');
  const [pricePerShare, setPricePerShare] = useState(String(asset.pricePerShare));
  const [uploading, setUploading] = useState(false);
  const [stage, setStage] = useState<'idle' | 'on-chain' | 'saving' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  const busy = stage === 'on-chain' || stage === 'saving';

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const token = await getAccessToken();
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${BACKEND}/api/v1/assets/upload-image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token ?? ''}` },
        body: formData,
      });
      if (!res.ok) throw new Error('Image upload failed');
      const { url } = await res.json();
      setImageUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setError('');
    const newPrice = parseFloat(pricePerShare);
    if (isNaN(newPrice) || newPrice <= 0) {
      setError('Invalid price');
      return;
    }

    try {
      const priceChanged = newPrice !== asset.pricePerShare;

      if (priceChanged) {
        setStage('on-chain');
        const embeddedWallet = wallets.find((w) => w.walletClientType === 'privy');
        if (!embeddedWallet) throw new Error('No embedded wallet. Please log in.');
        try { await embeddedWallet.switchChain(97); } catch { /* non-fatal */ }
        const provider = await embeddedWallet.getEthereumProvider();
        const from = embeddedWallet.address as `0x${string}`;
        const priceWei = parseUnits(newPrice.toFixed(18), 18);
        const gasPrice = await publicClient.getGasPrice();
        const feeHex = `0x${gasPrice.toString(16)}` as `0x${string}`;
        const data = encodeFunctionData({
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'updatePrice',
          args: [BigInt(asset.tokenId), priceWei],
        });
        await provider.request({
          method: 'eth_sendTransaction',
          params: [{ from, to: CONTRACTS.CLUE_RWA, data, gas: '0x186A0' /* 100,000 */, maxFeePerGas: feeHex, maxPriorityFeePerGas: feeHex }],
        });
      }

      setStage('saving');
      const token = await getAccessToken();
      const body: { imageUrl?: string; pricePerShare?: number } = {};
      if (imageUrl !== (asset.imageUrl ?? '')) body.imageUrl = imageUrl;
      if (priceChanged) body.pricePerShare = newPrice;

      const res = await fetch(`${BACKEND}/api/v1/assets/${asset.tokenId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token ?? ''}`,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Failed to save changes');
      const updated: Asset = await res.json();
      updated.documents = Array.isArray(updated.documents) ? updated.documents : [];
      setStage('done');
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStage('error');
    }
  }

  const stageMsg: Record<string, string> = {
    'on-chain': 'Updating price on-chain…',
    'saving': 'Saving changes…',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-[480px] bg-white rounded-[20px] border border-black/10 p-6 font-[family-name:var(--font-google-sans)] flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h2 className="text-black text-base font-semibold font-[family-name:var(--font-bricolage)]">Edit Asset</h2>
          <button
            onClick={onClose}
            disabled={busy}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-[#F8F9FA] text-black/50 hover:text-black transition-colors disabled:opacity-50"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2L12 12M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
          </button>
        </div>

        {/* Asset name (read-only) */}
        <div className="p-3 rounded-[12px] bg-[#F8F9FA]">
          <p className="text-black/40 text-[10px] uppercase tracking-wider">Asset</p>
          <p className="text-black text-sm font-medium mt-0.5">{asset.name} <span className="font-mono text-[11px] text-black/40">#{asset.tokenId}</span></p>
        </div>

        {/* Image upload */}
        <div className="flex flex-col gap-2">
          <label className="text-black/50 text-[10px] uppercase tracking-wider">Cover Image</label>
          {imageUrl && (
            <div className="relative w-full h-[120px] rounded-[14px] overflow-hidden bg-black/5">
              <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || busy}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-[12px] border border-dashed border-black/15 text-black/60 text-xs hover:border-black/30 hover:text-black transition-colors disabled:opacity-50"
          >
            {uploading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1v8M3 5l4-4 4 4M2 11h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                {imageUrl ? 'Change Image' : 'Upload Image'}
              </>
            )}
          </button>
        </div>

        {/* Price per share */}
        <div className="flex flex-col gap-2">
          <label className="text-black/50 text-[10px] uppercase tracking-wider">Price Per Share (BUSD)</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={pricePerShare}
            onChange={(e) => setPricePerShare(e.target.value)}
            disabled={busy}
            className="w-full px-4 py-3 rounded-[12px] bg-[#F8F9FA] border-0 text-black text-sm font-medium placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/20 transition-all disabled:opacity-50"
          />
          <p className="text-black/40 text-[10px]">
            Current: {formatCurrency(asset.pricePerShare)} · Changing price will trigger an on-chain transaction
          </p>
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
            <p className="text-emerald-700 text-xs font-medium">Changes saved successfully!</p>
          </div>
        )}
        {(stage === 'error' || error) && (
          <div className="p-3 rounded-[12px] bg-red-500/10">
            <p className="text-red-600 text-xs">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={busy}
            className="flex-1 py-3 rounded-[10px] border border-black/10 text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium hover:text-black hover:border-black/15 transition-colors disabled:opacity-50"
          >
            {stage === 'done' ? 'Close' : 'Cancel'}
          </button>
          {stage !== 'done' && (
            <button
              onClick={handleSave}
              disabled={busy || uploading}
              className="flex-1 py-3 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-black/90 transition-colors disabled:opacity-50"
            >
              {busy ? 'Saving…' : 'Save Changes'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══ Upload Income Modal ═══ */
interface UploadIncomeModalProps {
  asset: Asset;
  onClose: () => void;
}

function UploadIncomeModal({ asset, onClose }: UploadIncomeModalProps) {
  const { getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const [amount, setAmount] = useState('');
  const [busdBalance, setBusdBalance] = useState<number | null>(null);
  const [stage, setStage] = useState<'idle' | 'approving' | 'uploading' | 'done' | 'error'>('idle');
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');

  const embeddedWallet = wallets.find((w) => w.walletClientType === 'privy') ?? wallets[0];
  const walletAddress = embeddedWallet?.address;
  const busy = stage === 'approving' || stage === 'uploading';

  // Load BUSD balance
  useEffect(() => {
    if (!walletAddress) return;
    publicClient
      .readContract({
        address: CONTRACTS.MOCK_BUSD,
        abi: MOCK_BUSD_ABI,
        functionName: 'balanceOf',
        args: [walletAddress as `0x${string}`],
      })
      .then((bal) => setBusdBalance(Number(bal) / 1e18))
      .catch(() => setBusdBalance(null));
  }, [walletAddress]);

  async function handleUpload() {
    setError('');
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      setError('Enter a valid BUSD amount');
      return;
    }
    if (!embeddedWallet || !walletAddress) {
      setError('No wallet connected');
      return;
    }
    if (busdBalance !== null && parsed > busdBalance) {
      setError(`Insufficient BUSD balance (you have ${busdBalance.toFixed(2)})`);
      return;
    }

    try {
      try { await embeddedWallet.switchChain(97); } catch { /* non-fatal */ }
      const provider = await embeddedWallet.getEthereumProvider();
      const from = walletAddress as `0x${string}`;
      const amountWei = parseUnits(parsed.toFixed(18), 18);

      // 1. Pre-flight: check allowance, gasPrice, and eligible shareholders
      const [allowance, gasPrice, onChainAsset, mpBalance] = await Promise.all([
        publicClient.readContract({
          address: CONTRACTS.MOCK_BUSD,
          abi: MOCK_BUSD_ABI,
          functionName: 'allowance',
          args: [from, CONTRACTS.CLUE_RWA],
        }),
        publicClient.getGasPrice(),
        publicClient.readContract({
          address: CONTRACTS.CLUE_RWA,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'assets',
          args: [BigInt(asset.tokenId)],
        }),
        publicClient.readContract({
          address: CONTRACTS.CLUE_RWA,
          abi: CLUE_RWA_BUY_ABI,
          functionName: 'balanceOf',
          args: [CONTRACTS.CLUE_MARKETPLACE, BigInt(asset.tokenId)],
        }),
      ]);

      const assetTuple = onChainAsset as readonly unknown[];
      const totalShares = assetTuple[3] as bigint;
      const primarySaleShares = assetTuple[4] as bigint;
      const eligible = totalShares - primarySaleShares - (mpBalance as bigint);

      if (eligible <= BigInt(0)) {
        throw new Error(
          `No eligible shareholders yet. All ${totalShares.toString()} shares are still in escrow. ` +
          `Buyers must purchase shares before income can be distributed.`
        );
      }

      const feeHex = `0x${gasPrice.toString(16)}` as `0x${string}`;

      if ((allowance as bigint) < amountWei) {
        setStage('approving');
        const approveData = encodeFunctionData({
          abi: MOCK_BUSD_ABI,
          functionName: 'approve',
          args: [CONTRACTS.CLUE_RWA, amountWei],
        });
        const approveTx = await provider.request({
          method: 'eth_sendTransaction',
          params: [{ from, to: CONTRACTS.MOCK_BUSD, data: approveData, gas: '0x186A0' /* 100,000 */, maxFeePerGas: feeHex, maxPriorityFeePerGas: feeHex }],
        }) as `0x${string}`;
        const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveTx });
        if (approveReceipt.status === 'reverted') {
          throw new Error('BUSD approval transaction reverted on-chain.');
        }
      }

      // 2. uploadDividend
      setStage('uploading');
      const uploadData = encodeFunctionData({
        abi: CLUE_RWA_BUY_ABI,
        functionName: 'uploadDividend',
        args: [BigInt(asset.tokenId), amountWei],
      });
      const uploadTx = await provider.request({
        method: 'eth_sendTransaction',
        params: [{ from, to: CONTRACTS.CLUE_RWA, data: uploadData, gas: '0x1D4C0' /* 120,000 */, maxFeePerGas: feeHex, maxPriorityFeePerGas: feeHex }],
      }) as `0x${string}`;
      const uploadReceipt = await publicClient.waitForTransactionReceipt({ hash: uploadTx });
      if (uploadReceipt.status === 'reverted') {
        throw new Error(`uploadDividend reverted. Check BSCScan: https://testnet.bscscan.com/tx/${uploadTx}`);
      }

      setTxHash(uploadTx);
      setStage('done');
    } catch (err) {
      console.error('Upload income failed:', err);
      setError(err instanceof Error ? err.message : 'Transaction failed');
      setStage('error');
    }
  }

  const stageLabel: Record<string, string> = {
    approving: 'Approving BUSD spend…',
    uploading: 'Uploading dividend on-chain…',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={!busy ? onClose : undefined} />
      <div className="relative z-10 w-full max-w-[440px] bg-white rounded-[20px] border border-black/10 p-6 font-[family-name:var(--font-google-sans)] flex flex-col gap-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-black text-base font-semibold font-[family-name:var(--font-bricolage)]">Upload Income</h2>
          <button
            onClick={onClose}
            disabled={busy}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-[#F8F9FA] text-black/50 hover:text-black transition-colors disabled:opacity-50"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2L12 12M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
          </button>
        </div>

        {/* Asset info */}
        <div className="p-3 rounded-[12px] bg-[#F8F9FA]">
          <p className="text-black/40 text-[10px] uppercase tracking-wider">Distributing to holders of</p>
          <p className="text-black text-sm font-medium mt-0.5">
            {asset.name} <span className="font-mono text-[11px] text-black/40">#{asset.tokenId}</span>
          </p>
          <p className="text-black/40 text-[10px] mt-1">
            {(asset.totalShares - asset.sharesToSell).toLocaleString()} shareholders · income split by share weight
          </p>
        </div>

        {/* Info callout */}
        <div className="flex gap-2.5 p-3 rounded-[12px] bg-amber-50 border border-amber-100">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-amber-500 shrink-0 mt-0.5">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M8 5v4M8 11v.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
          </svg>
          <p className="text-amber-700 text-[11px] leading-relaxed">
            BUSD is pulled from your wallet and distributed proportionally to all shareholders. Make sure you have enough BUSD before proceeding.
          </p>
        </div>

        {/* Amount input */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-black/50 text-[10px] uppercase tracking-wider">BUSD Amount</label>
            {busdBalance !== null && (
              <button
                onClick={() => setAmount(busdBalance.toFixed(2))}
                className="text-[10px] text-[#6E98FB] font-medium hover:underline"
              >
                Balance: {busdBalance.toFixed(2)} BUSD
              </button>
            )}
          </div>
          <div className="relative">
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={busy || stage === 'done'}
              className="w-full px-4 py-3 pr-16 rounded-[12px] bg-[#F8F9FA] border-0 text-black text-sm font-medium placeholder:text-black/30 focus:outline-none focus:ring-2 focus:ring-[#6E98FB]/20 transition-all disabled:opacity-50"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-black/40 text-xs font-medium">BUSD</span>
          </div>
        </div>

        {/* Status */}
        {busy && (
          <div className="flex items-center gap-2 p-3 rounded-[12px] bg-black/5">
            <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin shrink-0" />
            <p className="text-black text-xs">{stageLabel[stage]}</p>
          </div>
        )}
        {stage === 'done' && (
          <div className="flex flex-col gap-2 p-3 rounded-[12px] bg-emerald-500/10">
            <p className="text-emerald-700 text-xs font-semibold">Income uploaded successfully!</p>
            <p className="text-emerald-600/80 text-[11px]">
              {parseFloat(amount).toFixed(2)} BUSD distributed to shareholders of {asset.name}.
            </p>
            {txHash && (
              <a
                href={`https://testnet.bscscan.com/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-emerald-600 text-[11px] font-medium hover:underline"
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M4 2H2a1 1 0 00-1 1v5a1 1 0 001 1h5a1 1 0 001-1V6M6 1h3m0 0v3m0-3L5 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                View on BscScan
              </a>
            )}
          </div>
        )}
        {(stage === 'error' || error) && (
          <div className="p-3 rounded-[12px] bg-red-500/10">
            <p className="text-red-600 text-xs">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={busy}
            className="flex-1 py-3 rounded-[10px] border border-black/10 text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium hover:text-black hover:border-black/15 transition-colors disabled:opacity-50"
          >
            {stage === 'done' ? 'Close' : 'Cancel'}
          </button>
          {stage !== 'done' && (
            <button
              onClick={handleUpload}
              disabled={busy || !amount || parseFloat(amount) <= 0}
              className="flex-1 py-3 rounded-[10px] bg-[#6E98FB] text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-[#5a87e8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busy ? 'Processing…' : 'Upload Income'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══ Asset Card ═══ */
function AssetCard({ asset, onEdit, onUpload }: { asset: Asset; onEdit: (a: Asset) => void; onUpload: (a: Asset) => void }) {
  const color = typeColors[asset.assetType] ?? { bg: 'bg-black/5', text: 'text-black/60' };
  const soldShares = asset.sharesToSell;
  const keptShares = asset.totalShares - asset.sharesToSell;
  const soldPct = asset.totalShares > 0 ? Math.round((soldShares / asset.totalShares) * 100) : 0;

  return (
    <div className="flex flex-col rounded-[20px] md:rounded-[24px] bg-white border border-black/[0.05] overflow-hidden">
      {/* Image / placeholder */}
      <div className="relative h-[160px] md:h-[180px] bg-black/5 overflow-hidden">
        {asset.imageUrl ? (
          <img src={asset.imageUrl} alt={asset.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="text-black/15">
              <path d="M6 36L18 24L26 32L34 20L42 32" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="6" y="6" width="36" height="36" rx="6" stroke="currentColor" strokeWidth="2.5" />
              <circle cx="18" cy="18" r="3" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </div>
        )}
        {/* Type badge */}
        <div className="absolute top-3 left-3">
          <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium capitalize backdrop-blur-sm ${color.bg} ${color.text}`}>
            {asset.assetType}
          </span>
        </div>
        {/* Status */}
        <div className="absolute top-3 right-3 flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium backdrop-blur-sm ${
            asset.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/20 text-white/60'
          }`}>
            {asset.status === 'ACTIVE' ? 'Live' : 'Inactive'}
          </span>
          {/* Upload income button */}
          <button
            onClick={() => onUpload(asset)}
            title="Upload income"
            className="w-7 h-7 flex items-center justify-center rounded-full bg-white/80 backdrop-blur-sm text-[#6E98FB] hover:text-[#3a4030] hover:bg-white transition-colors"
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M6.5 9V2M3.5 5L6.5 2L9.5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 11h9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          </button>
          {/* Edit button */}
          <button
            onClick={() => onEdit(asset)}
            title="Edit asset"
            className="w-7 h-7 flex items-center justify-center rounded-full bg-white/80 backdrop-blur-sm text-black/60 hover:text-black hover:bg-white transition-colors"
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M9 2L11 4L4.5 10.5H2.5V8.5L9 2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
              <path d="M7.5 3.5L9.5 5.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
        {/* Token ID */}
        <div className="absolute bottom-3 left-3">
          <span className="text-white/70 font-[family-name:var(--font-google-sans)] text-[10px] font-mono bg-black/30 backdrop-blur-sm px-2 py-0.5 rounded">
            #{asset.tokenId}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 md:p-5 flex flex-col gap-4">
        <div>
          <p className="text-black font-[family-name:var(--font-google-sans)] text-sm md:text-[15px] font-semibold leading-tight truncate">{asset.name}</p>
          {asset.location && (
            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs mt-0.5 flex items-center gap-1">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><circle cx="5" cy="4" r="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M5 9C5 9 2 6.5 2 4a3 3 0 116 0c0 2.5-3 5-3 5z" stroke="currentColor" strokeWidth="1.2"/></svg>
              {asset.location}
            </p>
          )}
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-[12px] bg-[#F8F9FA]">
            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[9px] uppercase tracking-wider">Valuation</p>
            <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-semibold mt-0.5">{formatCurrency(asset.totalValuation)}</p>
          </div>
          <div className="p-3 rounded-[12px] bg-[#F8F9FA]">
            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[9px] uppercase tracking-wider">Price / Share</p>
            <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-semibold mt-0.5">{formatCurrency(asset.pricePerShare)}</p>
          </div>
        </div>

        {/* Share allocation bar */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-[10px]">Sale allocation</p>
            <p className="text-black font-[family-name:var(--font-google-sans)] text-[10px] font-medium">{soldPct}% on sale</p>
          </div>
          <div className="h-1.5 rounded-full bg-[#F8F9FA] overflow-hidden flex">
            <div className="h-full rounded-l-full bg-black" style={{ width: `${soldPct}%` }} />
            <div className="h-full flex-1 bg-[#6E98FB]/20" />
          </div>
          <div className="flex items-center gap-3 text-[10px] font-[family-name:var(--font-google-sans)] text-black/40">
            <span>{soldShares.toLocaleString()} for sale</span>
            <span>·</span>
            <span>{keptShares.toLocaleString()} kept</span>
          </div>
        </div>

        {/* Documents + KYC row */}
        <div className="flex items-center justify-between pt-1 border-t border-black/10">
          <div className="flex items-center gap-1.5">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none" className="text-black/30"><path d="M3 2H8L10 4V11H3V2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><path d="M8 2V4H10" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>
            <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-[10px]">
              {asset.documents.length} doc{asset.documents.length !== 1 ? 's' : ''}
              {asset.documents.some(d => d.rootHash) && (
                <span className="ml-1 text-[#6E98FB]">· 0G verified</span>
              )}
            </p>
          </div>
          {asset.kycRequired && (
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 font-[family-name:var(--font-google-sans)] text-[9px] font-medium">KYC Required</span>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={() => onUpload(asset)}
            className="flex-1 flex justify-center items-center gap-1.5 px-3 py-2.5 rounded-[10px] bg-[#6E98FB]/10 text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-[10px] font-medium hover:bg-[#6E98FB]/20 transition-colors"
          >
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
              <path d="M5.5 8V2M3 4.5L5.5 2L8 4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M1.5 9.5h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
            Upload Income
          </button>
          <Link
            href={`/marketplace/${asset.tokenId}`}
            className="flex-1 flex justify-center items-center px-3 py-2.5 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-[10px] font-medium hover:bg-black/90 transition-colors"
          >
            View Asset
          </Link>
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="flex flex-col rounded-[20px] md:rounded-[24px] bg-white border border-black/[0.05] overflow-hidden animate-pulse">
      <div className="h-[160px] md:h-[180px] bg-black/5" />
      <div className="p-4 md:p-5 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="h-4 bg-black/5 rounded-lg w-3/4" />
          <div className="h-3 bg-black/5 rounded-lg w-1/2" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="h-14 bg-[#F8F9FA] rounded-[12px]" />
          <div className="h-14 bg-[#F8F9FA] rounded-[12px]" />
        </div>
        <div className="h-6 bg-[#F8F9FA] rounded-full" />
        <div className="flex gap-2">
          <div className="flex-1 h-10 bg-[#F8F9FA] rounded-[14px]" />
          <div className="flex-1 h-10 bg-black/10 rounded-[14px]" />
        </div>
      </div>
    </div>
  );
}

export default function MyAssetsPage() {
  const { getAccessToken } = usePrivy();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'property' | 'business' | 'investment'>('all');
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [uploadingAsset, setUploadingAsset] = useState<Asset | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const token = await getAccessToken();
        const res = await fetch(`${AUTH_API_BASE_URL}/assets/mine`, {
          headers: { Authorization: `Bearer ${token ?? ''}` },
        });
        if (!res.ok) throw new Error('Failed to load assets');
        const data: Asset[] = await res.json();
        setAssets(data.map(a => ({ ...a, documents: Array.isArray(a.documents) ? a.documents : [] })));
      } catch {
        setError('Could not load your assets. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [getAccessToken]);

  function handleAssetSaved(updated: Asset) {
    setAssets((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    setEditingAsset(null);
  }

  const filtered = filter === 'all' ? assets : assets.filter(a => a.assetType === filter);

  const totalValuation = assets.reduce((s, a) => s + a.totalValuation, 0);
  const totalShares = assets.reduce((s, a) => s + a.totalShares, 0);

  return (
    <div className="flex flex-col gap-6 md:gap-8 max-w-[1100px] mx-auto">
      {/* Edit Modal */}
      {editingAsset && (
        <EditModal
          asset={editingAsset}
          onClose={() => setEditingAsset(null)}
          onSaved={handleAssetSaved}
        />
      )}

      {/* Upload Income Modal */}
      {uploadingAsset && (
        <UploadIncomeModal
          asset={uploadingAsset}
          onClose={() => setUploadingAsset(null)}
        />
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-black font-[family-name:var(--font-bricolage)] text-xl md:text-2xl font-bold">My Assets</h1>
          <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs md:text-sm mt-1">
            Assets you have tokenized on BNB Chain
          </p>
        </div>
        <Link
          href="/console/create"
          className="flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-black/90 transition-colors shrink-0"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 2V12M2 7H12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          New Asset
        </Link>
      </div>

      {/* Summary cards — only show when loaded and has assets */}
      {!loading && assets.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {[
            { label: 'Total Assets', value: String(assets.length) },
            { label: 'Total Valuation', value: formatCurrency(totalValuation) },
            { label: 'Total Shares', value: totalShares.toLocaleString() },
            { label: 'On Chain', value: `${assets.filter(a => a.txHash).length} / ${assets.length}` },
          ].map(({ label, value }) => (
            <div key={label} className="p-4 rounded-[20px] bg-white border border-black/10 flex flex-col gap-1">
              <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider">{label}</p>
              <p className="text-black font-[family-name:var(--font-google-sans)] text-base md:text-lg font-semibold">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filter pills */}
      {!loading && assets.length > 0 && (
        <div className="flex items-center gap-2">
          {(['all', 'property', 'business', 'investment'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-[10px] font-[family-name:var(--font-google-sans)] text-xs font-medium capitalize transition-colors ${
                filter === f
                  ? 'bg-black text-white'
                  : 'bg-white border border-black/10 text-black/60 hover:text-black hover:border-black/10'
              }`}
            >
              {f === 'all' ? 'All' : f}
              {f !== 'all' && (
                <span className="ml-1.5 opacity-60">{assets.filter(a => a.assetType === f).length}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-5 rounded-[20px] bg-red-50 border border-red-100">
          <p className="text-red-600 font-[family-name:var(--font-google-sans)] text-sm">{error}</p>
        </div>
      )}

      {/* Assets grid */}
      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {filtered.map(asset => (
            <AssetCard key={asset.id} asset={asset} onEdit={setEditingAsset} onUpload={setUploadingAsset} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && assets.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-5 text-center">
          <div className="w-16 h-16 rounded-2xl bg-black/5 flex items-center justify-center">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-black/20">
              <path d="M16 4L28 10V22L16 28L4 22V10L16 4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <path d="M16 16L28 10M16 16V28M16 16L4 10" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <p className="text-black font-[family-name:var(--font-google-sans)] text-base font-semibold">No assets yet</p>
            <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-sm mt-1">Tokenize your first real-world asset to get started</p>
          </div>
          <Link
            href="/console/create"
            className="flex items-center gap-2 px-5 py-3 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-sm font-medium hover:bg-black/90 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 2V12M2 7H12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
            Create Asset
          </Link>
        </div>
      )}

      {/* No results for active filter */}
      {!loading && !error && assets.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-2 text-center">
          <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm">No {filter} assets found.</p>
          <button onClick={() => setFilter('all')} className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-xs font-medium hover:underline">
            Clear filter
          </button>
        </div>
      )}
    </div>
  );
}
