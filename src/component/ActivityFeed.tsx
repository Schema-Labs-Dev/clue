'use client';

import { useState, useEffect, useRef } from 'react';

type ActivityType = 'buy' | 'sell' | 'payout';

interface Activity {
  id: string;
  type: ActivityType;
  user: string;
  action: string;
  amount: string;
  time: string;
}

interface ActivityFeedProps {
  activities: Activity[];
  limit?: number;
}

const dotColors: Record<ActivityType, string> = {
  buy: 'bg-green-500',
  sell: 'bg-red-500',
  payout: 'bg-blue-500',
};

const fakeNames = ['0x3f8a...d12c', '0x91bb...7e4a', '0xc5d2...0f88', '0x7a1e...b93d', '0x0e6f...5c72'];
const fakeActions: { type: ActivityType; action: string; amount: () => string }[] = [
  { type: 'buy', action: 'bought 5 shares of Lagos Studio', amount: () => `$${(Math.random() * 500 + 50).toFixed(2)}` },
  { type: 'sell', action: 'sold 3 shares of Abuja Complex', amount: () => `$${(Math.random() * 300 + 30).toFixed(2)}` },
  { type: 'payout', action: 'received yield payout', amount: () => `$${(Math.random() * 100 + 10).toFixed(2)}` },
  { type: 'buy', action: 'bought 10 shares of BNB Farm', amount: () => `$${(Math.random() * 1000 + 100).toFixed(2)}` },
  { type: 'sell', action: 'sold 1 share of Accra Warehouse', amount: () => `$${(Math.random() * 200 + 20).toFixed(2)}` },
];

export default function ActivityFeed({ activities: initial, limit = 20 }: ActivityFeedProps) {
  const [activities, setActivities] = useState<Activity[]>(initial.slice(0, limit));
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const fake = fakeActions[Math.floor(Math.random() * fakeActions.length)];
      const entry: Activity = {
        id: `fake-${Date.now()}`,
        type: fake.type,
        user: fakeNames[Math.floor(Math.random() * fakeNames.length)],
        action: fake.action,
        amount: fake.amount(),
        time: 'just now',
      };
      setNewIds(prev => new Set(prev).add(entry.id));
      setActivities(prev => [entry, ...prev].slice(0, limit));
      setTimeout(() => {
        setNewIds(prev => {
          const next = new Set(prev);
          next.delete(entry.id);
          return next;
        });
      }, 600);
    }, 10000);

    return () => clearInterval(interval);
  }, [limit]);

  return (
    <div className="font-[family-name:var(--font-google-sans)] bg-white rounded-[20px] border border-black/10 p-4">
      <h3 className="text-sm font-semibold text-black font-[family-name:var(--font-bricolage)] mb-3">Live Activity</h3>
      <div ref={containerRef} className="max-h-[320px] overflow-y-auto space-y-1 scrollbar-thin">
        {activities.map(a => (
          <div
            key={a.id}
            className={`flex items-center gap-3 px-3 py-2 rounded-[10px] transition-all duration-500 ${
              newIds.has(a.id)
                ? 'animate-slideIn bg-gray-50'
                : 'hover:bg-gray-50'
            }`}
          >
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotColors[a.type]}`} />
            <span className="text-xs font-mono text-black font-medium flex-shrink-0 w-[100px] truncate">
              {a.user}
            </span>
            <span className="text-xs text-gray-500 flex-1 truncate">{a.action}</span>
            <span className="text-xs font-semibold text-black flex-shrink-0">{a.amount}</span>
            <span className="text-[10px] text-gray-300 flex-shrink-0 w-[52px] text-right">{a.time}</span>
          </div>
        ))}
      </div>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideIn {
          animation: slideIn 0.4s ease-out;
        }
      `}</style>
    </div>
  );
}
