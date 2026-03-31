'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';
import StatCard from '@/components/StatCard';
import { getPayoutDetail } from '@/lib/adminMockData';
import { formatCurrency } from '@/lib/utils';

export default function PayoutDetailPage() {
  const params = useParams<{ id: string }>();
  const payout = getPayoutDetail(params.id);

  if (!payout) {
    return (
      <div className="space-y-6 font-['DM_Sans']">
        <Link href="/payouts" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
          Back to Payouts
        </Link>
        <div className="bg-white rounded-[20px] border border-black/5 p-6 text-center">
          <p className="text-gray-500">Payout not found.</p>
        </div>
      </div>
    );
  }

  const hasFailed = payout.recipientBreakdown.some((r) => r.status === 'Failed');
  const failedCount = payout.recipientBreakdown.filter((r) => r.status === 'Failed').length;

  return (
    <div className="space-y-6 font-['DM_Sans']">
      {/* Back button */}
      <Link href="/payouts" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        Back to Payouts
      </Link>

      {/* Payout header */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2 className="text-lg font-medium text-[#223454]">{payout.asset}</h2>
              <StatusBadge status={payout.status} />
            </div>
            <p className="text-sm text-[#223454]/50">{payout.period} Distribution &middot; {payout.id}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-medium text-[#223454]">{formatCurrency(payout.totalAmount)}</p>
            <p className="text-xs text-[#223454]/40">Total Distribution</p>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Amount" value={formatCurrency(payout.totalAmount)} />
        <StatCard label="Recipients" value={String(payout.recipients)} />
        <StatCard label="Distribution Method" value={payout.distributionMethod} />
        <StatCard label="Income Source" value={payout.incomeSource} />
      </div>

      {/* Failed alert */}
      {hasFailed && (
        <div className="bg-red-50 rounded-[20px] border border-red-200 p-5 md:p-6">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">{failedCount} Failed Distribution{failedCount > 1 ? 's' : ''}</p>
              <p className="text-sm text-red-700 mt-1">Some distributions failed during processing. Review the details below and retry.</p>
              <button className="mt-3 px-4 py-2 bg-red-600 text-white rounded-[10px] text-sm font-semibold hover:bg-red-700 transition-colors">
                Retry Failed Distributions
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT — Distribution Table (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Distribution Breakdown */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Distribution Breakdown</h3>
            {payout.recipientBreakdown.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/[0.06]">
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Recipient</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Wallet</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Shares</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Ownership</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Tx Hash</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payout.recipientBreakdown.map((r, i) => (
                      <tr key={i} className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors">
                        <td className="py-3 px-4">
                          <Link href={`/users/${r.userId}`} className="font-medium text-[#223454] hover:text-[#223454]/70 transition-colors">{r.userName}</Link>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-gray-500">{r.wallet}</td>
                        <td className="py-3 px-4 text-gray-600">{r.sharesHeld}</td>
                        <td className="py-3 px-4 text-gray-600">{r.ownershipPercent}%</td>
                        <td className="py-3 px-4 font-medium text-[#223454]">{formatCurrency(r.amountReceived)}</td>
                        <td className="py-3 px-4 font-mono text-xs text-gray-400">{r.txHash || '--'}</td>
                        <td className="py-3 px-4"><StatusBadge status={r.status === 'Sent' ? 'Completed' : r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-gray-400">Distribution details will appear once processing begins.</p>
            )}
          </div>

          {/* Source Verification */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Source Verification</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Income Source</span>
                <span className="text-[#223454]">{payout.sourceVerification.source}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Amount</span>
                <span className="font-medium text-[#223454]">{formatCurrency(payout.sourceVerification.amount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Verification Status</span>
                <StatusBadge status={payout.sourceVerification.verified ? 'Verified' : 'Pending'} />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Verified Date</span>
                <span className="text-gray-600">{new Date(payout.sourceVerification.verifiedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT column */}
        <div className="space-y-6">
          {/* Timeline */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Timeline</h3>
            <div className="space-y-0">
              {payout.timeline.map((step, i) => (
                <div key={i} className="flex gap-3 relative">
                  {/* Vertical line */}
                  {i < payout.timeline.length - 1 && (
                    <div className="absolute left-[9px] top-5 w-0.5 h-full bg-black/[0.06]" />
                  )}
                  <div className={`w-[19px] h-[19px] rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center ${
                    step.status === 'completed' ? 'border-emerald-500 bg-emerald-500' :
                    step.status === 'active' ? 'border-blue-500 bg-blue-50' :
                    'border-gray-300 bg-white'
                  }`}>
                    {step.status === 'completed' && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                    )}
                    {step.status === 'active' && (
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                    )}
                  </div>
                  <div className="pb-6">
                    <p className="text-sm font-medium text-[#223454]">{step.label}</p>
                    {step.date && (
                      <p className="text-xs text-[#223454]/40 mt-0.5">
                        {new Date(step.date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Admin Actions */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Admin Actions</h3>
            <div className="space-y-3">
              {payout.status === 'Pending' && (
                <button className="w-full px-5 py-2.5 bg-amber-500 text-white rounded-[12px] text-sm font-semibold hover:bg-amber-600 transition-colors">
                  Pause Distribution
                </button>
              )}
              {hasFailed && (
                <button className="w-full px-5 py-2.5 bg-red-500 text-white rounded-[12px] text-sm font-semibold hover:bg-red-600 transition-colors">
                  Retry Failed
                </button>
              )}
              <button className="w-full px-5 py-2.5 bg-white border border-black/[0.06] text-[#223454] rounded-[12px] text-sm font-semibold hover:border-[#223454]/20 transition-colors flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
