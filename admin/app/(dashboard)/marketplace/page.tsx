'use client';

import { useState, useEffect, useCallback } from 'react';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import { adminFetch } from '@/lib/admin-api';
import { formatCurrency, truncateAddress } from '@/lib/utils';

interface Listing {
  id: string;
  onChainId: string;
  assetName: string;
  tokenId: string;
  seller: string;
  shares: number;
  remaining: number;
  pricePerShare: number;
  totalValue: number;
  status: string;
  date: string;
  txHash: string;
}

interface MarketplaceResponse {
  listings: Listing[];
  stats: {
    activeListings: number;
    totalListings: number;
  };
}

export default function MarketplacePage() {
  const [data, setData] = useState<MarketplaceResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMarketplace = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<MarketplaceResponse>('/admin/marketplace');
      setData(res);
    } catch (err) {
      console.error('Failed to fetch marketplace:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMarketplace();
  }, [fetchMarketplace]);

  const listings = data?.listings ?? [];
  const stats = data?.stats ?? { activeListings: 0, totalListings: 0 };
  const totalVolume = listings.reduce((sum, l) => sum + l.totalValue, 0);
  const activeListings = listings.filter((l) => l.status === 'Active');
  const avgPrice = activeListings.length > 0
    ? activeListings.reduce((s, l) => s + l.pricePerShare, 0) / activeListings.length
    : 0;

  return (
    <div className="space-y-6 font-['DM_Sans']">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-[20px] border border-black/5 p-6">
              <div className="h-3 w-24 bg-gray-200 rounded animate-pulse mb-3" />
              <div className="h-7 w-20 bg-gray-200 rounded animate-pulse" />
            </div>
          ))
        ) : (
          <>
            <StatCard
              label="Active Listings"
              value={String(stats.activeListings)}
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" /></svg>}
            />
            <StatCard
              label="Total Volume"
              value={formatCurrency(totalVolume)}
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>}
            />
            <StatCard
              label="Avg. Price/Share"
              value={formatCurrency(Math.round(avgPrice))}
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg>}
            />
          </>
        )}
      </div>

      <div className="bg-white rounded-[20px] border border-black/5 p-6">
        <h3 className="text-sm font-semibold text-[#223454] mb-4">Listings</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Seller</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Shares</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Remaining</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Price/Share</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Listed</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Tx Hash</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-black/[0.04]">
                    <td className="py-3.5 px-4"><div className="h-3.5 w-32 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-24 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-10 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-10 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-16 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-20 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-16 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 bg-gray-200 rounded-full animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-20 bg-gray-200 rounded animate-pulse" /></td>
                  </tr>
                ))
              ) : listings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <svg className="w-10 h-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
                      </svg>
                      <p className="text-sm text-gray-500">No listings found</p>
                      <p className="text-xs text-gray-400">Secondary market listings will appear here</p>
                    </div>
                  </td>
                </tr>
              ) : (
                listings.map((r) => (
                  <tr key={r.id} className="border-b border-black/[0.04] hover:bg-[#F8F9FA] transition-colors cursor-pointer">
                    <td className="py-3.5 px-4"><span className="font-medium text-[#223454]">{r.assetName || '--'}</span></td>
                    <td className="py-3.5 px-4"><span className="text-gray-600 font-mono text-xs">{r.seller ? truncateAddress(r.seller) : '--'}</span></td>
                    <td className="py-3.5 px-4"><span className="text-gray-600">{r.shares}</span></td>
                    <td className="py-3.5 px-4"><span className="text-gray-600">{r.remaining}</span></td>
                    <td className="py-3.5 px-4"><span className="font-medium text-[#223454]">{formatCurrency(r.pricePerShare)}</span></td>
                    <td className="py-3.5 px-4"><span className="font-medium text-[#223454]">{formatCurrency(r.totalValue)}</span></td>
                    <td className="py-3.5 px-4">
                      <span className="text-gray-500 text-xs">
                        {r.date
                          ? new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          : '--'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4"><StatusBadge status={r.status} /></td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs text-gray-400">
                        {r.txHash ? truncateAddress(r.txHash) : '--'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && listings.length > 0 && (
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-black/[0.04]">
            <p className="text-sm text-gray-500">
              Showing {listings.length} of {stats.totalListings} listings
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
