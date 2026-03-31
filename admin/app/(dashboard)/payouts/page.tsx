'use client';

import { useState, useEffect, useCallback } from 'react';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import { adminFetch } from '@/lib/admin-api';
import { formatCurrency } from '@/lib/utils';

interface Payout {
  tokenId: string;
  assetName: string;
  totalAmount: number;
  recipients: number;
  latestDate: string;
  status: string;
}

export default function PayoutsPage() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPayouts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<Payout[]>('/admin/payouts');
      setPayouts(res);
    } catch (err) {
      console.error('Failed to fetch payouts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayouts();
  }, [fetchPayouts]);

  const totalDistributed = payouts
    .filter((p) => p.status === 'Distributed')
    .reduce((sum, p) => sum + p.totalAmount, 0);
  const pending = payouts
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.totalAmount, 0);
  const failed = payouts.filter((p) => p.status === 'Failed').length;
  const totalRecipients = payouts.reduce((sum, p) => sum + p.recipients, 0);

  return (
    <div className="space-y-6 font-['DM_Sans']">
      <div className="flex items-center justify-between">
        <div />
        <button className="px-5 py-2.5 bg-[#223454] text-white rounded-[12px] text-sm font-semibold hover:bg-[#1a2840] transition-colors flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Trigger Payout
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-[20px] border border-black/5 p-6">
              <div className="h-3 w-24 bg-gray-200 rounded animate-pulse mb-3" />
              <div className="h-7 w-20 bg-gray-200 rounded animate-pulse" />
            </div>
          ))
        ) : (
          <>
            <StatCard label="Total Distributed" value={formatCurrency(totalDistributed)} />
            <StatCard label="Total Recipients" value={String(totalRecipients)} />
            <StatCard label="Pending" value={formatCurrency(pending)} />
            <StatCard label="Failed" value={String(failed)} />
          </>
        )}
      </div>

      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Token ID</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Recipients</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-black/[0.04]">
                    <td className="py-3.5 px-4"><div className="h-3.5 w-32 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-10 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-20 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-10 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 bg-gray-200 rounded-full animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-24 bg-gray-200 rounded animate-pulse" /></td>
                  </tr>
                ))
              ) : payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <svg className="w-10 h-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
                      </svg>
                      <p className="text-sm text-gray-500">No payouts found</p>
                      <p className="text-xs text-gray-400">Dividend payouts will appear here once distributed</p>
                    </div>
                  </td>
                </tr>
              ) : (
                payouts.map((r) => (
                  <tr key={`${r.tokenId}-${r.latestDate}`} className="border-b border-black/[0.04] hover:bg-[#F8F9FA] transition-colors cursor-pointer">
                    <td className="py-3.5 px-4"><span className="font-medium text-[#223454]">{r.assetName || '--'}</span></td>
                    <td className="py-3.5 px-4"><span className="text-gray-600 font-mono text-xs">{r.tokenId}</span></td>
                    <td className="py-3.5 px-4"><span className="font-medium text-[#223454]">{formatCurrency(r.totalAmount)}</span></td>
                    <td className="py-3.5 px-4"><span className="text-gray-600">{r.recipients}</span></td>
                    <td className="py-3.5 px-4"><StatusBadge status={r.status} /></td>
                    <td className="py-3.5 px-4">
                      <span className="text-gray-500 text-xs">
                        {r.latestDate
                          ? new Date(r.latestDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                          : '--'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
