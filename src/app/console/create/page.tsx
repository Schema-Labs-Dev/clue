'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useWallets, usePrivy } from '@privy-io/react-auth';
import { createWalletClient, createPublicClient, custom, http, parseUnits, decodeEventLog } from 'viem';
import { bscTestnet } from 'viem/chains';
import StepIndicator from '@/component/StepIndicator';
import { CONTRACTS, CLUE_RWA_ABI, BNB_TESTNET_RPC } from '@/lib/contracts';
import { AUTH_API_BASE_URL } from '@/lib/auth/constants';

interface UploadedDoc {
  id: string;
  name: string;
  type: string;
  url: string;
  mimeType: string;
  rootHash: string;
  status: 'uploaded' | 'uploading' | 'error';
}

interface FormData {
  name: string;
  type: 'property' | 'business' | 'investment' | '';
  location: string;
  description: string;
  totalValuation: string;
  imagePreview: string;   // local object URL for preview
  imageUrl: string;       // remote URL after upload
  totalShares: number;
  sharesToSell: number;
  kycRequired: boolean;
  documents: UploadedDoc[];
}

const STEPS = ['Asset Details', 'Share Config', 'Documents', 'Review', 'Mint'];
const DOC_TYPES = ['Title Deed', 'Valuation Report', 'Business License', 'Financial Statement', 'Insurance', 'Other'];
type MintStage = 'preparing' | 'minting' | 'confirming' | 'done';

export default function CreateAssetPage() {
  const { getAccessToken } = usePrivy();
  const { wallets } = useWallets();

  const [currentStep, setCurrentStep] = useState(1);
  const [mintStage, setMintStage] = useState<MintStage | null>(null);
  const [mintError, setMintError] = useState('');
  const [txHash, setTxHash] = useState('');
  const [mintedTokenId, setMintedTokenId] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const pendingDocTypeRef = useRef<string>('Other');

  const [formData, setFormData] = useState<FormData>({
    name: '',
    type: '',
    location: '',
    description: '',
    totalValuation: '',
    imagePreview: '',
    imageUrl: '',
    totalShares: 1000,
    sharesToSell: 500,
    kycRequired: false,
    documents: [],
  });

  const updateField = useCallback(<K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleImageSelect = useCallback(async (file: File) => {
    // Show local preview immediately
    updateField('imagePreview', URL.createObjectURL(file));
    updateField('imageUrl', '');
    setImageUploading(true);
    try {
      const accessToken = await getAccessToken();
      const body = new FormData();
      body.append('file', file);
      const res = await fetch(`${AUTH_API_BASE_URL}/assets/upload-image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken ?? ''}` },
        body,
      });
      const data = await res.json();
      if (data.url) updateField('imageUrl', data.url);
    } catch {
      // upload failed — imageUrl stays empty, mint will proceed without it
    } finally {
      setImageUploading(false);
    }
  }, [getAccessToken, updateField]);

  const pricePerShare = useMemo(() => {
    const val = parseFloat(formData.totalValuation || '0');
    const shares = formData.totalShares || 1;
    return val / shares;
  }, [formData.totalValuation, formData.totalShares]);

  const uploadDocument = useCallback(async (file: File, docType: string) => {
    const id = `doc${Date.now()}`;
    const placeholder: UploadedDoc = {
      id,
      name: file.name,
      type: docType,
      url: '',
      mimeType: file.type,
      rootHash: '',
      status: 'uploading',
    };
    setFormData((prev) => ({ ...prev, documents: [...prev.documents, placeholder] }));

    try {
      const accessToken = await getAccessToken();
      const body = new FormData();
      body.append('file', file);
      const res = await fetch(`${AUTH_API_BASE_URL}/assets/upload-document`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken ?? ''}` },
        body,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Upload failed');
      setFormData((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === id
            ? { ...d, url: data.url, mimeType: data.mimeType, rootHash: data.rootHash ?? '', status: 'uploaded' as const }
            : d
        ),
      }));
    } catch {
      setFormData((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === id ? { ...d, status: 'error' as const } : d
        ),
      }));
    }
  }, [getAccessToken]);

  const removeDocument = (id: string) => {
    updateField('documents', formData.documents.filter((d) => d.id !== id));
  };

  // Validation
  const isStep1Valid = formData.name.trim() !== '' && formData.type !== '' && formData.location.trim() !== '' && formData.totalValuation !== '';
  const isStep2Valid = formData.totalShares > 0 && formData.sharesToSell >= 0 && formData.sharesToSell <= formData.totalShares;
  const isStep3Valid = formData.documents.length > 0 && formData.documents.every((d) => d.status === 'uploaded');

  const canNext = () => {
    switch (currentStep) {
      case 1: return isStep1Valid;
      case 2: return isStep2Valid;
      case 3: return isStep3Valid;
      case 4: return true;
      default: return false;
    }
  };

  const handleMint = async () => {
    setMintError('');
    setMintStage('preparing');

    try {
      // Get embedded wallet
      const embeddedWallet = wallets.find((w) => w.walletClientType === 'privy');
      if (!embeddedWallet) throw new Error('No embedded wallet found. Please ensure you are logged in.');

      // Switch to BNB testnet (ignore errors from other wallets like Coinbase Smart Wallet)
      try {
        await embeddedWallet.switchChain(97);
      } catch (switchErr) {
        console.warn('[create] switchChain warning (non-fatal):', switchErr);
      }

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

      // Price per share in BUSD (18 decimals)
      const pricePerShareWei = parseUnits(pricePerShare.toFixed(18), 18);

      // Map uploaded documents to AssetDocuments struct using 0G rootHashes
      const uploadedDocs = formData.documents.filter((d) => d.status === 'uploaded');
      const docByType = (type: string) => uploadedDocs.find((d) => d.type === type)?.rootHash ?? '';
      const knownTypes = ['Title Deed', 'Business License', 'Valuation Report'];
      const docs = {
        titleDeed: docByType('Title Deed'),
        ownershipCert: docByType('Business License'),
        valuationReport: docByType('Valuation Report'),
        additionalDocs: uploadedDocs
          .filter((d) => !knownTypes.includes(d.type))
          .map((d) => d.rootHash)
          .filter(Boolean),
      };

      setMintStage('minting');

      const hash = await walletClient.writeContract({
        address: CONTRACTS.CLUE_RWA,
        abi: CLUE_RWA_ABI,
        functionName: 'createAsset',
        args: [
          formData.name,
          formData.type,
          BigInt(formData.totalShares),
          BigInt(formData.sharesToSell),
          pricePerShareWei,
          formData.kycRequired,
          docs,
        ],
      });

      setTxHash(hash);
      setMintStage('confirming');

      const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 120_000 });

      // Parse tokenId from AssetCreated event
      let tokenId = '';
      for (const log of receipt.logs) {
        try {
          const decoded = decodeEventLog({
            abi: CLUE_RWA_ABI,
            data: log.data,
            topics: log.topics,
          });
          if (decoded.eventName === 'AssetCreated') {
            tokenId = String((decoded.args as any).tokenId);
            break;
          }
        } catch {}
      }

      setMintedTokenId(tokenId);

      // Save to backend DB
      const accessToken = await getAccessToken();
      await fetch(`${AUTH_API_BASE_URL}/assets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken ?? ''}`,
        },
        body: JSON.stringify({
          txHash: hash,
          tokenId,
          name: formData.name,
          assetType: formData.type,
          location: formData.location,
          description: formData.description,
          totalValuation: parseFloat(formData.totalValuation),
          totalShares: formData.totalShares,
          sharesToSell: formData.sharesToSell,
          pricePerShare: pricePerShare,
          kycRequired: formData.kycRequired,
          imageUrl: formData.imageUrl || undefined,
          documents: formData.documents
            .filter((d) => d.status === 'uploaded')
            .map((d) => ({ name: d.name, type: d.type, url: d.url, mimeType: d.mimeType, rootHash: d.rootHash })),
        }),
      });

      setMintStage('done');
    } catch (e: any) {
      setMintError(e?.shortMessage ?? e?.message ?? 'Transaction failed');
      setMintStage(null);
    }
  };

  const statusBadge: Record<string, string> = {
    uploaded: 'bg-emerald-50 text-emerald-600',
    uploading: 'bg-blue-50 text-blue-600',
    error: 'bg-red-50 text-red-500',
  };

  const typeOptions = [
    { value: 'property', label: 'Property' },
    { value: 'business', label: 'Business' },
    { value: 'investment', label: 'Investment' },
  ];

  return (
    <div className="flex flex-col gap-6 md:gap-8 max-w-[900px] mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-black font-[family-name:var(--font-bricolage)] text-xl md:text-2xl font-bold">Create New Asset</h1>
        <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-xs md:text-sm mt-1">
          Tokenize your real-world asset as an ERC-1155 on BNB Chain
        </p>
      </div>

      {/* Step indicator */}
      <div className="p-4 md:p-6 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">
        <StepIndicator steps={STEPS} currentStep={currentStep - 1} />
      </div>

      {/* Step content */}
      <div className="p-5 md:p-8 rounded-[20px] md:rounded-[24px] bg-white border border-black/10">

        {/* ===== STEP 1: Asset Details ===== */}
        {currentStep === 1 && (
          <div className="flex flex-col gap-5">
            <h2 className="text-black font-[family-name:var(--font-bricolage)] text-base md:text-lg font-semibold">Asset Details</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Asset Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g. Berlin Apartment Complex"
                  className="px-4 py-3 rounded-[10px] border border-black/10 bg-[#F8F9FA] text-black font-[family-name:var(--font-google-sans)] text-sm outline-none focus:border-black/30 focus:ring-2 focus:ring-[#6E98FB]/10 transition-all"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Asset Type *</label>
                <select
                  value={formData.type}
                  onChange={(e) => updateField('type', e.target.value as FormData['type'])}
                  className="px-4 py-3 rounded-[10px] border border-black/10 bg-[#F8F9FA] text-black font-[family-name:var(--font-google-sans)] text-sm outline-none focus:border-black/30 focus:ring-2 focus:ring-[#6E98FB]/10 transition-all appearance-none"
                >
                  <option value="">Select type</option>
                  {typeOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Location *</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="e.g. Berlin, Germany"
                  className="px-4 py-3 rounded-[10px] border border-black/10 bg-[#F8F9FA] text-black font-[family-name:var(--font-google-sans)] text-sm outline-none focus:border-black/30 focus:ring-2 focus:ring-[#6E98FB]/10 transition-all"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Total Valuation (USD) *</label>
                <input
                  type="number"
                  value={formData.totalValuation}
                  onChange={(e) => updateField('totalValuation', e.target.value)}
                  placeholder="125000"
                  className="px-4 py-3 rounded-[10px] border border-black/10 bg-[#F8F9FA] text-black font-[family-name:var(--font-google-sans)] text-sm outline-none focus:border-black/30 focus:ring-2 focus:ring-[#6E98FB]/10 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe the asset, its revenue model, and investment opportunity..."
                rows={4}
                className="px-4 py-3 rounded-[10px] border border-black/10 bg-[#F8F9FA] text-black font-[family-name:var(--font-google-sans)] text-sm outline-none focus:border-black/30 focus:ring-2 focus:ring-[#6E98FB]/10 transition-all resize-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Asset Image</label>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageSelect(f); }}
              />
              <div
                onClick={() => imageInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleImageSelect(f); }}
                className="relative flex items-center justify-center h-[160px] rounded-[14px] border-2 border-dashed border-black/10 bg-[#F8F9FA] hover:border-black/20 transition-colors cursor-pointer overflow-hidden"
              >
                {formData.imagePreview ? (
                  <>
                    <img src={formData.imagePreview} alt="preview" className="absolute inset-0 w-full h-full object-cover" />
                    {imageUploading && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <div className="w-6 h-6 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      </div>
                    )}
                    {!imageUploading && formData.imageUrl && (
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-emerald-500 text-white text-[10px] font-medium font-[family-name:var(--font-google-sans)]">Uploaded</div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-center">
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-black/20">
                      <path d="M4 24L11 17L16 22L21 16L28 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      <rect x="4" y="4" width="24" height="24" rx="4" stroke="currentColor" strokeWidth="2" />
                      <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth="2" />
                    </svg>
                    <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">Click to upload or drag & drop</p>
                    <p className="text-black/20 font-[family-name:var(--font-google-sans)] text-[10px]">PNG, JPG, WebP up to 5MB</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== STEP 2: Share Configuration ===== */}
        {currentStep === 2 && (
          <div className="flex flex-col gap-6">
            <h2 className="text-black font-[family-name:var(--font-bricolage)] text-base md:text-lg font-semibold">Share Configuration</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Total Shares */}
              <div className="flex flex-col gap-1.5">
                <label className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Total Shares *</label>
                <input
                  type="number"
                  value={formData.totalShares}
                  onChange={(e) => {
                    const v = parseInt(e.target.value) || 0;
                    updateField('totalShares', v);
                    if (formData.sharesToSell > v) updateField('sharesToSell', v);
                  }}
                  min={1}
                  className="px-4 py-3 rounded-[10px] border border-black/10 bg-[#F8F9FA] text-black font-[family-name:var(--font-google-sans)] text-sm outline-none focus:border-black/30 transition-all"
                />
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">Total ERC-1155 fractional shares to mint</p>
              </div>

              {/* Shares to Sell */}
              <div className="flex flex-col gap-1.5">
                <label className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Shares for Primary Sale *</label>
                <input
                  type="number"
                  value={formData.sharesToSell}
                  onChange={(e) => updateField('sharesToSell', Math.min(parseInt(e.target.value) || 0, formData.totalShares))}
                  min={0}
                  max={formData.totalShares}
                  className="px-4 py-3 rounded-[10px] border border-black/10 bg-[#F8F9FA] text-black font-[family-name:var(--font-google-sans)] text-sm outline-none focus:border-black/30 transition-all"
                />
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">
                  You keep {formData.totalShares - formData.sharesToSell} shares
                </p>
              </div>
            </div>

            {/* Allocation visual */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <p className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs">Sale allocation</p>
                <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium">
                  {formData.totalShares > 0
                    ? `${((formData.sharesToSell / formData.totalShares) * 100).toFixed(0)}% on sale`
                    : '0%'}
                </p>
              </div>
              <div className="h-3 rounded-full bg-[#F8F9FA] overflow-hidden flex">
                <div
                  className="h-full rounded-l-full bg-black transition-all duration-300"
                  style={{ width: formData.totalShares > 0 ? `${(formData.sharesToSell / formData.totalShares) * 100}%` : '0%' }}
                />
                <div className="h-full flex-1 bg-[#6E98FB]/20" />
              </div>
              <div className="flex items-center gap-4 text-[10px] font-[family-name:var(--font-google-sans)]">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-black inline-block" />For sale: {formData.sharesToSell}</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#6E98FB]/40 inline-block" />You keep: {formData.totalShares - formData.sharesToSell}</span>
              </div>
            </div>

            {/* Price per share (read-only calculated) */}
            <div className="p-4 rounded-[14px] bg-[#F8F9FA] border border-black/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Price Per Share</p>
                  <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px] mt-0.5">Calculated from valuation ÷ total shares</p>
                </div>
                <p className="text-black font-[family-name:var(--font-google-sans)] text-xl font-bold">
                  ${pricePerShare > 0 ? pricePerShare.toFixed(2) : '—'}
                </p>
              </div>
              {formData.sharesToSell > 0 && pricePerShare > 0 && (
                <div className="mt-3 pt-3 border-t border-black/10">
                  <div className="flex justify-between">
                    <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">Total primary sale value</p>
                    <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium">
                      ${(formData.sharesToSell * pricePerShare).toLocaleString(undefined, { maximumFractionDigits: 2 })} BUSD
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* KYC Required toggle */}
            <div className="flex items-center justify-between p-4 rounded-[14px] bg-[#F8F9FA] border border-black/10">
              <div>
                <p className="text-black font-[family-name:var(--font-google-sans)] text-sm font-medium">KYC Required</p>
                <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs mt-0.5">
                  Require buyers to have verified KYC before purchasing shares
                </p>
              </div>
              <button
                onClick={() => updateField('kycRequired', !formData.kycRequired)}
                className={`w-12 h-6 rounded-full transition-colors duration-200 relative shrink-0 ${formData.kycRequired ? 'bg-black' : 'bg-black/[0.02]0'}`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${formData.kycRequired ? 'translate-x-7' : 'translate-x-1'}`}
                />
              </button>
            </div>
          </div>
        )}

        {/* ===== STEP 3: Documents ===== */}
        {currentStep === 3 && (
          <div className="flex flex-col gap-5">
            <h2 className="text-black font-[family-name:var(--font-bricolage)] text-base md:text-lg font-semibold">Supporting Documents</h2>

            {/* Hidden file input for document uploads */}
            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadDocument(f, pendingDocTypeRef.current);
                // reset so same file can be re-selected if needed
                e.target.value = '';
              }}
            />

            <div
              onClick={() => { pendingDocTypeRef.current = 'Other'; docInputRef.current?.click(); }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) uploadDocument(f, 'Other');
              }}
              className="flex flex-col items-center justify-center h-[180px] rounded-[14px] border-2 border-dashed border-black/15 bg-black/[0.02] hover:border-black/30 transition-colors cursor-pointer"
            >
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none" className="text-black/20 mb-3">
                <path d="M20 26V14M14 20L20 14L26 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 28V32C8 33.1046 8.89543 34 10 34H30C31.1046 34 32 33.1046 32 32V28" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm font-medium">Drag & drop files here</p>
              <p className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs mt-1">PDF, DOC, JPG, PNG up to 20MB each</p>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Or add by document type:</p>
              <div className="flex flex-wrap gap-2">
                {DOC_TYPES.map((dt) => (
                  <button
                    key={dt}
                    onClick={() => { pendingDocTypeRef.current = dt; docInputRef.current?.click(); }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-[#F8F9FA] border border-black/10 text-black font-[family-name:var(--font-google-sans)] text-xs font-medium hover:bg-black/5 transition-colors"
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M6 2V10M2 6H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    {dt}
                  </button>
                ))}
              </div>
            </div>

            {formData.documents.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-black/60 font-[family-name:var(--font-google-sans)] text-xs font-medium">Uploaded Documents</p>
                {formData.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center gap-3 p-3 rounded-[12px] bg-[#F8F9FA] border border-black/10">
                    <div className="w-9 h-9 rounded-lg bg-black/10 flex items-center justify-center shrink-0">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-black/50">
                        <path d="M4 2H10L13 5V14H4V2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                        <path d="M10 2V5H13" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium truncate">{doc.name}</p>
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-[10px]">{doc.type}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-medium capitalize ${statusBadge[doc.status]}`}>
                      {doc.status === 'uploading' ? 'Uploading...' : doc.status === 'error' ? 'Failed' : 'Uploaded'}
                    </span>
                    <button
                      onClick={() => removeDocument(doc.id)}
                      className="w-7 h-7 rounded-lg text-black/30 hover:text-red-500 hover:bg-red-50 flex items-center justify-center transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M3 3L9 9M9 3L3 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== STEP 4: Review ===== */}
        {currentStep === 4 && (
          <div className="flex flex-col gap-6">
            <h2 className="text-black font-[family-name:var(--font-bricolage)] text-base md:text-lg font-semibold">Review Your Asset</h2>

            <div className="p-5 rounded-[16px] bg-gradient-to-br from-black to-black/90 text-white">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-white/50 font-[family-name:var(--font-google-sans)] text-[10px] uppercase tracking-wider">Asset Name</p>
                  <p className="font-[family-name:var(--font-google-sans)] text-lg font-semibold mt-0.5">{formData.name || 'Untitled'}</p>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-white/15 text-[10px] font-medium capitalize">{formData.type || 'N/A'}</span>
              </div>
              <div className="grid grid-cols-3 gap-4 mt-5">
                <div>
                  <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase">Location</p>
                  <p className="font-[family-name:var(--font-google-sans)] text-sm mt-0.5">{formData.location || '-'}</p>
                </div>
                <div>
                  <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase">Valuation</p>
                  <p className="font-[family-name:var(--font-google-sans)] text-sm mt-0.5">${Number(formData.totalValuation || 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-white/40 font-[family-name:var(--font-google-sans)] text-[10px] uppercase">Share Price</p>
                  <p className="font-[family-name:var(--font-google-sans)] text-sm mt-0.5">${pricePerShare.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-[14px] bg-[#F8F9FA] border border-black/10">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-semibold uppercase tracking-wider">Asset Details</p>
                  <button onClick={() => setCurrentStep(1)} className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-[10px] font-medium hover:underline">Edit</button>
                </div>
                <div className="flex flex-col gap-2">
                  {[
                    ['Name', formData.name],
                    ['Type', formData.type],
                    ['Location', formData.location],
                    ['Valuation', `$${Number(formData.totalValuation || 0).toLocaleString()}`],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between">
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">{l}</p>
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium capitalize">{v || '-'}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-[14px] bg-[#F8F9FA] border border-black/10">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-semibold uppercase tracking-wider">Share Config</p>
                  <button onClick={() => setCurrentStep(2)} className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-[10px] font-medium hover:underline">Edit</button>
                </div>
                <div className="flex flex-col gap-2">
                  {[
                    ['Total Shares', String(formData.totalShares)],
                    ['For Sale', String(formData.sharesToSell)],
                    ['You Keep', String(formData.totalShares - formData.sharesToSell)],
                    ['Price/Share', `$${pricePerShare.toFixed(2)} BUSD`],
                    ['KYC Required', formData.kycRequired ? 'Yes' : 'No'],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between">
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">{l}</p>
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium">{v}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-[14px] bg-[#F8F9FA] border border-black/10">
              <div className="flex items-center justify-between mb-3">
                <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-semibold uppercase tracking-wider">Documents ({formData.documents.length})</p>
                <button onClick={() => setCurrentStep(3)} className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-[10px] font-medium hover:underline">Edit</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.documents.map((doc) => (
                  <span key={doc.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-black/10 text-black font-[family-name:var(--font-google-sans)] text-xs">
                    {doc.type}
                    <span className={`w-1.5 h-1.5 rounded-full ${doc.status === 'uploaded' ? 'bg-emerald-500' : doc.status === 'error' ? 'bg-red-400' : 'bg-amber-500'}`} />
                  </span>
                ))}
                {formData.documents.length === 0 && (
                  <p className="text-black/30 font-[family-name:var(--font-google-sans)] text-xs">No documents uploaded</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== STEP 5: Mint ===== */}
        {currentStep === 5 && (
          <div className="flex flex-col items-center gap-6 py-4">
            {!mintStage && (
              <>
                <div className="w-16 h-16 rounded-2xl bg-black/10 flex items-center justify-center">
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-black">
                    <path d="M16 4L28 10V22L16 28L4 22V10L16 4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                    <path d="M16 16L28 10M16 16V28M16 16L4 10" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="text-center">
                  <h2 className="text-black font-[family-name:var(--font-bricolage)] text-xl font-bold">Ready to Mint</h2>
                  <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm mt-2 max-w-[400px]">
                    Your asset &ldquo;{formData.name}&rdquo; will be minted as an ERC-1155 on BNB Testnet.
                    Your embedded wallet will be prompted to sign the transaction.
                  </p>
                </div>
                <div className="flex flex-col gap-2 p-4 rounded-[14px] bg-[#F8F9FA] w-full max-w-[400px]">
                  {[
                    ['Network', 'BNB Testnet (chainId 97)'],
                    ['Standard', 'ERC-1155'],
                    ['Total Shares', String(formData.totalShares)],
                    ['For Sale', String(formData.sharesToSell)],
                    ['Price / Share', `$${pricePerShare.toFixed(2)} BUSD`],
                    ['KYC Required', formData.kycRequired ? 'Yes' : 'No'],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between">
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">{l}</p>
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium">{v}</p>
                    </div>
                  ))}
                </div>

                {mintError && (
                  <div className="w-full max-w-[400px] p-3 rounded-[12px] bg-red-50 border border-red-100">
                    <p className="text-red-600 font-[family-name:var(--font-google-sans)] text-xs">{mintError}</p>
                  </div>
                )}

                <button
                  onClick={handleMint}
                  className="px-8 py-4 rounded-[16px] bg-black text-white font-[family-name:var(--font-google-sans)] text-sm font-semibold hover:bg-black/90 transition-colors"
                >
                  Confirm & Mint on BNB Chain
                </button>
              </>
            )}

            {/* Minting progress */}
            {mintStage && mintStage !== 'done' && (
              <div className="flex flex-col items-center gap-8 py-6">
                <div className="relative w-20 h-20">
                  <div className="absolute inset-0 rounded-full border-4 border-black/10" />
                  <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-black animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full bg-black animate-pulse" />
                  </div>
                </div>

                <div className="flex flex-col gap-4 w-full max-w-[360px]">
                  {([
                    { key: 'preparing', label: 'Preparing transaction...', desc: 'Building calldata & encoding parameters' },
                    { key: 'minting', label: 'Sending to BNB Chain...', desc: 'Your wallet is signing & broadcasting the tx' },
                    { key: 'confirming', label: 'Awaiting confirmation...', desc: 'Waiting for block finality on BNB Testnet' },
                  ] as const).map((stage) => {
                    const order = ['preparing', 'minting', 'confirming'];
                    const currentIdx = order.indexOf(mintStage!);
                    const stageIdx = order.indexOf(stage.key);
                    const isActive = mintStage === stage.key;
                    const isComplete = stageIdx < currentIdx;

                    return (
                      <div key={stage.key} className={`flex items-start gap-3 p-3 rounded-[12px] transition-all duration-300 ${isActive ? 'bg-black/5 border border-black/10' : ''}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isComplete ? 'bg-emerald-500' : isActive ? 'bg-black' : 'bg-black/10'}`}>
                          {isComplete ? (
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                              <path d="M2.5 6L5 8.5L9.5 3.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : isActive ? (
                            <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                          ) : (
                            <div className="w-2 h-2 rounded-full bg-black/[0.02]0" />
                          )}
                        </div>
                        <div>
                          <p className={`font-[family-name:var(--font-google-sans)] text-sm font-medium ${isActive ? 'text-black' : isComplete ? 'text-emerald-600' : 'text-black/30'}`}>
                            {stage.label}
                          </p>
                          <p className={`font-[family-name:var(--font-google-sans)] text-[10px] mt-0.5 ${isActive ? 'text-black/50' : isComplete ? 'text-emerald-500' : 'text-black/20'}`}>
                            {isComplete ? 'Complete' : stage.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {txHash && (
                  <a
                    href={`https://testnet.bscscan.com/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-xs font-medium hover:underline"
                  >
                    View on BscScan ↗
                  </a>
                )}
              </div>
            )}

            {/* Success */}
            {mintStage === 'done' && (
              <div className="flex flex-col items-center gap-6 py-4">
                <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
                  <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                    <path d="M9 18L15.5 24.5L27 12" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="text-center">
                  <h2 className="text-black font-[family-name:var(--font-bricolage)] text-xl font-bold">Asset Minted Successfully!</h2>
                  <p className="text-black/50 font-[family-name:var(--font-google-sans)] text-sm mt-2">
                    Your asset is now live on BNB Testnet
                  </p>
                </div>
                <div className="p-4 rounded-[14px] bg-[#F8F9FA] w-full max-w-[400px]">
                  {[
                    ['Token ID', mintedTokenId || '—'],
                    ['Token Standard', 'ERC-1155'],
                    ['Network', 'BNB Testnet'],
                    ['Status', 'Confirmed'],
                    ['Tx Hash', txHash ? `${txHash.slice(0, 10)}...${txHash.slice(-6)}` : '—'],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between py-1.5">
                      <p className="text-black/40 font-[family-name:var(--font-google-sans)] text-xs">{l}</p>
                      <p className="text-black font-[family-name:var(--font-google-sans)] text-xs font-medium font-mono">{v}</p>
                    </div>
                  ))}
                </div>
                {txHash && (
                  <a
                    href={`https://testnet.bscscan.com/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-xs font-medium hover:underline"
                  >
                    View transaction on BscScan ↗
                  </a>
                )}
                <div className="flex gap-3">
                  <Link
                    href="/marketplace"
                    className="px-6 py-3 rounded-[10px] bg-black text-white font-[family-name:var(--font-google-sans)] text-sm font-medium hover:bg-black/90 transition-colors"
                  >
                    View on Marketplace
                  </Link>
                  <Link
                    href="/console"
                    className="px-6 py-3 rounded-[10px] bg-white border border-black/10 text-black font-[family-name:var(--font-google-sans)] text-sm font-medium hover:bg-black/5 transition-colors"
                  >
                    Go to Dashboard
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      {currentStep <= 4 && (
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
            disabled={currentStep === 1}
            className={`flex items-center gap-2 px-5 py-3 rounded-[10px] font-[family-name:var(--font-google-sans)] text-sm font-medium transition-colors ${
              currentStep === 1
                ? 'bg-black/5 text-black/20 cursor-not-allowed'
                : 'bg-white border border-black/10 text-black hover:bg-black/5'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M8.5 3L4.5 7L8.5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back
          </button>
          <button
            onClick={() => setCurrentStep((s) => Math.min(5, s + 1))}
            disabled={!canNext()}
            className={`flex items-center gap-2 px-5 py-3 rounded-[10px] font-[family-name:var(--font-google-sans)] text-sm font-medium transition-colors ${
              canNext()
                ? 'bg-black text-white hover:bg-black/90'
                : 'bg-black/10 text-black/30 cursor-not-allowed'
            }`}
          >
            {currentStep === 4 ? 'Proceed to Mint' : 'Next'}
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M5.5 3L9.5 7L5.5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}

      {currentStep === 5 && !mintStage && (
        <div className="flex justify-start">
          <button
            onClick={() => setCurrentStep(4)}
            className="flex items-center gap-2 px-5 py-3 rounded-[10px] bg-white border border-black/10 text-black font-[family-name:var(--font-google-sans)] text-sm font-medium hover:bg-black/5 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M8.5 3L4.5 7L8.5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to Review
          </button>
        </div>
      )}
    </div>
  );
}
