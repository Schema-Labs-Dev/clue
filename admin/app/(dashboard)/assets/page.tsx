'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import SearchInput from '@/components/SearchInput';
import StatusBadge from '@/components/StatusBadge';
import { adminFetch } from '@/lib/admin-api';
import { formatCurrency } from '@/lib/utils';

const typeFilters = ['All', 'Property', 'Business', 'Investment'] as const;
const statusFilters = ['All Statuses', 'Active', 'Pending Review', 'Suspended'] as const;

interface Asset {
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
}

const statusDisplayMap: Record<string, string> = {
  ACTIVE: 'Active',
  PENDING_REVIEW: 'Pending Review',
  INACTIVE: 'Suspended',
};

const statusApiMap: Record<string, string> = {
  'All Statuses': '',
  Active: 'ACTIVE',
  'Pending Review': 'PENDING_REVIEW',
  Suspended: 'INACTIVE',
};

function capitalizeType(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
}

function TableSkeleton() {
  return (
    <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/[0.06]">
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Total Value</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Shares</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="border-b border-black/5">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[10px] bg-gray-100 animate-pulse shrink-0" />
                    <div className="min-w-0 space-y-1.5">
                      <div className="h-4 w-36 bg-gray-100 rounded animate-pulse" />
                      <div className="h-3 w-24 bg-gray-100 rounded animate-pulse" />
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4"><div className="h-5 w-16 bg-gray-100 rounded-full animate-pulse" /></td>
                <td className="py-3.5 px-4"><div className="h-4 w-20 bg-gray-100 rounded animate-pulse" /></td>
                <td className="py-3.5 px-4"><div className="h-4 w-14 bg-gray-100 rounded animate-pulse" /></td>
                <td className="py-3.5 px-4"><div className="h-5 w-20 bg-gray-100 rounded-full animate-pulse" /></td>
                <td className="py-3.5 px-4"><div className="h-3 w-20 bg-gray-100 rounded animate-pulse" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AssetsPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All Statuses');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (typeFilter !== 'All') params.set('type', typeFilter.toUpperCase());
      if (statusFilter !== 'All Statuses') params.set('status', statusApiMap[statusFilter]);
      const qs = params.toString();
      const data = await adminFetch<Asset[]>(`/admin/assets${qs ? `?${qs}` : ''}`);
      setAssets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assets');
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, statusFilter]);

  useEffect(() => {
    const timeout = setTimeout(fetchAssets, 300);
    return () => clearTimeout(timeout);
  }, [fetchAssets]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="w-full sm:w-80">
          <SearchInput placeholder="Search assets..." value={search} onChange={setSearch} />
        </div>
        <div className="flex flex-wrap gap-2">
          {typeFilters.map((f) => (
            <button
              key={f}
              onClick={() => setTypeFilter(f)}
              className={`px-4 py-2 rounded-[12px] text-sm font-medium transition-colors border ${
                typeFilter === f ? 'bg-[#223454] text-white border-[#223454]' : 'bg-white text-[#223454]/70 border-black/[0.06] hover:border-[#223454]/20'
              }`}
            >
              {f}
            </button>
          ))}
          <div className="w-px bg-black/10 mx-1 hidden sm:block" />
          {statusFilters.map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-4 py-2 rounded-[12px] text-sm font-medium transition-colors border ${
                statusFilter === f ? 'bg-[#5E6651] text-white border-[#5E6651]' : 'bg-white text-[#223454]/70 border-black/[0.06] hover:border-[#223454]/20'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-[14px] px-4 py-3">
          {error}
          <button onClick={fetchAssets} className="ml-2 underline hover:no-underline">Retry</button>
        </div>
      )}

      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/[0.06]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Total Value</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Shares</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                </tr>
              </thead>
              <tbody>
                {assets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-400 text-sm">No assets found.</td>
                  </tr>
                ) : (
                  assets.map((asset) => (
                    <Link key={asset.id} href={`/assets/${asset.tokenId}`} className="contents">
                      <tr className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors cursor-pointer">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-[10px] bg-[#223454]/5 flex items-center justify-center text-[#223454] text-xs font-bold shrink-0">
                              {asset.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#223454] truncate">{asset.name}</p>
                              <p className="text-xs text-gray-400">{asset.creator.displayName || asset.creator.primaryEmail || 'Unknown'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4"><StatusBadge status={capitalizeType(asset.assetType)} /></td>
                        <td className="py-3.5 px-4 font-medium text-[#223454]">{formatCurrency(asset.totalValuation)}</td>
                        <td className="py-3.5 px-4 text-gray-600">{asset.totalShares.toLocaleString()}</td>
                        <td className="py-3.5 px-4"><StatusBadge status={statusDisplayMap[asset.status] || asset.status} /></td>
                        <td className="py-3.5 px-4 text-gray-500 text-xs">{new Date(asset.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      </tr>
                    </Link>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
