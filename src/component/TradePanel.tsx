'use client';

import { useState } from 'react';

interface TradeAsset {
  name: string;
  sharePrice: number;
  sharesAvailable: number;
  yieldPercent: number;
  id: string;
}

interface TradePanelProps {
  asset: TradeAsset;
  onTrade?: (action: 'buy' | 'sell', quantity: number) => void;
}

type TradeStatus = 'idle' | 'preparing' | 'confirming' | 'success';

export default function TradePanel({ asset, onTrade }: TradePanelProps) {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<TradeStatus>('idle');

  const total = quantity * asset.sharePrice;
  const estimatedYield = total * (asset.yieldPercent / 100);

  const handleTrade = async () => {
    if (status !== 'idle') return;

    setStatus('preparing');
    await new Promise(r => setTimeout(r, 1500));
    setStatus('confirming');
    await new Promise(r => setTimeout(r, 1500));
    setStatus('success');
    onTrade?.(tab, quantity);
    setTimeout(() => {
      setStatus('idle');
      setQuantity(1);
    }, 2000);
  };

  const statusLabel: Record<TradeStatus, string> = {
    idle: tab === 'buy' ? 'Buy Shares' : 'Sell Shares',
    preparing: 'Preparing...',
    confirming: 'Confirming...',
    success: 'Success!',
  };

  const isLoading = status !== 'idle';

  return (
    <div className="font-[family-name:var(--font-google-sans)] bg-white rounded-[20px] border border-black/10 p-5 w-full max-w-sm">
      {/* Tabs */}
      <div className="flex rounded-[10px] bg-black/5 p-1 mb-5">
        <button
          onClick={() => !isLoading && setTab('buy')}
          className={`flex-1 py-2 rounded-[8px] text-sm font-semibold transition-colors duration-200 ${
            tab === 'buy'
              ? 'bg-black text-white'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Buy
        </button>
        <button
          onClick={() => !isLoading && setTab('sell')}
          className={`flex-1 py-2 rounded-[8px] text-sm font-semibold transition-colors duration-200 ${
            tab === 'sell'
              ? 'bg-black text-white'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Sell
        </button>
      </div>

      {/* Asset info */}
      <div className="mb-4">
        <p className="text-xs text-black/40 uppercase tracking-wide mb-1">Asset</p>
        <p className="text-sm font-semibold text-black">{asset.name}</p>
      </div>

      {/* Price */}
      <div className="flex justify-between mb-4">
        <div>
          <p className="text-xs text-black/40">Share Price</p>
          <p className="text-lg font-bold text-black">${asset.sharePrice.toFixed(2)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-black/40">Available</p>
          <p className="text-lg font-bold text-black">{asset.sharesAvailable.toLocaleString()}</p>
        </div>
      </div>

      {/* Quantity input */}
      <div className="mb-4">
        <p className="text-xs text-black/40 mb-2">Shares</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={asset.sharesAvailable}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
            disabled={isLoading}
            className="flex-1 px-3 py-2 rounded-[10px] border border-black/10 text-sm text-black font-medium focus:outline-none focus:border-black transition-colors disabled:opacity-50"
          />
          {[1, 10, 100].map(n => (
            <button
              key={n}
              onClick={() => !isLoading && setQuantity(prev => Math.min(prev + n, asset.sharesAvailable))}
              className="px-2 py-2 rounded-[8px] bg-black/5 text-xs font-medium text-gray-600 hover:bg-black/10 transition-colors disabled:opacity-50"
              disabled={isLoading}
            >
              +{n}
            </button>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="bg-gray-50 rounded-[10px] p-3 mb-5 space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-black/40">Total Cost</span>
          <span className="font-semibold text-black">${total.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-black/40">Est. Annual Yield</span>
          <span className="font-semibold text-[#6E98FB]">${estimatedYield.toFixed(2)} ({asset.yieldPercent}%)</span>
        </div>
      </div>

      {/* Action button */}
      <button
        onClick={handleTrade}
        disabled={isLoading}
        className={`w-full py-3 rounded-[10px] text-sm font-semibold transition-all duration-200 ${
          status === 'success'
            ? 'bg-green-500 text-white'
            : tab === 'buy'
            ? 'bg-black text-white hover:bg-black/90'
            : 'bg-red-500 text-white hover:bg-red-600'
        } ${isLoading && status !== 'success' ? 'opacity-80 cursor-wait' : ''}`}
      >
        {isLoading && status !== 'success' && (
          <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2 align-middle" />
        )}
        {statusLabel[status]}
      </button>
    </div>
  );
}
