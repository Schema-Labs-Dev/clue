'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';
import { getTransactionDetail, mockTransactions } from '@/lib/adminMockData';
import { formatCurrency } from '@/lib/utils';

export default function TransactionDetailPage() {
  const params = useParams<{ id: string }>();
  const tx = getTransactionDetail(params.id);
  const [copied, setCopied] = useState(false);
  const [adminNotes, setAdminNotes] = useState(tx?.adminNotes || '');

  if (!tx) {
    return (
      <div className="space-y-6 font-['DM_Sans']">
        <Link href="/transactions" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
          Back to Transactions
        </Link>
        <div className="bg-white rounded-[20px] border border-black/5 p-6 text-center">
          <p className="text-gray-500">Transaction not found.</p>
        </div>
      </div>
    );
  }

  const copyHash = () => {
    navigator.clipboard.writeText(tx.fullTxHash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const relatedTransactions = mockTransactions
    .filter((t) => t.id !== tx.id && (t.user === tx.user || t.asset === tx.asset))
    .slice(0, 4);

  return (
    <div className="space-y-6 font-['DM_Sans']">
      {/* Back button */}
      <Link href="/transactions" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        Back to Transactions
      </Link>

      {/* Transaction header */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2 className="text-lg font-medium text-[#223454]">{tx.id}</h2>
              <StatusBadge status={tx.type} />
              <StatusBadge status={tx.status} />
            </div>
            <p className="text-sm text-[#223454]/50">
              {new Date(tx.date).toLocaleString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-medium text-[#223454]">{formatCurrency(tx.amount)}</p>
            <p className="text-xs text-[#223454]/40">Transaction Value</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT column */}
        <div className="space-y-6">
          {/* Transaction Details */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Transaction Details</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">From</span>
                <span className="font-mono text-xs text-[#223454] truncate ml-4 max-w-[260px]">{tx.fromAddress}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">To</span>
                <span className="font-mono text-xs text-[#223454] truncate ml-4 max-w-[260px]">{tx.toAddress}</span>
              </div>
              <div className="border-t border-black/[0.04] my-2" />
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Asset</span>
                <Link href={`/assets/${tx.assetId}`} className="text-[#223454] font-medium hover:text-[#223454]/70 transition-colors">{tx.asset}</Link>
              </div>
              {tx.shares > 0 && (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#223454]/50">Shares</span>
                    <span className="text-[#223454]">{tx.shares}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#223454]/50">Price per Share</span>
                    <span className="text-[#223454]">{formatCurrency(tx.pricePerShare)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Total Amount</span>
                <span className="font-medium text-[#223454]">{formatCurrency(tx.amount)}</span>
              </div>
              <div className="border-t border-black/[0.04] my-2" />
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Gas Fee</span>
                <span className="text-[#223454]">{tx.gasFee} BNB</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Network</span>
                <span className="text-[#223454]">{tx.network}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Block Number</span>
                <span className="font-mono text-xs text-[#223454]">{tx.blockNumber.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-[#223454]/50">Transaction Hash</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#223454]">{tx.fullTxHash.slice(0, 10)}...{tx.fullTxHash.slice(-8)}</span>
                  <button onClick={copyHash} className="text-xs text-[#223454]/50 hover:text-[#223454] transition-colors px-2 py-1 rounded-[6px] border border-black/[0.06]">
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* On-chain Verification */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">On-chain Verification</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Block Confirmation</span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">Confirmed</span>
                  <span className="text-xs text-[#223454]/50">{tx.confirmations.toLocaleString()} confirmations</span>
                </div>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Contract Address</span>
                <span className="font-mono text-xs text-[#223454]">{tx.contractAddress.slice(0, 12)}...{tx.contractAddress.slice(-6)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Token Standard</span>
                <span className="text-[#223454]">{tx.tokenId}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Explorer</span>
                <span className="text-[#223454] font-medium cursor-pointer hover:text-[#223454]/70 transition-colors">View on BscScan</span>
              </div>
            </div>
          </div>

          {/* Admin Notes */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Admin Notes</h3>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Add notes about this transaction..."
              rows={4}
              className="w-full px-4 py-3 bg-[#F8F9FA] border border-black/[0.06] rounded-[14px] text-sm text-[#223454] placeholder:text-gray-400 focus:outline-none focus:border-[#223454]/20 transition-colors resize-none"
            />
            <div className="flex gap-3 mt-4">
              <button className="px-5 py-2.5 bg-amber-500 text-white rounded-[12px] text-sm font-semibold hover:bg-amber-600 transition-colors">
                Flag Transaction
              </button>
              <button className="px-5 py-2.5 bg-red-500 text-white rounded-[12px] text-sm font-semibold hover:bg-red-600 transition-colors">
                Block Wallet
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT column */}
        <div className="space-y-6">
          {/* Compliance Checks */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Compliance Checks</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                    <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#223454]">AML Check</p>
                    <p className="text-xs text-[#223454]/40">Anti-Money Laundering screening</p>
                  </div>
                </div>
                <StatusBadge status={tx.complianceChecks.amlCheck === 'Passed' ? 'Approved' : 'Failed'} />
              </div>
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                    <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#223454]">Sanctions Check</p>
                    <p className="text-xs text-[#223454]/40">OFAC, UN, EU sanctions lists</p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">{tx.complianceChecks.sanctionsCheck}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                    <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75z" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#223454]">Transaction Limit</p>
                    <p className="text-xs text-[#223454]/40">24h and monthly limit check</p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">{tx.complianceChecks.transactionLimitCheck}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.complianceChecks.walletRiskScore === 'Low' ? 'bg-emerald-50' : tx.complianceChecks.walletRiskScore === 'Medium' ? 'bg-amber-50' : 'bg-red-50'}`}>
                    <svg className={`w-4 h-4 ${tx.complianceChecks.walletRiskScore === 'Low' ? 'text-emerald-600' : tx.complianceChecks.walletRiskScore === 'Medium' ? 'text-amber-600' : 'text-red-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#223454]">Wallet Risk Score</p>
                    <p className="text-xs text-[#223454]/40">Chainalysis wallet assessment</p>
                  </div>
                </div>
                <StatusBadge status={tx.complianceChecks.walletRiskScore} />
              </div>
            </div>
          </div>

          {/* Related Transactions */}
          {relatedTransactions.length > 0 && (
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Related Transactions</h3>
              <div className="space-y-2">
                {relatedTransactions.map((rt) => (
                  <Link key={rt.id} href={`/transactions/${rt.id}`} className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04] hover:border-[#223454]/10 transition-colors">
                    <div className="flex items-center gap-3">
                      <StatusBadge status={rt.type} />
                      <div>
                        <p className="text-sm font-medium text-[#223454]">{rt.user}</p>
                        <p className="text-xs text-[#223454]/40">{rt.asset}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-[#223454]">{formatCurrency(rt.amount)}</p>
                      <p className="text-xs text-[#223454]/40">{new Date(rt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
