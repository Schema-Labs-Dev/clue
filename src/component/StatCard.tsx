interface StatCardProps {
  label: string;
  value: string;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
}

export default function StatCard({ label, value, change, changeType = 'neutral' }: StatCardProps) {
  const changeColor =
    changeType === 'up'
      ? 'text-green-600'
      : changeType === 'down'
      ? 'text-red-500'
      : 'text-gray-400';

  const arrow =
    changeType === 'up'
      ? '\u2191'
      : changeType === 'down'
      ? '\u2193'
      : '';

  return (
    <div className="font-[family-name:var(--font-google-sans)] bg-white rounded-[14px] border border-black/10 p-5 flex flex-col gap-1">
      <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-black leading-tight">{value}</p>
      {change && (
        <p className={`text-xs font-medium ${changeColor}`}>
          {arrow} {change}
        </p>
      )}
    </div>
  );
}
