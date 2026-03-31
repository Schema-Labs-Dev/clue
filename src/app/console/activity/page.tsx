'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePrivy } from '@privy-io/react-auth';
import { timeAgo } from '@/lib/utils';

const BACKEND = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

type Category = 'trades' | 'payouts' | 'system';
type TabKey = 'all' | Category;

interface Activity {
  id: string;
  category: Category;
  icon: 'buy' | 'sell' | 'payout' | 'system';
  description: string;
  timestamp: string;
  status: 'completed' | 'pending' | 'info';
  txHash: string | null;
}

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'trades', label: 'Trades' },
  { key: 'payouts', label: 'Payouts' },
  { key: 'system', label: 'System' },
];

const iconConfig: Record<string, { bg: string; content: string }> = {
  buy: { bg: 'bg-emerald-100 text-emerald-600', content: '+' },
  sell: { bg: 'bg-red-100 text-red-500', content: '-' },
  payout: { bg: 'bg-blue-100 text-blue-600', content: '$' },
  system: { bg: 'bg-gray-100 text-gray-500', content: 'i' },
};

const statusColors: Record<string, string> = {
  completed: 'bg-emerald-50 text-emerald-600',
  pending: 'bg-amber-50 text-amber-600',
  info: 'bg-blue-50 text-blue-600',
};

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 md:gap-4 py-3.5 border-b border-black/10 animate-pulse">
      <div className="w-9 h-9 rounded-xl bg-black/10 shrink-0" />
      <div className="flex-1 flex flex-col gap-1.5">
        <div className="h-3 w-48 bg-black/10 rounded" />
        <div className="h-2 w-16 bg-black/5 rounded" />
      </div>
      <div className="h-5 w-16 bg-black/10 rounded-full" />
    </div>
  );
}

export default function ActivityPage() {
  const { getAccessToken } = usePrivy();
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        setActivities([]);
        return;
      }
      const res = await fetch(`${BACKEND}/portfolio/activity`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        setActivities(await res.json());
      }
    } catch (err) {
      console.error('Failed to load activity:', err);
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = activeTab === 'all'
    ? activities
    : activities.filter((a) => a.category === activeTab);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-black text-2xl font-bold font-[family-name:var(--font-bricolage)]">Activity</h1>
        <p className="text-black/50 text-sm font-[family-name:var(--font-google-sans)] mt-1">
          Your recent activity and notifications.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium font-[family-name:var(--font-google-sans)] transition-colors ${
              activeTab === tab.key
                ? 'bg-black text-white'
                : 'bg-white border border-black/10 text-black/60 hover:text-black'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Activity list */}
      <div className="bg-white rounded-[20px] md:rounded-[24px] border border-black/10 p-5 md:p-6">
        {loading ? (
          <div className="space-y-0">
            {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-3">
            <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-black/30">
                <path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="10" />
              </svg>
            </div>
            <p className="text-black/40 text-sm font-[family-name:var(--font-google-sans)]">
              {activeTab === 'all' ? 'No activity yet' : `No ${activeTab} activity yet`}
            </p>
            <Link href="/marketplace" className="text-[#6E98FB] font-[family-name:var(--font-google-sans)] text-xs font-medium hover:underline">
              Browse Marketplace →
            </Link>
          </div>
        ) : (
          <div className="space-y-0">
            {filtered.map((activity) => {
              const ic = iconConfig[activity.icon] ?? iconConfig.system;
              return (
                <div
                  key={activity.id}
                  className="flex items-center gap-3 md:gap-4 py-3.5 border-b border-black/10 last:border-0"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${ic.bg}`}>
                    {ic.content}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-black text-sm font-medium font-[family-name:var(--font-google-sans)] truncate">
                      {activity.description}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-black/40 text-xs font-[family-name:var(--font-google-sans)]">
                        {timeAgo(activity.timestamp)}
                      </p>
                      {activity.txHash && (
                        <a
                          href={`https://testnet.bscscan.com/tx/${activity.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#6E98FB] text-[10px] font-[family-name:var(--font-google-sans)] hover:underline"
                        >
                          {activity.txHash.slice(0, 8)}…{activity.txHash.slice(-4)}
                        </a>
                      )}
                    </div>
                  </div>
                  <span className={`text-[10px] font-medium font-[family-name:var(--font-google-sans)] px-2.5 py-1 rounded-full shrink-0 ${statusColors[activity.status]}`}>
                    {activity.status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
