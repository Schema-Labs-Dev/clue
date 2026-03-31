'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';
import StatCard from '@/components/StatCard';
import { adminFetch } from '@/lib/admin-api';
import { formatCurrency, truncateAddress, timeAgo } from '@/lib/utils';

interface UserDetail {
  id: string;
  name: string;
  email: string;
  wallets: { address: string; type: string; chainId: number }[];
  status: string;
  role: string;
  joinedDate: string;
  assetsCreated: number;
  totalInvested: number;
  totalYield: number;
  totalTransactions: number;
  purchases: { id: string; assetName: string; shares: number; pricePerShare: number; total: number; date: string; txHash: string | null }[];
  claims: { id: string; assetName: string; amount: number; date: string; txHash: string | null }[];
  sessions: { id: string; date: string; ipAddress: string | null; userAgent: string | null }[];
}

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const loadUser = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminFetch<UserDetail>(`/admin/users/${params.id}`);
      setUser(data);
    } catch { /* */ }
    setLoading(false);
  }, [params.id]);

  useEffect(() => { loadUser(); }, [loadUser]);

  const handleSuspend = async () => {
    setActionLoading(true);
    await adminFetch(`/admin/users/${params.id}/suspend`, { method: 'POST' });
    await loadUser();
    setActionLoading(false);
  };

  const handleActivate = async () => {
    setActionLoading(true);
    await adminFetch(`/admin/users/${params.id}/activate`, { method: 'POST' });
    await loadUser();
    setActionLoading(false);
  };

  if (loading) {
    return (
      <div className="space-y-6 font-['DM_Sans']">
        <Link href="/users" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454]">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
          Back to Users
        </Link>
        <div className="bg-white rounded-[20px] border border-black/5 p-12 text-center animate-pulse">
          <div className="h-6 w-48 bg-black/10 rounded mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-6 font-['DM_Sans']">
        <Link href="/users" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454]">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
          Back to Users
        </Link>
        <div className="bg-white rounded-[20px] border border-black/5 p-6 text-center">
          <p className="text-gray-500">User not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-['DM_Sans']">
      <Link href="/users" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        Back to Users
      </Link>

      {/* Header */}
      <div className="bg-white rounded-[20px] border border-black/5 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#223454]/10 flex items-center justify-center text-[#223454] text-xl font-semibold">
              {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-[#223454]">{user.name}</h1>
                <StatusBadge status={user.status} />
                {user.role === 'ADMIN' && <StatusBadge status="Admin" />}
              </div>
              <p className="text-[#223454]/50 text-sm mt-0.5">{user.email}</p>
              {user.wallets[0] && (
                <p className="text-[#223454]/40 text-xs font-mono mt-0.5">{user.wallets[0].address}</p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {user.status !== 'SUSPENDED' ? (
              <button onClick={handleSuspend} disabled={actionLoading} className="px-4 py-2 rounded-[10px] bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 disabled:opacity-50">
                Suspend User
              </button>
            ) : (
              <button onClick={handleActivate} disabled={actionLoading} className="px-4 py-2 rounded-[10px] bg-emerald-50 text-emerald-600 text-sm font-medium hover:bg-emerald-100 disabled:opacity-50">
                Activate User
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Assets Created" value={String(user.assetsCreated)} />
        <StatCard label="Total Invested" value={formatCurrency(user.totalInvested)} />
        <StatCard label="Yield Earned" value={formatCurrency(user.totalYield)} />
        <StatCard label="Transactions" value={String(user.totalTransactions)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Purchases */}
        <div className="lg:col-span-2 bg-white rounded-[20px] border border-black/5 p-6">
          <h2 className="text-sm font-semibold text-[#223454] mb-4">Purchase History</h2>
          {user.purchases.length === 0 ? (
            <p className="text-[#223454]/40 text-sm text-center py-6">No purchases</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[#223454]/40 text-xs uppercase">
                    <th className="pb-3 font-medium">Asset</th>
                    <th className="pb-3 font-medium">Shares</th>
                    <th className="pb-3 font-medium">Total</th>
                    <th className="pb-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {user.purchases.map((p) => (
                    <tr key={p.id} className="border-t border-black/5">
                      <td className="py-3 text-[#223454] font-medium">{p.assetName}</td>
                      <td className="py-3 text-[#223454]/70">{p.shares}</td>
                      <td className="py-3 text-[#223454]/70">{formatCurrency(p.total)}</td>
                      <td className="py-3 text-[#223454]/50">{timeAgo(p.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Wallets */}
          <div className="bg-white rounded-[20px] border border-black/5 p-6">
            <h2 className="text-sm font-semibold text-[#223454] mb-4">Wallets</h2>
            {user.wallets.map((w, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-black/5 last:border-0">
                <span className="text-[#223454] text-xs font-mono">{truncateAddress(w.address)}</span>
                <StatusBadge status={w.type} />
              </div>
            ))}
          </div>

          {/* Dividend Claims */}
          <div className="bg-white rounded-[20px] border border-black/5 p-6">
            <h2 className="text-sm font-semibold text-[#223454] mb-4">Dividend Claims</h2>
            {user.claims.length === 0 ? (
              <p className="text-[#223454]/40 text-sm text-center py-4">No claims</p>
            ) : (
              user.claims.slice(0, 5).map((c) => (
                <div key={c.id} className="flex items-center justify-between py-2 border-b border-black/5 last:border-0">
                  <div>
                    <p className="text-[#223454] text-sm">{c.assetName}</p>
                    <p className="text-[#223454]/40 text-xs">{timeAgo(c.date)}</p>
                  </div>
                  <span className="text-emerald-600 text-sm font-medium">{formatCurrency(c.amount)}</span>
                </div>
              ))
            )}
          </div>

          {/* Login History */}
          <div className="bg-white rounded-[20px] border border-black/5 p-6">
            <h2 className="text-sm font-semibold text-[#223454] mb-4">Recent Sessions</h2>
            {user.sessions.slice(0, 5).map((s) => (
              <div key={s.id} className="py-2 border-b border-black/5 last:border-0">
                <p className="text-[#223454] text-xs">{timeAgo(s.date)}</p>
                <p className="text-[#223454]/40 text-[10px] mt-0.5">{s.ipAddress ?? 'Unknown IP'}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
