'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import SearchInput from '@/components/SearchInput';
import StatusBadge from '@/components/StatusBadge';
import { adminFetch } from '@/lib/admin-api';
import { truncateAddress } from '@/lib/utils';

interface User {
  id: string;
  name: string;
  email: string;
  wallet: string;
  status: string;
  role: string;
  assetsOwned: number;
  joinedDate: string;
}

interface UsersResponse {
  users: User[];
  total: number;
  page: number;
  pages: number;
}

const filters = ['All', 'Verified', 'Pending', 'Suspended'] as const;
const LIMIT = 20;

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('All');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (filter !== 'All') params.set('status', filter);
      params.set('page', String(page));
      params.set('limit', String(LIMIT));
      const res = await adminFetch<UsersResponse>(`/admin/users?${params.toString()}`);
      setData(res);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  }, [search, filter, page]);

  useEffect(() => {
    const timeout = setTimeout(fetchUsers, 300);
    return () => clearTimeout(timeout);
  }, [fetchUsers]);

  // Reset page when filter/search changes
  useEffect(() => {
    setPage(1);
  }, [search, filter]);

  const handleAction = async (userId: string, action: 'suspend' | 'activate') => {
    setActionLoading(userId);
    try {
      await adminFetch(`/admin/users/${userId}/${action}`, { method: 'POST' });
      await fetchUsers();
    } catch (err) {
      console.error(`Failed to ${action} user:`, err);
    } finally {
      setActionLoading(null);
    }
  };

  const users = data?.users ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.pages ?? 1;

  return (
    <div className="space-y-6">
      {/* Search + filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="w-full sm:w-80">
          <SearchInput placeholder="Search users..." value={search} onChange={setSearch} />
        </div>
        <div className="flex gap-2">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-[12px] text-sm font-medium transition-colors border ${
                filter === f
                  ? 'bg-[#223454] text-white border-[#223454]'
                  : 'bg-white text-[#223454]/70 border-black/[0.06] hover:border-[#223454]/20'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Wallet</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Assets</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-black/5">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse shrink-0" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-28 bg-gray-200 rounded animate-pulse" />
                          <div className="h-3 w-36 bg-gray-100 rounded animate-pulse" />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-24 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-16 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 bg-gray-200 rounded-full animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-8 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-3.5 w-20 bg-gray-200 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-7 w-16 bg-gray-200 rounded animate-pulse" /></td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <svg className="w-10 h-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                      </svg>
                      <p className="text-sm text-gray-500">No users found</p>
                      <p className="text-xs text-gray-400">Try adjusting your search or filters</p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors">
                    <td className="py-3.5 px-4">
                      <Link href={`/users/${user.id}`} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#223454]/10 flex items-center justify-center text-[#223454] text-xs font-semibold shrink-0">
                          {user.name ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#223454] truncate">{user.name || 'Unnamed'}</p>
                          <p className="text-xs text-gray-400 truncate">{user.email || '--'}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 font-mono text-xs">{user.wallet ? truncateAddress(user.wallet) : '--'}</td>
                    <td className="py-3.5 px-4 text-gray-600 capitalize">{user.role || '--'}</td>
                    <td className="py-3.5 px-4"><StatusBadge status={user.status || 'Pending'} /></td>
                    <td className="py-3.5 px-4 text-gray-600">{user.assetsOwned ?? 0}</td>
                    <td className="py-3.5 px-4 text-gray-500 text-xs">
                      {user.joinedDate
                        ? new Date(user.joinedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : '--'}
                    </td>
                    <td className="py-3.5 px-4">
                      {user.status === 'Suspended' ? (
                        <button
                          onClick={(e) => { e.preventDefault(); handleAction(user.id, 'activate'); }}
                          disabled={actionLoading === user.id}
                          className="px-3 py-1.5 text-xs font-medium rounded-[8px] border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                        >
                          {actionLoading === user.id ? 'Activating...' : 'Activate'}
                        </button>
                      ) : user.status === 'Verified' || user.status === 'Active' ? (
                        <button
                          onClick={(e) => { e.preventDefault(); handleAction(user.id, 'suspend'); }}
                          disabled={actionLoading === user.id}
                          className="px-3 py-1.5 text-xs font-medium rounded-[8px] border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 transition-colors disabled:opacity-50"
                        >
                          {actionLoading === user.id ? 'Suspending...' : 'Suspend'}
                        </button>
                      ) : null}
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
              `Showing ${users.length} of ${total} users`
            )}
          </p>
          {totalPages > 1 && (
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-[8px] text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors disabled:opacity-30"
              >
                Prev
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`px-3 py-1.5 rounded-[8px] text-sm font-medium transition-colors ${
                      page === pageNum ? 'bg-[#223454] text-white' : 'text-gray-500 hover:bg-gray-100'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 rounded-[8px] text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors disabled:opacity-30"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
