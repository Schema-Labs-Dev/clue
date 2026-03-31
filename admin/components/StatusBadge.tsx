const colorMap: Record<string, string> = {
  // KYC / General status
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Distributed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Sold: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pass: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'Pending Review': 'bg-amber-50 text-amber-700 border-amber-200',
  'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
  'Under Review': 'bg-blue-50 text-blue-700 border-blue-200',
  'Not Started': 'bg-gray-50 text-gray-500 border-gray-200',
  Warning: 'bg-amber-50 text-amber-700 border-amber-200',

  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Suspended: 'bg-red-50 text-red-700 border-red-200',
  Failed: 'bg-red-50 text-red-700 border-red-200',
  Removed: 'bg-red-50 text-red-700 border-red-200',
  Fail: 'bg-red-50 text-red-700 border-red-200',

  // Transaction types
  Buy: 'bg-blue-50 text-blue-700 border-blue-200',
  Sell: 'bg-purple-50 text-purple-700 border-purple-200',
  Payout: 'bg-teal-50 text-teal-700 border-teal-200',

  // Asset types
  Property: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Business: 'bg-violet-50 text-violet-700 border-violet-200',
  Investment: 'bg-cyan-50 text-cyan-700 border-cyan-200',

  // Risk
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  High: 'bg-red-50 text-red-700 border-red-200',
};

export default function StatusBadge({ status }: { status: string }) {
  const colors = colorMap[status] || 'bg-gray-50 text-gray-600 border-gray-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors}`}>
      {status}
    </span>
  );
}
