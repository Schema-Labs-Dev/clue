'use client';

import Link from 'next/link';

export default function StatCard({
  label,
  value,
  trend,
  href,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  trend?: string;
  href?: string;
}) {
  const inner = (
    <>
      <p className="text-xs uppercase tracking-wider text-[#223454]/50">{label}</p>
      <p className="text-2xl md:text-3xl font-medium text-[#223454] mt-2">{value}</p>
      {trend && <p className="text-xs text-[#223454]/40 mt-1">{trend}</p>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="bg-white rounded-[20px] border border-black/5 p-6 block hover:border-[#223454]/15 transition-colors"
      >
        {inner}
      </Link>
    );
  }

  return (
    <div className="bg-white rounded-[20px] border border-black/5 p-6">
      {inner}
    </div>
  );
}
