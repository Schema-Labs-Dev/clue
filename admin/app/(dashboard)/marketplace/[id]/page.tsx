'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import StatusBadge from '@/components/StatusBadge';
import { getListingDetail } from '@/lib/adminMockData';
import { formatCurrency } from '@/lib/utils';

export default function MarketplaceListingDetailPage() {
  const params = useParams<{ id: string }>();
  const listing = getListingDetail(params.id);

  if (!listing) {
    return (
      <div className="space-y-6 font-['DM_Sans']">
        <Link href="/marketplace" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
          Back to Marketplace
        </Link>
        <div className="bg-white rounded-[20px] border border-black/5 p-6 text-center">
          <p className="text-gray-500">Listing not found.</p>
        </div>
      </div>
    );
  }

  const totalValue = listing.shares * listing.pricePerShare;
  const profitPercent = ((listing.pricePerShare - listing.originalPurchasePrice) / listing.originalPurchasePrice * 100).toFixed(1);
  const isProfit = listing.pricePerShare >= listing.originalPurchasePrice;

  return (
    <div className="space-y-6 font-['DM_Sans']">
      {/* Back button */}
      <Link href="/marketplace" className="inline-flex items-center gap-2 text-sm text-[#223454]/60 hover:text-[#223454] transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        Back to Marketplace
      </Link>

      {/* Listing header */}
      <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2 className="text-lg font-medium text-[#223454]">{listing.asset}</h2>
              <StatusBadge status={listing.status} />
            </div>
            <p className="text-sm text-[#223454]/50">Listed by {listing.seller} &middot; {listing.id}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-medium text-[#223454]">{formatCurrency(totalValue)}</p>
            <p className="text-xs text-[#223454]/40">Total Listing Value</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT column (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Listing Details */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Listing Details</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <p className="text-xs text-[#223454]/40 uppercase tracking-wider">Shares for Sale</p>
                <p className="text-lg font-medium text-[#223454] mt-1">{listing.shares}</p>
              </div>
              <div className="p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <p className="text-xs text-[#223454]/40 uppercase tracking-wider">Ask Price / Share</p>
                <p className="text-lg font-medium text-[#223454] mt-1">{formatCurrency(listing.pricePerShare)}</p>
              </div>
              <div className="p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <p className="text-xs text-[#223454]/40 uppercase tracking-wider">Original Purchase</p>
                <p className="text-lg font-medium text-[#223454] mt-1">{formatCurrency(listing.originalPurchasePrice)}</p>
              </div>
              <div className="p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <p className="text-xs text-[#223454]/40 uppercase tracking-wider">Profit / Loss</p>
                <p className={`text-lg font-medium mt-1 ${isProfit ? 'text-emerald-600' : 'text-red-600'}`}>{isProfit ? '+' : ''}{profitPercent}%</p>
              </div>
              <div className="p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <p className="text-xs text-[#223454]/40 uppercase tracking-wider">Listed Date</p>
                <p className="text-sm font-medium text-[#223454] mt-1">{new Date(listing.listedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
              </div>
              <div className="p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <p className="text-xs text-[#223454]/40 uppercase tracking-wider">Expires</p>
                <p className="text-sm font-medium text-[#223454] mt-1">{new Date(listing.expiresDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
              </div>
            </div>
          </div>

          {/* Price Analysis */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Price Analysis</h3>
            <div className="p-4 bg-[#F8F9FA] rounded-[14px] border border-black/[0.04]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                  <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg>
                </div>
                <p className="text-sm font-medium text-[#223454]">Market Price Comparison</p>
              </div>
              <p className="text-sm text-[#223454]/70 leading-relaxed">
                The ask price of {formatCurrency(listing.pricePerShare)} per share is{' '}
                {isProfit
                  ? <span className="text-emerald-600 font-medium">{profitPercent}% above</span>
                  : <span className="text-red-600 font-medium">{Math.abs(parseFloat(profitPercent))}% below</span>
                }{' '}
                the original purchase price. Based on recent marketplace activity for {listing.asset}, this listing is{' '}
                {parseFloat(profitPercent) <= 5 ? 'priced within the typical market range' : parseFloat(profitPercent) <= 10 ? 'slightly above market average' : 'priced at a premium above recent comparable trades'}.
                The asset has shown consistent yield performance which supports the current valuation.
              </p>
            </div>
          </div>

          {/* Buyer Interest */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Buyer Interest ({listing.offers.length} Offers)</h3>
            {listing.offers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/[0.06]">
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Buyer</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Wallet</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Offer Price</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Shares</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listing.offers.map((offer, i) => (
                      <tr key={i} className="border-b border-black/5 hover:bg-[#F8F9FA] transition-colors">
                        <td className="py-3 px-4 font-medium text-[#223454]">{offer.buyerName}</td>
                        <td className="py-3 px-4 font-mono text-xs text-gray-500">{offer.buyerWallet}</td>
                        <td className="py-3 px-4 font-medium text-[#223454]">{formatCurrency(offer.offerPrice)}</td>
                        <td className="py-3 px-4 text-gray-600">{offer.shares}</td>
                        <td className="py-3 px-4 text-gray-500 text-xs">{new Date(offer.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</td>
                        <td className="py-3 px-4"><StatusBadge status={offer.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-gray-400">No offers received yet.</p>
            )}
          </div>
        </div>

        {/* RIGHT column */}
        <div className="space-y-6">
          {/* Seller Profile */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Seller Profile</h3>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#223454]/10 flex items-center justify-center text-sm font-semibold text-[#223454]">
                {listing.seller.split(' ').map(n => n[0]).join('')}
              </div>
              <div>
                <Link href={`/users/${listing.sellerUserId}`} className="text-sm font-medium text-[#223454] hover:text-[#223454]/70 transition-colors">{listing.seller}</Link>
                <p className="text-xs text-[#223454]/40">Member for {listing.sellerAccountAge}</p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">KYC Status</span>
                <StatusBadge status={listing.sellerKycStatus} />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Account Age</span>
                <span className="text-[#223454]">{listing.sellerAccountAge}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#223454]/50">Previous Trades</span>
                <span className="text-[#223454]">{listing.sellerPreviousTrades}</span>
              </div>
            </div>
          </div>

          {/* Compliance */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Compliance Status</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <span className="text-sm text-[#223454]">Seller KYC</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">Verified</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <span className="text-sm text-[#223454]">Asset Status</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">Not Flagged</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-[12px] border border-black/[0.04]">
                <span className="text-sm text-[#223454]">Suspicious Activity</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">None</span>
              </div>
            </div>
          </div>

          {/* Admin Actions */}
          <div className="bg-white rounded-[20px] border border-black/5 p-5 md:p-6">
            <h3 className="text-sm font-semibold text-[#223454] mb-4">Admin Actions</h3>
            <div className="space-y-3">
              {listing.status === 'Pending Approval' && (
                <button className="w-full px-5 py-2.5 bg-emerald-600 text-white rounded-[12px] text-sm font-semibold hover:bg-emerald-700 transition-colors">
                  Approve Listing
                </button>
              )}
              {(listing.status === 'Active' || listing.status === 'Pending Approval') && (
                <button className="w-full px-5 py-2.5 bg-red-500 text-white rounded-[12px] text-sm font-semibold hover:bg-red-600 transition-colors">
                  Remove Listing
                </button>
              )}
              <button className="w-full px-5 py-2.5 bg-white border border-black/[0.06] text-[#223454] rounded-[12px] text-sm font-semibold hover:border-[#223454]/20 transition-colors">
                Contact Seller
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
