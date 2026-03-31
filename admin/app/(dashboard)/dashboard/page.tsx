'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import { adminFetch } from '@/lib/admin-api';
import { formatCurrency, formatCompact, timeAgo, truncateAddress } from '@/lib/utils';

/* ---------- Type definitions for API responses ---------- */

interface Stats {
  totalUsers: number;
  activeAssets: number;
  pendingAssets: number;
  totalValueLocked: number;
  totalPayouts: number;
}

interface User {
  id: string;
  email: string;
  walletAddress?: string;
  displayName?: string;
  kycStatus?: string;
  createdAt: string;
}

interface Asset {
  id: string;
  name: string;
  type: string;
  status: string;
  totalValue: number;
  sharePrice: number;
  creator?: { displayName?: string; email?: string };
}

interface Transaction {
  id: string;
  type: string;
  user?: string;
  userAddress?: string;
  asset?: string;
  assetName?: string;
  amount: number;
  date: string;
  createdAt?: string;
  status: string;
}

/* ---------- Skeleton helpers ---------- */

function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-[20px] border border-black/5 p-6 animate-pulse">
      <div className="h-3 w-20 bg-gray-200 rounded mb-3" />
      <div className="h-8 w-24 bg-gray-200 rounded mb-2" />
      <div className="h-3 w-28 bg-gray-100 rounded" />
    </div>
  );
}

function TableRowSkeleton({ cols }: { cols: number }) {
  return (
    <tr className="border-b border-black/5">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="py-3 px-4">
          <div className="h-4 bg-gray-100 rounded animate-pulse w-3/4" />
        </td>
      ))}
    </tr>
  );
}

function ChartSkeleton({ label }: { label: string }) {
  return (
    <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
      <h3 className="text-sm font-semibold text-[#223454] mb-4">{label}</h3>
      <div className="flex items-end gap-3 h-40">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full relative flex items-end justify-center" style={{ height: '120px' }}>
              <div
                className="w-full max-w-[40px] rounded-t-[6px] bg-gray-100 animate-pulse"
                style={{ height: `${30 + Math.random() * 60}%` }}
              />
            </div>
            <div className="h-2 w-6 bg-gray-100 rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Main component ---------- */

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<User[] | null>(null);
  const [usersTotal, setUsersTotal] = useState<number>(0);
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [statsRes, usersRes, assetsRes, txRes] = await Promise.all([
          adminFetch<Stats>('/admin/stats'),
          adminFetch<{ users: User[]; total: number; page: number; pages: number }>('/admin/users?page=1&limit=5'),
          adminFetch<Asset[]>('/admin/assets'),
          adminFetch<Transaction[]>('/admin/transactions?limit=8'),
        ]);

        if (cancelled) return;

        setStats(statsRes);
        setUsers(usersRes.users);
        setUsersTotal(usersRes.total);
        setAssets(assetsRes);
        setTransactions(txRes);
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message ?? 'Failed to load dashboard data');
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  /* Derived data */
  const pendingAssetsList = assets?.filter((a) => a.status === 'Pending' || a.status === 'Pending Review' || a.status === 'Pending Approval').slice(0, 5) ?? [];
  const activeAssetsList = assets?.filter((a) => a.status === 'Active').sort((a, b) => b.totalValue - a.totalValue).slice(0, 5) ?? [];

  /* Error banner */
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-medium text-[#223454]">Welcome back, Admin</h2>
          <p className="text-sm text-[#223454]/50">Here is what is happening on the Clue platform today.</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-[20px] p-6 text-center">
          <p className="text-sm font-medium text-red-700">Failed to load dashboard data</p>
          <p className="text-xs text-red-500 mt-1">{error}</p>
          <button
            onClick={() => { setError(null); window.location.reload(); }}
            className="mt-3 text-xs font-medium text-[#223454] px-4 py-2 rounded-[8px] border border-black/[0.06] hover:border-[#223454]/15 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome greeting */}
      <div>
        <h2 className="text-xl font-medium text-[#223454]">Welcome back, Admin</h2>
        <p className="text-sm text-[#223454]/50">Here is what is happening on the Clue platform today.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats ? (
          <>
            <StatCard
              label="Total Users"
              value={stats.totalUsers.toLocaleString()}
              trend={`${usersTotal.toLocaleString()} registered`}
              href="/users"
            />
            <StatCard
              label="Active Assets"
              value={String(stats.activeAssets)}
              trend={`${stats.pendingAssets} pending review`}
              href="/assets"
            />
            <StatCard
              label="Pending Assets"
              value={String(stats.pendingAssets)}
              trend="Awaiting approval"
              href="/assets"
            />
            <StatCard
              label="Total Value Locked"
              value={formatCompact(stats.totalValueLocked)}
              trend={formatCurrency(stats.totalValueLocked)}
              href="/assets"
            />
            <StatCard
              label="Total Payouts"
              value={formatCompact(stats.totalPayouts)}
              trend={formatCurrency(stats.totalPayouts)}
              href="/payouts"
            />
          </>
        ) : (
          Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
        )}
      </div>

      {/* Charts — placeholder with note about real transaction data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {transactions ? (
          <>
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Transaction Volume</h3>
              <div className="flex items-center justify-center h-40 text-center">
                <div>
                  <p className="text-3xl font-medium text-[#223454]">
                    {formatCompact(transactions.reduce((sum, tx) => sum + (tx.amount || 0), 0))}
                  </p>
                  <p className="text-xs text-[#223454]/40 mt-2">
                    Total from {transactions.length} recent transactions
                  </p>
                  <p className="text-[10px] text-[#223454]/30 mt-1">Data from real transactions</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Platform Overview</h3>
              <div className="flex items-center justify-center h-40 text-center">
                <div>
                  <p className="text-3xl font-medium text-[#223454]">
                    {stats ? stats.activeAssets + stats.pendingAssets : '—'}
                  </p>
                  <p className="text-xs text-[#223454]/40 mt-2">Total assets on platform</p>
                  <p className="text-[10px] text-[#223454]/30 mt-1">
                    {stats ? `${stats.activeAssets} active · ${stats.pendingAssets} pending` : 'Loading...'}
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <ChartSkeleton label="Transaction Volume" />
            <ChartSkeleton label="Platform Overview" />
          </>
        )}
      </div>

      {/* Pending Assets */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#223454]">Pending Assets</h3>
          <Link href="/assets" className="text-xs font-medium text-[#223454]/60 hover:text-[#223454] transition-colors">
            View All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Creator</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody>
              {assets === null ? (
                Array.from({ length: 3 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
              ) : pendingAssetsList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[#223454]/40">
                    No pending assets to review
                  </td>
                </tr>
              ) : (
                pendingAssetsList.map((asset) => (
                  <tr key={asset.id} className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#223454]">{asset.name}</td>
                    <td className="py-3 px-4"><StatusBadge status={asset.type || 'Asset'} /></td>
                    <td className="py-3 px-4 text-gray-600">{asset.creator?.displayName || asset.creator?.email || '—'}</td>
                    <td className="py-3 px-4 font-medium text-[#223454]">{formatCurrency(asset.totalValue)}</td>
                    <td className="py-3 px-4"><StatusBadge status={asset.status} /></td>
                    <td className="py-3 px-4">
                      <Link
                        href={`/assets/${asset.id}`}
                        className="text-xs font-medium text-[#223454] hover:text-[#223454]/70 px-3 py-1.5 rounded-[8px] border border-black/[0.06] transition-colors"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#223454]">Recent Transactions</h3>
          <Link href="/transactions" className="text-xs font-medium text-[#223454]/60 hover:text-[#223454] transition-colors">
            View All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions === null ? (
                Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[#223454]/40">
                    No transactions yet
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors">
                    <td className="py-3 px-4"><StatusBadge status={tx.type} /></td>
                    <td className="py-3 px-4 font-medium text-[#223454]">
                      {tx.user || (tx.userAddress ? truncateAddress(tx.userAddress) : '—')}
                    </td>
                    <td className="py-3 px-4 text-gray-600 truncate max-w-[180px]">{tx.asset || tx.assetName || '—'}</td>
                    <td className="py-3 px-4 font-medium text-[#223454]">{formatCurrency(tx.amount)}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs">
                      {timeAgo(tx.date || tx.createdAt || '')}
                    </td>
                    <td className="py-3 px-4"><StatusBadge status={tx.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Assets Performance */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#223454]">Active Assets</h3>
          <Link href="/assets" className="text-xs font-medium text-[#223454]/60 hover:text-[#223454] transition-colors">
            View All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Total Value</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Share Price</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {assets === null ? (
                Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
              ) : activeAssetsList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#223454]/40">
                    No active assets
                  </td>
                </tr>
              ) : (
                activeAssetsList.map((asset) => (
                  <Link key={asset.id} href={`/assets/${asset.id}`} className="contents">
                    <tr className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors cursor-pointer">
                      <td className="py-3 px-4 font-medium text-[#223454]">{asset.name}</td>
                      <td className="py-3 px-4"><StatusBadge status={asset.type || 'Asset'} /></td>
                      <td className="py-3 px-4 font-medium text-[#223454]">{formatCurrency(asset.totalValue)}</td>
                      <td className="py-3 px-4 text-gray-600">{formatCurrency(asset.sharePrice)}</td>
                      <td className="py-3 px-4"><StatusBadge status={asset.status} /></td>
                    </tr>
                  </Link>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Users */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#223454]">Recent Users</h3>
          <Link href="/users" className="text-xs font-medium text-[#223454]/60 hover:text-[#223454] transition-colors">
            View All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06]">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Wallet</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">KYC Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users === null ? (
                Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={4} />)
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-sm text-[#223454]/40">
                    No users yet
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#223454]">
                      {user.displayName || user.email || '—'}
                    </td>
                    <td className="py-3 px-4 text-gray-600 font-mono text-xs">
                      {user.walletAddress ? truncateAddress(user.walletAddress) : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={user.kycStatus || 'Not Started'} />
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-xs">
                      {timeAgo(user.createdAt)}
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
