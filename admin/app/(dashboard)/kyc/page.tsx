'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import { adminFetch } from '@/lib/admin-api';
import { truncateAddress, timeAgo } from '@/lib/utils';

interface UserRow {
  id: string;
  name: string;
  email: string;
  wallet: string;
  status: string;
  role: string;
  assetsOwned: number;
  joinedDate: string;
}

export default function KYCPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'ACTIVE' | 'PENDING' | 'SUSPENDED'>('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminFetch<{ users: UserRow[] }>('/admin/users?limit=100');
      setUsers(data.users);
    } catch { /* */ }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = filter === 'all' ? users : users.filter((u) => u.status === filter);
  const activeCount = users.filter((u) => u.status === 'ACTIVE').length;
  const pendingCount = users.filter((u) => u.status === 'PENDING').length;
  const suspendedCount = users.filter((u) => u.status === 'SUSPENDED').length;

  const tabs = [
    { key: 'all' as const, label: 'All Users' },
    { key: 'ACTIVE' as const, label: 'Verified' },
    { key: 'PENDING' as const, label: 'Pending' },
    { key: 'SUSPENDED' as const, label: 'Suspended' },
  ];

  return (
    <div className="space-y-6 font-['DM_Sans']">
      <div>
        <h1 className="text-xl font-bold text-[#223454]">KYC & User Verification</h1>
        <p className="text-[#223454]/50 text-sm mt-1">Manage user verification status. KYC is enforced on-chain via KYCRegistry.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={String(users.length)} />
        <StatCard label="Active / Verified" value={String(activeCount)} trend={`${users.length > 0 ? ((activeCount / users.length) * 100).toFixed(0) : 0}%`} />
        <StatCard label="Pending" value={String(pendingCount)} />
        <StatCard label="Suspended" value={String(suspendedCount)} />
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              filter === tab.key
                ? 'bg-[#223454] text-white'
                : 'bg-white border border-black/[0.06] text-[#223454]/60 hover:text-[#223454]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-[20px] border border-black/5 p-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 bg-black/5 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-[#223454]/40 text-sm text-center py-8">No users found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[#223454]/40 text-xs uppercase border-b border-black/5">
                  <th className="pb-3 font-medium">User</th>
                  <th className="pb-3 font-medium">Wallet</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Assets</th>
                  <th className="pb-3 font-medium">Joined</th>
                  <th className="pb-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-b border-black/[0.04] hover:bg-[#F8F9FA] transition-colors">
                    <td className="py-3">
                      <p className="text-[#223454] font-medium">{u.name}</p>
                      <p className="text-[#223454]/40 text-xs">{u.email}</p>
                    </td>
                    <td className="py-3 text-[#223454]/60 font-mono text-xs">{u.wallet ? truncateAddress(u.wallet) : '—'}</td>
                    <td className="py-3"><StatusBadge status={u.status} /></td>
                    <td className="py-3 text-[#223454]/60">{u.assetsOwned}</td>
                    <td className="py-3 text-[#223454]/50 text-xs">{timeAgo(u.joinedDate)}</td>
                    <td className="py-3">
                      <Link href={`/users/${u.id}`} className="text-[#223454]/60 hover:text-[#223454] text-xs font-medium">
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
