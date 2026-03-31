interface OrderEntry {
  price: number;
  quantity: number;
  total: number;
}

interface OrderBookProps {
  bids: OrderEntry[];
  asks: OrderEntry[];
}

export default function OrderBook({ bids, asks }: OrderBookProps) {
  const maxBidTotal = bids.length > 0 ? Math.max(...bids.map(b => b.total)) : 1;
  const maxAskTotal = asks.length > 0 ? Math.max(...asks.map(a => a.total)) : 1;

  const bestBid = bids.length > 0 ? bids[0].price : 0;
  const bestAsk = asks.length > 0 ? asks[0].price : 0;
  const spread = bestAsk - bestBid;
  const spreadPercent = bestAsk > 0 ? ((spread / bestAsk) * 100).toFixed(2) : '0.00';

  return (
    <div className="font-[family-name:var(--font-google-sans)] bg-white rounded-[20px] border border-black/10 p-4">
      <h3 className="text-sm font-semibold text-black font-[family-name:var(--font-bricolage)] mb-3">Order Book</h3>

      {/* Header */}
      <div className="grid grid-cols-2 gap-4 mb-2">
        <div className="grid grid-cols-3 text-[10px] text-black/40 font-medium uppercase">
          <span>Price</span>
          <span className="text-center">Qty</span>
          <span className="text-right">Total</span>
        </div>
        <div className="grid grid-cols-3 text-[10px] text-black/40 font-medium uppercase">
          <span>Price</span>
          <span className="text-center">Qty</span>
          <span className="text-right">Total</span>
        </div>
      </div>

      {/* Bids and Asks side by side */}
      <div className="grid grid-cols-2 gap-4">
        {/* Bids (green) */}
        <div className="space-y-[2px]">
          {bids.map((bid, i) => (
            <div key={i} className="relative grid grid-cols-3 text-xs py-[3px] px-1 rounded">
              <div
                className="absolute inset-0 rounded bg-green-500/10"
                style={{ width: `${(bid.total / maxBidTotal) * 100}%` }}
              />
              <span className="relative text-green-600 font-medium">${bid.price.toFixed(2)}</span>
              <span className="relative text-center text-gray-600">{bid.quantity}</span>
              <span className="relative text-right text-gray-600">{bid.total.toLocaleString()}</span>
            </div>
          ))}
        </div>

        {/* Asks (red) */}
        <div className="space-y-[2px]">
          {asks.map((ask, i) => (
            <div key={i} className="relative grid grid-cols-3 text-xs py-[3px] px-1 rounded">
              <div
                className="absolute inset-0 rounded bg-red-500/10 right-0 left-auto"
                style={{ width: `${(ask.total / maxAskTotal) * 100}%`, marginLeft: 'auto' }}
              />
              <span className="relative text-red-500 font-medium">${ask.price.toFixed(2)}</span>
              <span className="relative text-center text-gray-600">{ask.quantity}</span>
              <span className="relative text-right text-gray-600">{ask.total.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Spread */}
      <div className="mt-3 pt-3 border-t border-black/10 flex items-center justify-center gap-2 text-xs text-black/40">
        <span>Spread:</span>
        <span className="font-medium text-black">${spread.toFixed(2)}</span>
        <span>({spreadPercent}%)</span>
      </div>
    </div>
  );
}
