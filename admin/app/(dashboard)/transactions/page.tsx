'use client';

import { useState, useEffect, useCallback } from 'react';
import SearchInput from '@/components/SearchInput';
import StatusBadge from '@/components/StatusBadge';
import { adminFetch } from '@/lib/admin-api';
import { formatCurrency, truncateAddress } from '@/lib/utils';

interface Transaction {
  id: string;
  type: string;
  user: string;
  assetName: string;
  tokenId: string;
  shares: number;
  amount: number;
  date: string;
  status: string;
  txHash: string;
}

const typeFilters = ['All', 'Buy', 'Sell', 'Payout'] as const;

export default function TransactionsPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (typeFilter !== 'All') params.set('type', typeFilter);
      params.set('limit', '30');
      const res = await adminFetch<Transaction[]>(`/admin/transactions?${params.toString()}`);
      setTransactions(res);
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter]);

  useEffect(() => {
    const timeout = setTimeout(fetchTransactions, 300);
    return () => clearTimeout(timeout);
  }, [fetchTransactions]);

  return (
    <div className="space-y-6 font-['DM_Sans']">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="w-full sm:w-80">
            <SearchInput placeholder="Search transactions..." value={search} onChange={setSearch} />
          </div>
          <div className="flex gap-2">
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
          </div>
        </div>
        <button className="px-4 py-2.5 bg-white border border-black/[0.06] rounded-[12px] text-sm font-medium text-[#223454] hover:border-[#223454]/20 transition-colors flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Export CSV
        </button>
      </div>

      <div className="bg-white rounded-[20px] border border-black/5 p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Shares</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Tx Hash</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="border-b border-black/[0.04]">
                    <td className="py-3.5 px-4"><div className="h-3.5 w-16 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-14 bg-gray-200 rounded-full animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-24 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-32 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-10 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-20 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-24 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 bg-gray-200 rounded-full animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-20 bg-gray-200 rounded animate-pulse" /></td>
                  </tr>
                ))
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <svg className="w-10 h-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
                      </svg>
                      <p className="text-sm text-gray-500">No transactions found</p>
                      <p className="text-xs text-gray-400">Try adjusting your search or filters</p>
                    </div>
                  </td>
                </tr>
              ) : (
                transactions.map((r) => (
                  <tr key={r.id} className="border-b border-black/[0.04] hover:bg-[#F8F9FA] transition-colors cursor-pointer">
                    <td className="py-3.5 px-4"><span className="font-mono text-xs text-gray-500">{r.id?.slice(0, 8) || '--'}</span></td>
                    <td className="py-3.5 px-4"><StatusBadge status={r.type} /></td>
                    <td className="py-3.5 px-4"><span className="font-medium text-[#223454]">{r.user || '--'}</span></td>
                    <td className="py-3.5 px-4"><span className="text-gray-600 truncate max-w-[180px] block">{r.assetName || '--'}</span></td>
                    <td className="py-3.5 px-4"><span className="text-gray-600">{r.shares > 0 ? r.shares : '--'}</span></td>
                    <td className="py-3.5 px-4"><span className="font-medium text-[#223454]">{formatCurrency(r.amount)}</span></td>
                    <td className="py-3.5 px-4">
                      <span className="text-gray-500 text-xs">
                        {r.date
                          ? new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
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
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-black/[0.04]">
          <p className="text-sm text-gray-500">
            {loading ? (
              <span className="inline-block h-3.5 w-32 bg-gray-200 rounded animate-pulse" />
            ) : (
              `Showing ${transactions.length} transactions`
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
