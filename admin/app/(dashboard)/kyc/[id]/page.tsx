'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';
import { getExtendedKYCDetail } from '@/lib/adminMockData';

function AiCheckBadge({ status }: { status: 'Pass' | 'Fail' | 'Warning' }) {
  const colors = {
    Pass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Fail: 'bg-red-50 text-red-700 border-red-200',
    Warning: 'bg-amber-50 text-amber-700 border-amber-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colors[status]}`}>
      {status}
    </span>
  );
}

function DocumentPreviewModal({ docType, userName, onClose }: { docType: string; userName: string; onClose: () => void }) {
  const isPassport = docType.toLowerCase().includes('passport') || docType.toLowerCase().includes('national id') || docType.toLowerCase().includes('drivers license');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-[20px] border border-black/5 p-6 max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#223454]">Document Preview — {docType}</h3>
          <button onClick={onClose} className="text-[#223454]/40 hover:text-[#223454] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        {isPassport ? (
          <div className="bg-gradient-to-br from-[#1a2a44] to-[#2a3a54] rounded-[16px] p-6 text-white">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[10px] uppercase tracking-[3px] text-white/50">Republic of {userName.includes('Okafor') || userName.includes('Eze') || userName.includes('Obi') || userName.includes('Nwosu') ? 'Nigeria' : 'Kenya'}</p>
                <p className="text-lg font-semibold mt-1">{docType.toUpperCase()}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                <svg className="w-6 h-6 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" /></svg>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-24 h-28 rounded-[8px] bg-white/10 flex items-center justify-center">
                <svg className="w-10 h-10 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
              </div>
              <div className="flex-1 space-y-2">
                <div>
                  <p className="text-[9px] uppercase tracking-wider text-white/40">Full Name</p>
                  <p className="text-sm font-medium">{userName}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-white/40">Date of Birth</p>
                    <p className="text-xs">15 Jun 1992</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-white/40">Gender</p>
                    <p className="text-xs">M / F</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-white/40">Issue Date</p>
                    <p className="text-xs">01 Mar 2024</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-white/40">Expiry Date</p>
                    <p className="text-xs">01 Mar 2029</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-white/10">
              <p className="text-[9px] uppercase tracking-wider text-white/40">Document Number</p>
              <p className="text-xs font-mono">A12345678</p>
            </div>
            <div className="mt-2">
              <p className="text-[8px] font-mono text-white/20 tracking-wider">P&lt;NGA{userName.toUpperCase().replace(/\s/g, '&lt;')}{'<'.repeat(20)}</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-[16px] border-2 border-dashed border-black/10 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-[8px] bg-blue-50 flex items-center justify-center">
                <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
              </div>
              <div>
                <p className="text-sm font-medium text-[#223454]">{docType}</p>
                <p className="text-xs text-[#223454]/40">Uploaded by {userName}</p>
              </div>
            </div>
            <div className="space-y-3 text-sm text-[#223454]/70">
              <div className="flex justify-between py-2 border-b border-black/[0.04]">
                <span>Account Holder</span>
                <span className="font-medium text-[#223454]">{userName}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-black/[0.04]">
                <span>Document Date</span>
                <span className="font-medium text-[#223454]">March 2026</span>
              </div>
              <div className="flex justify-between py-2 border-b border-black/[0.04]">
                <span>Address</span>
                <span className="font-medium text-[#223454]">123 Victoria Island, Lagos</span>
              </div>
              <div className="flex justify-between py-2">
                <span>Issuer</span>
                <span className="font-medium text-[#223454]">{docType.includes('Bank') ? 'First Bank Nigeria' : 'City Utilities Co.'}</span>
              </div>
            </div>
          </div>
        )}
        <div className="mt-4 text-center">
          <p className="text-[10px] text-[#223454]/30 uppercase tracking-wider">Document rendered for preview only — not a legal copy</p>
        </div>
      </div>
    </div>
  );
}

export default function KYCDetailPage() {
  const params = useParams<{ id: string }>();
  const [rejectReason, setRejectReason] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{ type: string; userName: string } | null>(null);
  const [expandedCheck, setExpandedCheck] = useState<string | null>(null);
  const [complianceNote, setComplianceNote] = useState('');
  const kyc = getExtendedKYCDetail(params.id);

  if (!kyc) {
    return (
      <div className="space-y-6 font-['DM_Sans']">
        <Link href="/kyc" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
          Back to KYC
        </Link>
        <div className="bg-white rounded-[20px] border border-black/5 p-6 text-center">
          <p className="text-gray-500">KYC submission not found.</p>
        </div>
      </div>
    );
  }

  const riskColor = kyc.overallAiScore >= 80 ? 'text-emerald-600' : kyc.overallAiScore >= 50 ? 'text-amber-600' : 'text-red-600';
  const riskLabel = kyc.overallAiScore >= 80 ? 'Low Risk' : kyc.overallAiScore >= 50 ? 'Medium Risk' : 'High Risk';
  const riskBarColor = kyc.overallAiScore >= 80 ? 'bg-emerald-500' : kyc.overallAiScore >= 50 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="space-y-6 font-['DM_Sans']">
      {previewDoc && <DocumentPreviewModal docType={previewDoc.type} userName={previewDoc.userName} onClose={() => setPreviewDoc(null)} />}

      {/* Back button */}
      <Link href="/kyc" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        Back to KYC
      </Link>

      {/* User header */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#223454]/10 flex items-center justify-center text-sm font-semibold text-[#223454] shrink-0">
            {kyc.userName.split(' ').map(n => n[0]).join('')}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-medium text-[#223454]">{kyc.userName}</h2>
              <StatusBadge status={kyc.status} />
              <StatusBadge status={kyc.riskScore} />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 mt-1 text-sm text-[#223454]/50">
              <span>{kyc.email}</span>
              <span className="font-mono text-xs">{kyc.wallet}</span>
              <span>{kyc.country}</span>
              <span>Submitted {new Date(kyc.submissionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Two column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT column */}
        <div className="space-y-6">
          {/* Document Preview Section */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Document Verification</h3>
            <div className="space-y-3">
              {kyc.documentsExtended.map((doc, i) => (
                <div key={i} className="p-4 bg-[#F8F9FA] rounded-[16px] border border-black/[0.04]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-[8px] bg-[#223454]/5 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5 text-[#223454]/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#223454]">{doc.type}</p>
                        <p className="text-xs text-[#223454]/40">{doc.fileName} &middot; {doc.fileSize} &middot; {new Date(doc.uploadDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                      </div>
                    </div>
                    <StatusBadge status={doc.verificationStatus === 'Verified' ? 'Approved' : doc.verificationStatus} />
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-black/[0.04]">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#223454]/40">AI Confidence:</span>
                      <span className={`text-xs font-semibold ${doc.aiConfidence >= 90 ? 'text-emerald-600' : doc.aiConfidence >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                        {doc.aiConfidence.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPreviewDoc({ type: doc.type, userName: kyc.userName })}
                        className="text-xs font-medium text-[#223454] hover:text-[#223454]/70 px-3 py-1.5 rounded-[8px] border border-black/[0.06] transition-colors"
                      >
                        Preview
                      </button>
                      <button className="text-xs font-medium text-[#223454]/50 hover:text-[#223454]/70 px-3 py-1.5 rounded-[8px] border border-black/[0.06] transition-colors">
                        Download
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Previous Submissions */}
          {kyc.previousSubmissions.length > 0 && (
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Previous Submissions</h3>
              <div className="space-y-3">
                {kyc.previousSubmissions.map((sub, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                    <div>
                      <p className="text-sm font-medium text-[#223454]">{new Date(sub.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                      {sub.reason && <p className="text-xs text-[#223454]/40">{sub.reason}</p>}
                    </div>
                    <StatusBadge status={sub.status} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Communication Log */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Communication Log</h3>
            <div className="space-y-2">
              {kyc.communicationLog.map((log, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                  <div className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center ${log.type === 'Email' ? 'bg-blue-50' : log.type === 'SMS' ? 'bg-purple-50' : 'bg-amber-50'}`}>
                      {log.type === 'Email' ? (
                        <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>
                      ) : (
                        <svg className="w-3.5 h-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-[#223454]">{log.subject}</p>
                      <p className="text-xs text-[#223454]/40">{log.type} &middot; {new Date(log.date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">{log.status}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Compliance Officer Notes */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Compliance Officer Notes</h3>
            {kyc.complianceNotes.length > 0 && (
              <div className="space-y-3 mb-4">
                {kyc.complianceNotes.map((note, i) => (
                  <div key={i} className="p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                    <p className="text-sm text-[#223454]">{note.note}</p>
                    <p className="text-xs text-[#223454]/40 mt-1">{note.author} &middot; {new Date(note.date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
                  </div>
                ))}
              </div>
            )}
            <textarea
              value={complianceNote}
              onChange={(e) => setComplianceNote(e.target.value)}
              placeholder="Add a compliance note..."
              rows={3}
              className="w-full px-4 py-3 bg-[#F8F9FA] border border-black/[0.06] rounded-[14px] text-sm text-[#223454] placeholder:text-gray-400 focus:outline-none focus:border-[#223454]/20 transition-colors resize-none"
            />
            <button className="mt-2 px-4 py-2 bg-[#223454] text-white rounded-[10px] text-sm font-semibold hover:bg-[#1a2840] transition-colors">
              Add Note
            </button>
          </div>
        </div>

        {/* RIGHT column */}
        <div className="space-y-6">
          {/* AI Risk Assessment (Extended) */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[#223454]">AI Risk Assessment</h3>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${riskColor}`}>{riskLabel}</span>
                <span className={`text-lg font-bold ${riskColor}`}>{kyc.overallAiScore}/100</span>
              </div>
            </div>

            <div className="w-full h-2 bg-gray-200 rounded-full mb-5">
              <div className={`h-2 rounded-full transition-all ${riskBarColor}`} style={{ width: `${kyc.overallAiScore}%` }} />
            </div>

            {/* Detailed AI Checks */}
            <div className="space-y-2">
              {kyc.aiCheckDetails.map((check) => (
                <div key={check.label} className="rounded-[12px] border border-black/[0.04] overflow-hidden">
                  <button
                    onClick={() => setExpandedCheck(expandedCheck === check.label ? null : check.label)}
                    className="w-full flex items-center justify-between p-3 hover:bg-[#F8F9FA] transition-colors"
                  >
                    <span className="text-sm text-[#223454]">{check.label}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold ${check.score >= 90 ? 'text-emerald-600' : check.score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{check.score}%</span>
                      <AiCheckBadge status={check.status} />
                      <svg className={`w-4 h-4 text-[#223454]/30 transition-transform ${expandedCheck === check.label ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                    </div>
                  </button>
                  {expandedCheck === check.label && (
                    <div className="px-3 pb-3">
                      <p className="text-xs text-[#223454]/60 bg-[#F8F9FA] rounded-[8px] p-2.5 leading-relaxed">{check.detail}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Additional AI Details */}
            <div className="mt-4 pt-4 border-t border-black/[0.04] space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Face Match Score</span>
                <span className={`font-semibold ${kyc.faceMatchScore >= 90 ? 'text-emerald-600' : 'text-red-600'}`}>{kyc.faceMatchScore}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Document Expiry</span>
                <span className="text-[#223454]">Valid until {new Date(kyc.documentExpiry).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Address Match</span>
                <span className="text-[#223454]">{kyc.addressMatch}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Watchlist Hits</span>
                <span className={`font-semibold ${kyc.watchlistHits === 0 ? 'text-emerald-600' : 'text-red-600'}`}>{kyc.watchlistHits} matches</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Transaction Patterns</span>
                <span className={`font-medium ${kyc.transactionPatternAnalysis === 'Normal' ? 'text-emerald-600' : 'text-red-600'}`}>{kyc.transactionPatternAnalysis}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-black/[0.04]">
              <p className="text-[10px] text-gray-400 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                </svg>
                Powered by 0G Sealed Inference
              </p>
            </div>
          </div>

          {/* Admin Actions */}
          {(kyc.status === 'Pending' || kyc.status === 'Under Review') && (
            <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
              <h3 className="text-sm font-semibold text-[#223454] mb-4">Admin Actions</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-[#223454]/70 mb-1.5">Rejection Reason</label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Provide a reason for rejection..."
                    rows={3}
                    className="w-full px-4 py-3 bg-[#F8F9FA] border border-black/[0.06] rounded-[14px] text-sm text-[#223454] placeholder:text-gray-400 focus:outline-none focus:border-[#223454]/20 transition-colors resize-none"
                  />
                </div>
                <div className="flex gap-3">
                  <button className="px-6 py-2.5 bg-emerald-600 text-white rounded-[12px] text-sm font-semibold hover:bg-emerald-700 transition-colors">
                    Approve
                  </button>
                  <button className="px-6 py-2.5 bg-red-500 text-white rounded-[12px] text-sm font-semibold hover:bg-red-600 transition-colors">
                    Reject
                  </button>
                </div>
                <button className="w-full px-5 py-2.5 bg-white border border-black/[0.06] text-[#223454] rounded-[12px] text-sm font-semibold hover:border-[#223454]/20 transition-colors">
                  Request Additional Documents
                </button>
              </div>
            </div>
          )}

          {/* Audit Trail */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Audit Trail</h3>
            <div className="space-y-0">
              {kyc.auditTrail.map((entry, i) => (
                <div key={i} className="flex gap-3 relative">
                  {i < kyc.auditTrail.length - 1 && (
                    <div className="absolute left-[5px] top-4 w-0.5 h-full bg-black/[0.06]" />
                  )}
                  <div className={`w-[11px] h-[11px] rounded-full shrink-0 mt-1 ${
                    entry.action.includes('Approved') ? 'bg-emerald-500' :
                    entry.action.includes('Rejected') ? 'bg-red-500' :
                    entry.action.includes('Assigned') ? 'bg-blue-500' :
                    'bg-[#223454]/30'
                  }`} />
                  <div className="pb-4">
                    <p className="text-sm text-gray-600">{entry.action}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(entry.date).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })} &middot; {entry.by}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
