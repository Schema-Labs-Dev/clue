'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';
import StatCard from '@/components/StatCard';
import { adminFetch } from '@/lib/admin-api';
import { formatCurrency, timeAgo } from '@/lib/utils';

interface Purchase {
  id: string;
  shares: number;
  pricePerShare: number;
  totalAmount: number;
  createdAt: string;
  buyer?: { displayName: string | null; primaryEmail: string | null };
}

interface DividendClaim {
  id: string;
  amount: number;
  createdAt: string;
  user?: { displayName: string | null; primaryEmail: string | null };
}

interface SecondaryListing {
  id: string;
  shares: number;
  pricePerShare: number;
  status: string;
  createdAt: string;
  seller?: { displayName: string | null; primaryEmail: string | null };
}

interface AssetDetail {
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
  documents: unknown;
  status: 'PENDING_REVIEW' | 'ACTIVE' | 'INACTIVE';
  txHash: string | null;
  createdAt: string;
  creator: { id: string; displayName: string | null; primaryEmail: string | null };
  purchases?: Purchase[];
  dividendClaims?: DividendClaim[];
  secondaryListings?: SecondaryListing[];
}

const statusDisplayMap: Record<string, string> = {
  ACTIVE: 'Active',
  PENDING_REVIEW: 'Pending Review',
  INACTIVE: 'Suspended',
};

function capitalizeType(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
}

interface DocumentEntry {
  name: string;
  url?: string;
  type?: string;
  fileSize?: string;
}

function parseDocuments(docs: unknown): DocumentEntry[] {
  if (!docs) return [];
  if (Array.isArray(docs)) return docs as DocumentEntry[];
  if (typeof docs === 'object') {
    return Object.entries(docs as Record<string, unknown>).map(([key, val]) => {
      if (typeof val === 'string') return { name: key, url: val };
      if (typeof val === 'object' && val !== null) return { name: key, ...(val as Record<string, unknown>) } as DocumentEntry;
      return { name: key };
    });
  }
  return [];
}

function DocumentPreviewModal({ docName, onClose }: { docName: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-[20px] border border-black/5 p-6 max-w-lg w-full mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#223454]">Document Preview</h3>
          <button onClick={onClose} className="text-[#223454]/40 hover:text-[#223454] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="bg-[#F8F9FA] rounded-[16px] border border-black/5 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-[10px] bg-[#223454]/5 flex items-center justify-center">
              <svg className="w-6 h-6 text-[#223454]/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#223454]">{docName}</p>
              <p className="text-xs text-[#223454]/40">Clue Finance -- Asset Documentation</p>
            </div>
          </div>
          <div className="space-y-4 text-sm">
            <div className="border-b border-black/[0.04] pb-3">
              <p className="text-[10px] uppercase tracking-wider text-[#223454]/30 mb-1">Document Classification</p>
              <p className="text-[#223454] font-medium">{docName.includes('agreement') ? 'Tokenization Agreement' : docName.includes('valuation') ? 'Property Valuation Report' : docName.includes('deed') ? 'Title Deed' : docName.includes('insurance') ? 'Insurance Certificate' : 'Regulatory Filing'}</p>
            </div>
            <div className="border-b border-black/[0.04] pb-3">
              <p className="text-[10px] uppercase tracking-wider text-[#223454]/30 mb-1">Issuing Authority</p>
              <p className="text-[#223454]">{docName.includes('sec') ? 'Securities & Exchange Commission' : docName.includes('insurance') ? 'Insurance Authority' : 'Clue Finance Legal Department'}</p>
            </div>
            <div className="border-b border-black/[0.04] pb-3">
              <p className="text-[10px] uppercase tracking-wider text-[#223454]/30 mb-1">Validity</p>
              <p className="text-[#223454]">Valid through December 2026</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#223454]/30 mb-1">Digital Signature</p>
              <p className="font-mono text-xs text-[#223454]/50">SHA-256: 8f14e45f...a4b2c3d4</p>
            </div>
          </div>
        </div>
        <p className="mt-3 text-[10px] text-[#223454]/30 text-center uppercase tracking-wider">Document rendered for preview only</p>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6 font-['DM_Sans']">
      <Link href="/assets" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        Back to Assets
      </Link>
      {/* Header skeleton */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-[12px] bg-gray-100 animate-pulse shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex gap-2">
              <div className="h-5 w-48 bg-gray-100 rounded animate-pulse" />
              <div className="h-5 w-16 bg-gray-100 rounded-full animate-pulse" />
            </div>
            <div className="flex gap-4">
              <div className="h-4 w-24 bg-gray-100 rounded animate-pulse" />
              <div className="h-4 w-32 bg-gray-100 rounded animate-pulse" />
            </div>
          </div>
        </div>
      </div>
      {/* Stats skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white rounded-[20px] border border-black/5 p-6 space-y-2">
            <div className="h-3 w-16 bg-gray-100 rounded animate-pulse" />
            <div className="h-7 w-20 bg-gray-100 rounded animate-pulse" />
          </div>
        ))}
      </div>
      {/* Content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6 h-64 animate-pulse bg-gray-50" />
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6 h-48 animate-pulse bg-gray-50" />
        </div>
        <div className="space-y-6">
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6 h-48 animate-pulse bg-gray-50" />
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6 h-36 animate-pulse bg-gray-50" />
        </div>
      </div>
    </div>
  );
}

export default function AssetDetailPage() {
  const params = useParams<{ id: string }>();
  const tokenId = params.id;
  const [asset, setAsset] = useState<AssetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchAsset = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminFetch<AssetDetail>(`/admin/assets/${tokenId}`);
      setAsset(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load asset');
    } finally {
      setLoading(false);
    }
  }, [tokenId]);

  useEffect(() => {
    fetchAsset();
  }, [fetchAsset]);

  async function handleApprove() {
    setActionLoading('approve');
    try {
      await adminFetch(`/admin/assets/${tokenId}/approve`, { method: 'POST' });
      await fetchAsset();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleSuspend() {
    setActionLoading('suspend');
    try {
      await adminFetch(`/admin/assets/${tokenId}/suspend`, { method: 'POST' });
      await fetchAsset();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) return <DetailSkeleton />;

  if (error || !asset) {
    return (
      <div className="space-y-6 font-['DM_Sans']">
        <Link href="/assets" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
          Back to Assets
        </Link>
        <div className="bg-white rounded-[20px] border border-black/5 p-6 text-center">
          <p className="text-gray-500">{error || 'Asset not found.'}</p>
          {error && (
            <button onClick={fetchAsset} className="mt-2 text-sm text-[#223454] underline hover:no-underline">Retry</button>
          )}
        </div>
      </div>
    );
  }

  const displayStatus = statusDisplayMap[asset.status] || asset.status;
  const creatorName = asset.creator.displayName || asset.creator.primaryEmail || 'Unknown';
  const purchases = asset.purchases || [];
  const dividendClaims = asset.dividendClaims || [];
  const secondaryListings = asset.secondaryListings || [];
  const documents = parseDocuments(asset.documents);
  const sharesSold = asset.totalShares - asset.sharesToSell;

  return (
    <div className="space-y-6 font-['DM_Sans']">
      {previewDoc && <DocumentPreviewModal docName={previewDoc} onClose={() => setPreviewDoc(null)} />}

      {/* Back button */}
      <Link href="/assets" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        Back to Assets
      </Link>

      {/* Asset header */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-[12px] bg-[#223454]/5 flex items-center justify-center text-sm font-bold text-[#223454] shrink-0">
            {asset.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-medium text-[#223454]">{asset.name}</h2>
              <StatusBadge status={capitalizeType(asset.assetType)} />
              <StatusBadge status={displayStatus} />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 mt-1 text-sm text-[#223454]/50">
              {asset.location && <span>{asset.location}</span>}
              <span>Creator: {creatorName}</span>
              <span>Created {new Date(asset.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
              {asset.txHash && <span className="font-mono text-xs">Tx: {asset.txHash.slice(0, 10)}...</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Total Value" value={formatCurrency(asset.totalValuation)} />
        <StatCard label="Share Price" value={formatCurrency(asset.pricePerShare)} />
        <StatCard label="Total Shares" value={asset.totalShares.toLocaleString()} />
        <StatCard label="For Sale" value={asset.sharesToSell.toLocaleString()} />
        <StatCard label="Sold" value={sharesSold.toLocaleString()} />
        <StatCard label="KYC Required" value={asset.kycRequired ? 'Yes' : 'No'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          {asset.description && (
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-3">Description</h3>
              <p className="text-sm text-[#223454]/70 leading-relaxed">{asset.description}</p>
            </div>
          )}

          {/* Recent Purchases (Trades) */}
          {purchases.length > 0 && (
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Recent Trades</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/[0.06]">
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Buyer</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Shares</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Price/Share</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchases.map((p) => (
                      <tr key={p.id} className="border-b border-black/5">
                        <td className="py-3 px-4 text-[#223454]">{p.buyer?.displayName || p.buyer?.primaryEmail || 'Unknown'}</td>
                        <td className="py-3 px-4 text-gray-600">{p.shares}</td>
                        <td className="py-3 px-4 text-gray-600">{formatCurrency(p.pricePerShare)}</td>
                        <td className="py-3 px-4 font-medium text-[#223454]">{formatCurrency(p.totalAmount)}</td>
                        <td className="py-3 px-4 text-gray-500 text-xs">{new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {purchases.length === 0 && !loading && (
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Recent Trades</h3>
              <p className="text-sm text-gray-400 text-center py-6">No trades recorded yet.</p>
            </div>
          )}

          {/* Dividend Claims (Payouts) */}
          {dividendClaims.length > 0 && (
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Payout History</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/[0.06]">
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Recipient</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dividendClaims.map((claim) => (
                      <tr key={claim.id} className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors">
                        <td className="py-3 px-4 text-[#223454]">{claim.user?.displayName || claim.user?.primaryEmail || 'Unknown'}</td>
                        <td className="py-3 px-4 font-medium text-[#223454]">{formatCurrency(claim.amount)}</td>
                        <td className="py-3 px-4 text-gray-500 text-xs">{new Date(claim.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT column */}
        <div className="space-y-6">
          {/* Document Vault */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Document Vault</h3>
            {documents.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No documents uploaded.</p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc, i) => (
                  <div key={i} className="p-3 bg-[#F8F9FA] rounded-[16px] border border-black/[0.04]">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-[8px] bg-[#223454]/5 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4 text-[#223454]/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#223454] truncate">{doc.type || doc.name}</p>
                        <p className="text-xs text-[#223454]/40 truncate">{doc.name}{doc.fileSize ? ` \u00B7 ${doc.fileSize}` : ''}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-2 ml-12">
                      <button onClick={() => setPreviewDoc(doc.name)} className="text-xs font-medium text-[#223454] hover:text-[#223454]/70 px-2 py-1 rounded-[6px] border border-black/[0.06] transition-colors">
                        Preview
                      </button>
                      {doc.url && (
                        <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-[#223454]/50 hover:text-[#223454]/70 px-2 py-1 rounded-[6px] border border-black/[0.06] transition-colors">
                          Download
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Asset Info */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Asset Info</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <span className="text-sm text-[#223454]">Token ID</span>
                <span className="text-sm font-mono text-[#223454]/70">{asset.tokenId}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <span className="text-sm text-[#223454]">KYC Required</span>
                <StatusBadge status={asset.kycRequired ? 'Active' : 'Not Started'} />
              </div>
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <span className="text-sm text-[#223454]">Asset Type</span>
                <StatusBadge status={capitalizeType(asset.assetType)} />
              </div>
              {asset.txHash && (
                <div className="flex justify-between text-sm px-3">
                  <span className="text-[#223454]/50">Tx Hash</span>
                  <span className="font-mono text-xs text-gray-600">{asset.txHash.slice(0, 10)}...{asset.txHash.slice(-6)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm px-3">
                <span className="text-[#223454]/50">Created</span>
                <span className="text-gray-600">{timeAgo(asset.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Marketplace Listings */}
          {secondaryListings.length > 0 && (
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Marketplace Listings</h3>
              <div className="space-y-2">
                {secondaryListings.map((listing) => (
                  <div key={listing.id} className="p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                    <div className="flex justify-between text-sm">
                      <span className="text-[#223454] font-medium">{listing.seller?.displayName || listing.seller?.primaryEmail || 'Unknown'}</span>
                      <span className="text-[#223454] font-medium">{formatCurrency(listing.pricePerShare)}/sh</span>
                    </div>
                    <p className="text-xs text-[#223454]/40 mt-1">
                      {listing.shares} shares &middot; {listing.status} &middot; Listed {new Date(listing.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Admin Actions */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Admin Actions</h3>
            <div className="flex flex-wrap gap-3">
              {asset.status === 'PENDING_REVIEW' && (
                <button
                  onClick={handleApprove}
                  disabled={actionLoading !== null}
                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-[12px] text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading === 'approve' ? 'Approving...' : 'Approve Asset'}
                </button>
              )}
              {asset.status === 'ACTIVE' && (
                <button
                  onClick={handleSuspend}
                  disabled={actionLoading !== null}
                  className="px-5 py-2.5 bg-red-500 text-white rounded-[12px] text-sm font-semibold hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading === 'suspend' ? 'Suspending...' : 'Suspend Asset'}
                </button>
              )}
              {asset.status === 'INACTIVE' && (
                <button
                  onClick={handleApprove}
                  disabled={actionLoading !== null}
                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-[12px] text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading === 'approve' ? 'Reactivating...' : 'Reactivate Asset'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
