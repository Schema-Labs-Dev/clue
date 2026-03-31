// ============================================================
// Clue RWA Platform - Central Mock Data Layer
// ============================================================

// ------------------------------------------------------------
// Types & Interfaces
// ------------------------------------------------------------

export type AssetType = 'property' | 'business' | 'investment';
export type TransactionType = 'buy' | 'sell' | 'payout';
export type TransactionStatus = 'completed' | 'pending';
export type ActivityType = 'buy' | 'sell' | 'payout';

export interface PricePoint {
  date: string;
  price: number;
}

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  location: string;
  description: string;
  totalValue: number;
  sharePrice: number;
  sharesAvailable: number;
  totalShares: number;
  monthlyYield: number;
  yieldPercent: number;
  priceChange: number;
  image: string;
  owners: number;
  verified: boolean;
  createdAt: string;
  priceHistory: PricePoint[];
  volume24h: number;
  payoutFrequency: string;
}

export interface Holding {
  assetId: string;
  sharesOwned: number;
  avgBuyPrice: number;
  currentValue: number;
  yieldEarned: number;
  unrealizedPnL: number;
}

export interface UserPortfolioData {
  totalValue: number;
  totalGains: number;
  gainsPercent: number;
  walletAddress: string;
  holdings: Holding[];
}

export interface Transaction {
  id: string;
  type: TransactionType;
  assetId: string;
  assetName: string;
  shares: number;
  pricePerShare: number;
  total: number;
  timestamp: string;
  status: TransactionStatus;
}

export interface Payout {
  id: string;
  assetId: string;
  assetName: string;
  amount: number;
  yourShare: number;
  period: string;
  distributedAt: string;
  txHash: string;
}

export interface OrderBookEntry {
  price: number;
  quantity: number;
  total: number;
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
}

export interface ActivityFeedItem {
  id: string;
  type: ActivityType;
  user: string;
  assetId: string;
  assetName: string;
  shares: number;
  price: number;
  timestamp: string;
}

export interface SecondaryListing {
  id: string;
  assetId: string;
  assetName: string;
  seller: string;
  shares: number;
  askPrice: number;
  originalPrice: number;
  listedAt: string;
}

// ------------------------------------------------------------
// Internal helpers for deterministic data generation
// ------------------------------------------------------------

function _seededRng(seed: number) {
  let s = seed;
  return function next(): number {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generatePriceHistory(
  basePrice: number,
  trend: 'up' | 'down' | 'volatile' | 'stable',
  days: number = 90,
): PricePoint[] {
  const points: PricePoint[] = [];
  const now = new Date('2026-03-27');

  let price: number;
  switch (trend) {
    case 'up':
      price = basePrice * 0.82;
      break;
    case 'down':
      price = basePrice * 1.14;
      break;
    case 'volatile':
      price = basePrice * 0.95;
      break;
    case 'stable':
      price = basePrice * 0.98;
      break;
  }

  const rand = _seededRng(Math.round(basePrice * 1000) + days);

  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    let drift: number;
    const r = rand();
    switch (trend) {
      case 'up':
        drift = (r - 0.35) * basePrice * 0.018;
        break;
      case 'down':
        drift = (r - 0.62) * basePrice * 0.016;
        break;
      case 'volatile':
        drift = (r - 0.5) * basePrice * 0.045;
        break;
      case 'stable':
        drift = (r - 0.48) * basePrice * 0.008;
        break;
    }

    price = Math.max(basePrice * 0.7, Math.min(basePrice * 1.35, price + drift));

    points.push({
      date: date.toISOString().split('T')[0],
      price: parseFloat(price.toFixed(2)),
    });
  }

  // Ensure the final point matches the current share price
  points[points.length - 1].price = basePrice;

  return points;
}

function _img(i: number): string {
  const idx = (i % 6) + 1;
  return idx === 1 ? 'bg.png' : `bg${idx}.png`;
}

// ------------------------------------------------------------
// ASSETS (12 African-focused RWA assets)
// ------------------------------------------------------------

export const ASSETS: Asset[] = [
  {
    id: 'asset-001',
    name: 'Kigali Heights Apartments',
    type: 'property',
    location: 'Kigali, Rwanda',
    description:
      'Premium 24-unit residential complex in Kimihurura with rooftop terrace, underground parking, and smart home features. Fully tenanted with expat and corporate leases.',
    totalValue: 520000,
    sharePrice: 52.0,
    sharesAvailable: 1800,
    totalShares: 10000,
    monthlyYield: 3640,
    yieldPercent: 8.4,
    priceChange: 5.23,
    image: _img(0),
    owners: 134,
    verified: true,
    createdAt: '2025-08-15',
    priceHistory: generatePriceHistory(52.0, 'up'),
    volume24h: 28400,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-002',
    name: 'Victoria Island Office Tower',
    type: 'property',
    location: 'Lagos, Nigeria',
    description:
      'Grade-A 12-story commercial office tower on Adeola Odeku Street. Anchored by multinational tenants with 5-year lease agreements and annual rent escalation clauses.',
    totalValue: 485000,
    sharePrice: 48.5,
    sharesAvailable: 2200,
    totalShares: 10000,
    monthlyYield: 3395,
    yieldPercent: 8.4,
    priceChange: -2.14,
    image: _img(1),
    owners: 89,
    verified: true,
    createdAt: '2025-09-03',
    priceHistory: generatePriceHistory(48.5, 'volatile'),
    volume24h: 19600,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-003',
    name: 'Lusaka Solar Farm',
    type: 'investment',
    location: 'Lusaka, Zambia',
    description:
      '5MW solar installation on 12-hectare site with 20-year PPA with ZESCO. Generates stable cash flows backed by government energy purchase agreement.',
    totalValue: 380000,
    sharePrice: 38.0,
    sharesAvailable: 3100,
    totalShares: 10000,
    monthlyYield: 2850,
    yieldPercent: 9.0,
    priceChange: 3.67,
    image: _img(2),
    owners: 201,
    verified: true,
    createdAt: '2025-06-20',
    priceHistory: generatePriceHistory(38.0, 'up'),
    volume24h: 14200,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-004',
    name: 'Accra Warehouse District',
    type: 'property',
    location: 'Accra, Ghana',
    description:
      '8,000 sqm logistics and warehousing complex near Tema Port. Long-term leases with e-commerce and FMCG distributors. Cold storage wing generates premium rents.',
    totalValue: 310000,
    sharePrice: 31.0,
    sharesAvailable: 4200,
    totalShares: 10000,
    monthlyYield: 2170,
    yieldPercent: 8.4,
    priceChange: 1.45,
    image: _img(3),
    owners: 156,
    verified: true,
    createdAt: '2025-10-12',
    priceHistory: generatePriceHistory(31.0, 'stable'),
    volume24h: 11300,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-005',
    name: 'Nairobi Fintech Hub',
    type: 'business',
    location: 'Nairobi, Kenya',
    description:
      'Co-working and incubator space in Westlands hosting 40+ startups. Revenue from memberships, event hosting, and equity stakes in portfolio companies.',
    totalValue: 195000,
    sharePrice: 19.5,
    sharesAvailable: 5500,
    totalShares: 10000,
    monthlyYield: 1462,
    yieldPercent: 9.0,
    priceChange: 8.91,
    image: _img(4),
    owners: 312,
    verified: true,
    createdAt: '2025-05-01',
    priceHistory: generatePriceHistory(19.5, 'up'),
    volume24h: 9800,
    payoutFrequency: 'Quarterly',
  },
  {
    id: 'asset-006',
    name: 'Cape Town Boutique Hotel',
    type: 'property',
    location: 'Cape Town, South Africa',
    description:
      '32-room luxury boutique hotel in the V&A Waterfront area. Average occupancy of 78% with premium rates during peak tourist season (Oct-Mar).',
    totalValue: 450000,
    sharePrice: 45.0,
    sharesAvailable: 1500,
    totalShares: 10000,
    monthlyYield: 3150,
    yieldPercent: 8.4,
    priceChange: -0.89,
    image: _img(5),
    owners: 98,
    verified: true,
    createdAt: '2025-07-22',
    priceHistory: generatePriceHistory(45.0, 'volatile'),
    volume24h: 22100,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-007',
    name: 'Dar es Salaam Fish Market',
    type: 'business',
    location: 'Dar es Salaam, Tanzania',
    description:
      'Modern fish processing and retail facility at Kivukoni waterfront. Integrated cold chain from dock to consumer. Supplies hotels, supermarkets, and export markets.',
    totalValue: 125000,
    sharePrice: 12.5,
    sharesAvailable: 6000,
    totalShares: 10000,
    monthlyYield: 1000,
    yieldPercent: 9.6,
    priceChange: 2.34,
    image: _img(0),
    owners: 245,
    verified: true,
    createdAt: '2025-11-08',
    priceHistory: generatePriceHistory(12.5, 'stable'),
    volume24h: 5600,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-008',
    name: 'Maputo Port Logistics',
    type: 'investment',
    location: 'Maputo, Mozambique',
    description:
      'Container handling and freight forwarding operation at Maputo Port. Strategic gateway for landlocked southern African trade routes with growing throughput.',
    totalValue: 275000,
    sharePrice: 27.5,
    sharesAvailable: 3800,
    totalShares: 10000,
    monthlyYield: 1925,
    yieldPercent: 8.4,
    priceChange: -3.52,
    image: _img(1),
    owners: 67,
    verified: true,
    createdAt: '2025-12-01',
    priceHistory: generatePriceHistory(27.5, 'down'),
    volume24h: 8900,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-009',
    name: 'Kampala Shopping Mall',
    type: 'property',
    location: 'Kampala, Uganda',
    description:
      '15,000 sqm retail mall in Kololo with anchor tenants including Shoprite and Java House. 94% occupancy with triple-net lease structure.',
    totalValue: 410000,
    sharePrice: 41.0,
    sharesAvailable: 2600,
    totalShares: 10000,
    monthlyYield: 2870,
    yieldPercent: 8.4,
    priceChange: 1.12,
    image: _img(2),
    owners: 118,
    verified: true,
    createdAt: '2025-09-19',
    priceHistory: generatePriceHistory(41.0, 'stable'),
    volume24h: 16700,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-010',
    name: 'Addis Ababa Coffee Cooperative',
    type: 'business',
    location: 'Addis Ababa, Ethiopia',
    description:
      'Premium specialty coffee collective sourcing from Yirgacheffe and Sidamo regions. Direct export to European and Asian roasters with full traceability.',
    totalValue: 88000,
    sharePrice: 8.8,
    sharesAvailable: 7000,
    totalShares: 10000,
    monthlyYield: 704,
    yieldPercent: 9.6,
    priceChange: 12.45,
    image: _img(3),
    owners: 478,
    verified: true,
    createdAt: '2025-04-10',
    priceHistory: generatePriceHistory(8.8, 'up'),
    volume24h: 4200,
    payoutFrequency: 'Quarterly',
  },
  {
    id: 'asset-011',
    name: 'Kigali Innovation Tower',
    type: 'property',
    location: 'Kigali, Rwanda',
    description:
      '8-story mixed-use tech campus in Kigali Innovation City. Houses international tech companies and government digital services. LEED Gold certified.',
    totalValue: 345000,
    sharePrice: 34.5,
    sharesAvailable: 2900,
    totalShares: 10000,
    monthlyYield: 2415,
    yieldPercent: 8.4,
    priceChange: 4.78,
    image: _img(4),
    owners: 142,
    verified: true,
    createdAt: '2025-08-01',
    priceHistory: generatePriceHistory(34.5, 'up'),
    volume24h: 13500,
    payoutFrequency: 'Monthly',
  },
  {
    id: 'asset-012',
    name: 'Nairobi AgriTech Fund',
    type: 'investment',
    location: 'Nairobi, Kenya',
    description:
      'Diversified fund backing 8 East African agritech startups focused on precision farming, crop insurance, and supply chain digitization. Quarterly NAV rebalancing.',
    totalValue: 45000,
    sharePrice: 4.5,
    sharesAvailable: 8000,
    totalShares: 10000,
    monthlyYield: 360,
    yieldPercent: 9.6,
    priceChange: -5.71,
    image: _img(5),
    owners: 589,
    verified: false,
    createdAt: '2026-01-15',
    priceHistory: generatePriceHistory(4.5, 'down'),
    volume24h: 2100,
    payoutFrequency: 'Quarterly',
  },
];

// ------------------------------------------------------------
// USER PORTFOLIO
// ------------------------------------------------------------

export const USER_PORTFOLIO: UserPortfolioData = {
  totalValue: 18449.0,
  totalGains: 2340.75,
  gainsPercent: 14.53,
  walletAddress: '0x1a2b...9f3c',
  holdings: [
    {
      assetId: 'asset-001',
      sharesOwned: 85,
      avgBuyPrice: 48.2,
      currentValue: 4420.0,
      yieldEarned: 312.5,
      unrealizedPnL: 323.0,
    },
    {
      assetId: 'asset-003',
      sharesOwned: 120,
      avgBuyPrice: 34.5,
      currentValue: 4560.0,
      yieldEarned: 475.2,
      unrealizedPnL: 420.0,
    },
    {
      assetId: 'asset-005',
      sharesOwned: 200,
      avgBuyPrice: 16.8,
      currentValue: 3900.0,
      yieldEarned: 540.0,
      unrealizedPnL: 540.0,
    },
    {
      assetId: 'asset-009',
      sharesOwned: 65,
      avgBuyPrice: 39.0,
      currentValue: 2665.0,
      yieldEarned: 198.75,
      unrealizedPnL: 130.0,
    },
    {
      assetId: 'asset-010',
      sharesOwned: 330,
      avgBuyPrice: 7.1,
      currentValue: 2904.0,
      yieldEarned: 284.3,
      unrealizedPnL: 561.0,
    },
  ],
};

// ------------------------------------------------------------
// TRANSACTIONS (15 entries)
// ------------------------------------------------------------

export const TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-001',
    type: 'buy',
    assetId: 'asset-001',
    assetName: 'Kigali Heights Apartments',
    shares: 50,
    pricePerShare: 47.8,
    total: 2390.0,
    timestamp: '2026-03-26T14:32:00Z',
    status: 'completed',
  },
  {
    id: 'tx-002',
    type: 'buy',
    assetId: 'asset-003',
    assetName: 'Lusaka Solar Farm',
    shares: 80,
    pricePerShare: 34.5,
    total: 2760.0,
    timestamp: '2026-03-25T09:15:00Z',
    status: 'completed',
  },
  {
    id: 'tx-003',
    type: 'payout',
    assetId: 'asset-005',
    assetName: 'Nairobi Fintech Hub',
    shares: 200,
    pricePerShare: 0,
    total: 180.0,
    timestamp: '2026-03-24T00:00:00Z',
    status: 'completed',
  },
  {
    id: 'tx-004',
    type: 'sell',
    assetId: 'asset-002',
    assetName: 'Victoria Island Office Tower',
    shares: 30,
    pricePerShare: 49.2,
    total: 1476.0,
    timestamp: '2026-03-23T16:45:00Z',
    status: 'completed',
  },
  {
    id: 'tx-005',
    type: 'buy',
    assetId: 'asset-010',
    assetName: 'Addis Ababa Coffee Cooperative',
    shares: 200,
    pricePerShare: 7.1,
    total: 1420.0,
    timestamp: '2026-03-22T11:20:00Z',
    status: 'completed',
  },
  {
    id: 'tx-006',
    type: 'buy',
    assetId: 'asset-009',
    assetName: 'Kampala Shopping Mall',
    shares: 40,
    pricePerShare: 39.0,
    total: 1560.0,
    timestamp: '2026-03-21T08:05:00Z',
    status: 'completed',
  },
  {
    id: 'tx-007',
    type: 'payout',
    assetId: 'asset-001',
    assetName: 'Kigali Heights Apartments',
    shares: 85,
    pricePerShare: 0,
    total: 156.25,
    timestamp: '2026-03-20T00:00:00Z',
    status: 'completed',
  },
  {
    id: 'tx-008',
    type: 'buy',
    assetId: 'asset-001',
    assetName: 'Kigali Heights Apartments',
    shares: 35,
    pricePerShare: 48.6,
    total: 1701.0,
    timestamp: '2026-03-18T13:50:00Z',
    status: 'completed',
  },
  {
    id: 'tx-009',
    type: 'sell',
    assetId: 'asset-006',
    assetName: 'Cape Town Boutique Hotel',
    shares: 20,
    pricePerShare: 45.8,
    total: 916.0,
    timestamp: '2026-03-17T10:30:00Z',
    status: 'completed',
  },
  {
    id: 'tx-010',
    type: 'buy',
    assetId: 'asset-005',
    assetName: 'Nairobi Fintech Hub',
    shares: 100,
    pricePerShare: 17.2,
    total: 1720.0,
    timestamp: '2026-03-15T15:10:00Z',
    status: 'completed',
  },
  {
    id: 'tx-011',
    type: 'payout',
    assetId: 'asset-003',
    assetName: 'Lusaka Solar Farm',
    shares: 120,
    pricePerShare: 0,
    total: 237.6,
    timestamp: '2026-03-14T00:00:00Z',
    status: 'completed',
  },
  {
    id: 'tx-012',
    type: 'buy',
    assetId: 'asset-003',
    assetName: 'Lusaka Solar Farm',
    shares: 40,
    pricePerShare: 35.2,
    total: 1408.0,
    timestamp: '2026-03-12T09:40:00Z',
    status: 'completed',
  },
  {
    id: 'tx-013',
    type: 'buy',
    assetId: 'asset-010',
    assetName: 'Addis Ababa Coffee Cooperative',
    shares: 130,
    pricePerShare: 7.05,
    total: 916.5,
    timestamp: '2026-03-10T14:22:00Z',
    status: 'completed',
  },
  {
    id: 'tx-014',
    type: 'sell',
    assetId: 'asset-008',
    assetName: 'Maputo Port Logistics',
    shares: 50,
    pricePerShare: 28.4,
    total: 1420.0,
    timestamp: '2026-03-08T11:55:00Z',
    status: 'pending',
  },
  {
    id: 'tx-015',
    type: 'buy',
    assetId: 'asset-009',
    assetName: 'Kampala Shopping Mall',
    shares: 25,
    pricePerShare: 39.5,
    total: 987.5,
    timestamp: '2026-03-06T07:30:00Z',
    status: 'completed',
  },
];

// ------------------------------------------------------------
// PAYOUTS (10 entries)
// ------------------------------------------------------------

export const PAYOUTS: Payout[] = [
  {
    id: 'pay-001',
    assetId: 'asset-001',
    assetName: 'Kigali Heights Apartments',
    amount: 3640,
    yourShare: 156.25,
    period: 'March 2026 Rent',
    distributedAt: '2026-03-20T00:00:00Z',
    txHash: '0xa1b2c3d4e5f6789012345678abcdef0123456789abcdef0123456789abcdef01',
  },
  {
    id: 'pay-002',
    assetId: 'asset-003',
    assetName: 'Lusaka Solar Farm',
    amount: 2850,
    yourShare: 237.6,
    period: 'March 2026 Energy Revenue',
    distributedAt: '2026-03-14T00:00:00Z',
    txHash: '0xb2c3d4e5f6a789012345678abcdef0123456789abcdef0123456789abcdef02',
  },
  {
    id: 'pay-003',
    assetId: 'asset-005',
    assetName: 'Nairobi Fintech Hub',
    amount: 1462,
    yourShare: 180.0,
    period: 'Q1 2026 Revenue Share',
    distributedAt: '2026-03-24T00:00:00Z',
    txHash: '0xc3d4e5f6a7b89012345678abcdef0123456789abcdef0123456789abcdef03',
  },
  {
    id: 'pay-004',
    assetId: 'asset-009',
    assetName: 'Kampala Shopping Mall',
    amount: 2870,
    yourShare: 198.75,
    period: 'February 2026 Rent',
    distributedAt: '2026-02-20T00:00:00Z',
    txHash: '0xd4e5f6a7b8c9012345678abcdef0123456789abcdef0123456789abcdef04',
  },
  {
    id: 'pay-005',
    assetId: 'asset-001',
    assetName: 'Kigali Heights Apartments',
    amount: 3640,
    yourShare: 148.5,
    period: 'February 2026 Rent',
    distributedAt: '2026-02-20T00:00:00Z',
    txHash: '0xe5f6a7b8c9d0012345678abcdef0123456789abcdef0123456789abcdef05',
  },
  {
    id: 'pay-006',
    assetId: 'asset-010',
    assetName: 'Addis Ababa Coffee Cooperative',
    amount: 704,
    yourShare: 284.3,
    period: 'Q4 2025 Export Revenue',
    distributedAt: '2026-01-15T00:00:00Z',
    txHash: '0xf6a7b8c9d0e1012345678abcdef0123456789abcdef0123456789abcdef06',
  },
  {
    id: 'pay-007',
    assetId: 'asset-003',
    assetName: 'Lusaka Solar Farm',
    amount: 2850,
    yourShare: 225.0,
    period: 'February 2026 Energy Revenue',
    distributedAt: '2026-02-14T00:00:00Z',
    txHash: '0xa7b8c9d0e1f2012345678abcdef0123456789abcdef0123456789abcdef07',
  },
  {
    id: 'pay-008',
    assetId: 'asset-009',
    assetName: 'Kampala Shopping Mall',
    amount: 2870,
    yourShare: 186.5,
    period: 'January 2026 Rent',
    distributedAt: '2026-01-20T00:00:00Z',
    txHash: '0xb8c9d0e1f2a3012345678abcdef0123456789abcdef0123456789abcdef08',
  },
  {
    id: 'pay-009',
    assetId: 'asset-001',
    assetName: 'Kigali Heights Apartments',
    amount: 3640,
    yourShare: 140.0,
    period: 'January 2026 Rent',
    distributedAt: '2026-01-20T00:00:00Z',
    txHash: '0xc9d0e1f2a3b4012345678abcdef0123456789abcdef0123456789abcdef09',
  },
  {
    id: 'pay-010',
    assetId: 'asset-003',
    assetName: 'Lusaka Solar Farm',
    amount: 2850,
    yourShare: 210.0,
    period: 'January 2026 Energy Revenue',
    distributedAt: '2026-01-14T00:00:00Z',
    txHash: '0xd0e1f2a3b4c5012345678abcdef0123456789abcdef0123456789abcdef10',
  },
];

// ------------------------------------------------------------
// ORDER BOOK GENERATOR
// ------------------------------------------------------------

export function getOrderBook(assetId: string): OrderBook {
  const asset = ASSETS.find((a) => a.id === assetId);
  const basePrice = asset?.sharePrice ?? 25.0;
  const spread = basePrice * 0.003; // 0.3% spread

  // Deterministic seed from assetId
  let seed = 0;
  for (let i = 0; i < assetId.length; i++) {
    seed += assetId.charCodeAt(i);
  }
  const rand = _seededRng(seed * 16807);

  const bids: OrderBookEntry[] = [];
  const asks: OrderBookEntry[] = [];

  let bidCumulative = 0;
  for (let i = 0; i < 10; i++) {
    const price = parseFloat((basePrice - spread - i * basePrice * 0.002).toFixed(2));
    const quantity = Math.floor(20 + rand() * 180);
    bidCumulative += quantity;
    bids.push({ price, quantity, total: bidCumulative });
  }

  let askCumulative = 0;
  for (let i = 0; i < 10; i++) {
    const price = parseFloat((basePrice + spread + i * basePrice * 0.002).toFixed(2));
    const quantity = Math.floor(15 + rand() * 160);
    askCumulative += quantity;
    asks.push({ price, quantity, total: askCumulative });
  }

  return { bids, asks };
}

// ------------------------------------------------------------
// ACTIVITY FEED (20 entries)
// ------------------------------------------------------------

export const ACTIVITY_FEED: ActivityFeedItem[] = [
  { id: 'act-01', type: 'buy', user: '0x3f8a...b2c1', assetId: 'asset-001', assetName: 'Kigali Heights Apartments', shares: 15, price: 52.0, timestamp: '2 min ago' },
  { id: 'act-02', type: 'sell', user: '0x9d2e...4f7a', assetId: 'asset-002', assetName: 'Victoria Island Office Tower', shares: 8, price: 48.5, timestamp: '5 min ago' },
  { id: 'act-03', type: 'buy', user: '0x7c1b...e3d9', assetId: 'asset-003', assetName: 'Lusaka Solar Farm', shares: 45, price: 38.0, timestamp: '8 min ago' },
  { id: 'act-04', type: 'payout', user: '0x2a5f...8c6e', assetId: 'asset-005', assetName: 'Nairobi Fintech Hub', shares: 100, price: 1.8, timestamp: '12 min ago' },
  { id: 'act-05', type: 'buy', user: '0x6e4d...1a9b', assetId: 'asset-010', assetName: 'Addis Ababa Coffee Cooperative', shares: 250, price: 8.8, timestamp: '15 min ago' },
  { id: 'act-06', type: 'sell', user: '0x1b3c...7d5f', assetId: 'asset-006', assetName: 'Cape Town Boutique Hotel', shares: 12, price: 45.0, timestamp: '22 min ago' },
  { id: 'act-07', type: 'buy', user: '0x8f2a...c4e6', assetId: 'asset-009', assetName: 'Kampala Shopping Mall', shares: 30, price: 41.0, timestamp: '28 min ago' },
  { id: 'act-08', type: 'buy', user: '0x4d7e...9b1c', assetId: 'asset-008', assetName: 'Dar es Salaam Fish Market', shares: 80, price: 12.5, timestamp: '35 min ago' },
  { id: 'act-09', type: 'payout', user: '0xa1c3...5e8f', assetId: 'asset-001', assetName: 'Kigali Heights Apartments', shares: 50, price: 3.64, timestamp: '42 min ago' },
  { id: 'act-10', type: 'sell', user: '0x5b9d...2f4a', assetId: 'asset-007', assetName: 'Maputo Port Logistics', shares: 25, price: 27.5, timestamp: '1h ago' },
  { id: 'act-11', type: 'buy', user: '0xc2e8...6a3d', assetId: 'asset-011', assetName: 'Kigali Innovation Tower', shares: 18, price: 34.5, timestamp: '1h ago' },
  { id: 'act-12', type: 'buy', user: '0x3a7f...d9c2', assetId: 'asset-012', assetName: 'Nairobi AgriTech Fund', shares: 500, price: 4.5, timestamp: '2h ago' },
  { id: 'act-13', type: 'sell', user: '0xe5b1...8f4c', assetId: 'asset-004', assetName: 'Accra Warehouse District', shares: 40, price: 31.0, timestamp: '2h ago' },
  { id: 'act-14', type: 'payout', user: '0x7d4c...a2e9', assetId: 'asset-003', assetName: 'Lusaka Solar Farm', shares: 200, price: 1.98, timestamp: '3h ago' },
  { id: 'act-15', type: 'buy', user: '0x9c6a...3b7d', assetId: 'asset-002', assetName: 'Victoria Island Office Tower', shares: 22, price: 48.5, timestamp: '3h ago' },
  { id: 'act-16', type: 'buy', user: '0x2f8e...c1a5', assetId: 'asset-006', assetName: 'Cape Town Boutique Hotel', shares: 10, price: 45.0, timestamp: '4h ago' },
  { id: 'act-17', type: 'sell', user: '0xb4d2...7e9f', assetId: 'asset-010', assetName: 'Addis Ababa Coffee Cooperative', shares: 150, price: 8.8, timestamp: '5h ago' },
  { id: 'act-18', type: 'buy', user: '0x6a1c...e5b3', assetId: 'asset-009', assetName: 'Kampala Shopping Mall', shares: 55, price: 41.0, timestamp: '6h ago' },
  { id: 'act-19', type: 'payout', user: '0xd8f5...4c2a', assetId: 'asset-008', assetName: 'Dar es Salaam Fish Market', shares: 300, price: 0.96, timestamp: '8h ago' },
  { id: 'act-20', type: 'buy', user: '0x1e9b...a7d4', assetId: 'asset-001', assetName: 'Kigali Heights Apartments', shares: 25, price: 52.0, timestamp: '12h ago' },
];

// ------------------------------------------------------------
// SECONDARY LISTINGS
// ------------------------------------------------------------

export const SECONDARY_LISTINGS: SecondaryListing[] = [
  {
    id: 'sl-001',
    assetId: 'asset-001',
    assetName: 'Kigali Heights Apartments',
    seller: '0x4a8c...d2f1',
    shares: 20,
    askPrice: 53.5,
    originalPrice: 48.0,
    listedAt: '2026-03-26T10:00:00Z',
  },
  {
    id: 'sl-002',
    assetId: 'asset-002',
    assetName: 'Victoria Island Office Tower',
    seller: '0x7e3b...a9c4',
    shares: 35,
    askPrice: 47.0,
    originalPrice: 50.0,
    listedAt: '2026-03-25T14:30:00Z',
  },
  {
    id: 'sl-003',
    assetId: 'asset-005',
    assetName: 'Nairobi Fintech Hub',
    seller: '0x2d9f...c8e5',
    shares: 100,
    askPrice: 20.8,
    originalPrice: 17.5,
    listedAt: '2026-03-25T08:15:00Z',
  },
  {
    id: 'sl-004',
    assetId: 'asset-006',
    assetName: 'Cape Town Boutique Hotel',
    seller: '0xb1c4...6f3a',
    shares: 15,
    askPrice: 44.0,
    originalPrice: 45.5,
    listedAt: '2026-03-24T16:45:00Z',
  },
  {
    id: 'sl-005',
    assetId: 'asset-003',
    assetName: 'Lusaka Solar Farm',
    seller: '0x5f2e...d7b8',
    shares: 60,
    askPrice: 39.5,
    originalPrice: 35.0,
    listedAt: '2026-03-24T11:20:00Z',
  },
  {
    id: 'sl-006',
    assetId: 'asset-010',
    assetName: 'Addis Ababa Coffee Cooperative',
    seller: '0x8a3d...e1c9',
    shares: 400,
    askPrice: 9.2,
    originalPrice: 7.5,
    listedAt: '2026-03-23T09:00:00Z',
  },
  {
    id: 'sl-007',
    assetId: 'asset-008',
    assetName: 'Maputo Port Logistics',
    seller: '0xc6f1...2a4b',
    shares: 50,
    askPrice: 26.0,
    originalPrice: 28.8,
    listedAt: '2026-03-22T13:10:00Z',
  },
  {
    id: 'sl-008',
    assetId: 'asset-011',
    assetName: 'Kigali Innovation Tower',
    seller: '0x9b7e...f5d3',
    shares: 25,
    askPrice: 36.0,
    originalPrice: 32.0,
    listedAt: '2026-03-21T17:30:00Z',
  },
];

// ------------------------------------------------------------
// HELPER FUNCTIONS
// ------------------------------------------------------------

export function getAssetById(id: string): Asset | undefined {
  return ASSETS.find((a) => a.id === id);
}

export function getPortfolioTotal(): number {
  return USER_PORTFOLIO.totalValue;
}

export function getTotalGains(): number {
  return USER_PORTFOLIO.totalGains;
}

export function getTotalYieldEarned(): number {
  return USER_PORTFOLIO.holdings.reduce((sum, h) => sum + h.yieldEarned, 0);
}

export function getMonthlyYield(): number {
  // Sum the monthly yields for held assets
  return USER_PORTFOLIO.holdings.reduce((sum, h) => {
    const asset = getAssetById(h.assetId);
    if (!asset) return sum;
    const fraction = h.sharesOwned / asset.totalShares;
    return sum + Math.round(asset.monthlyYield * fraction);
  }, 0);
}

export function getPortfolioChartData(): PricePoint[] {
  // Aggregate price histories of held assets weighted by holdings
  const days = 90;
  const data: PricePoint[] = [];
  const now = new Date('2026-03-27');

  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    let totalValue = 0;
    for (const holding of USER_PORTFOLIO.holdings) {
      const asset = getAssetById(holding.assetId);
      if (!asset) continue;
      const historyPoint = asset.priceHistory.find((p) => p.date === dateStr);
      const price = historyPoint ? historyPoint.price : asset.sharePrice;
      totalValue += price * holding.sharesOwned;
    }
    data.push({ date: dateStr, price: Math.round(totalValue * 100) / 100 });
  }
  return data;
}

export function getPayoutHistoryForAsset(assetId: string): Payout[] {
  return PAYOUTS.filter((p) => p.assetId === assetId);
}

export function getContractAddress(assetId: string): string {
  // Deterministic mock contract address from assetId
  let hash = 0;
  for (let i = 0; i < assetId.length; i++) hash = ((hash << 5) - hash) + assetId.charCodeAt(i);
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  return `0x${hex.slice(0, 4)}...${hex.slice(4, 8)}`;
}

export function getHoldingWithAssetDetails(holding: Holding) {
  const asset = getAssetById(holding.assetId);
  return {
    ...holding,
    assetName: asset?.name ?? 'Unknown',
    assetType: asset?.type ?? ('property' as AssetType),
    image: asset?.image ?? 'bg.png',
    totalShares: asset?.totalShares ?? 10000,
    currentPrice: asset?.sharePrice ?? 0,
    monthlyYield: asset ? Math.round((asset.monthlyYield * holding.sharesOwned) / asset.totalShares) : 0,
    unrealizedPnLPercent: holding.avgBuyPrice > 0
      ? ((asset?.sharePrice ?? 0) - holding.avgBuyPrice) / holding.avgBuyPrice * 100
      : 0,
    sparklineData: asset?.priceHistory.slice(-20).map((p) => p.price) ?? [],
  };
}

// ------------------------------------------------------------
// Asset Detail Page Helpers
// ------------------------------------------------------------

export function getPriceHistory(assetId: string): PricePoint[] {
  const asset = getAssetById(assetId);
  return asset?.priceHistory ?? [];
}

export interface OwnershipEntry {
  address: string;
  label: string;
  percentage: number;
  shares: number;
  color: string;
}

export function getOwnership(assetId: string): OwnershipEntry[] {
  const asset = getAssetById(assetId);
  if (!asset) return [];
  const total = asset.totalShares;
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#6366F1'];
  const owners: OwnershipEntry[] = [
    { address: '0x1a2b...9f3c', label: 'You', percentage: 40, shares: Math.round(total * 0.4), color: colors[0] },
    { address: '0x4d5e...2a1b', label: 'Alex K.', percentage: 25, shares: Math.round(total * 0.25), color: colors[1] },
    { address: '0x7f8g...5c4d', label: 'Sarah M.', percentage: 20, shares: Math.round(total * 0.2), color: colors[2] },
    { address: '0x9h0i...7e6f', label: 'Mike T.', percentage: 10, shares: Math.round(total * 0.1), color: colors[3] },
    { address: '0xopen...mkt', label: 'Available', percentage: 5, shares: Math.round(total * 0.05), color: colors[4] },
  ];
  return owners;
}

export interface PayoutHistoryEntry {
  id: string;
  period: string;
  totalAmount: number;
  yourShare: number;
  date: string;
  txHash: string;
}

export function getPayoutHistory(assetId: string): PayoutHistoryEntry[] {
  const asset = getAssetById(assetId);
  if (!asset) return [];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  return months.map((m, i) => ({
    id: `PAY-${assetId}-${i}`,
    period: `${m} 2026 Income`,
    totalAmount: asset.monthlyYield + Math.round((Math.random() - 0.5) * 200),
    yourShare: Math.round(asset.monthlyYield * 0.4 + (Math.random() - 0.5) * 80),
    date: `${String(28 - i * 3).padStart(2, '0')} ${m} 2026`,
    txHash: `0x${Array.from({length: 12}, () => Math.floor(Math.random() * 16).toString(16)).join('')}...`,
  }));
}

// ------------------------------------------------------------
// Landing Page Data
// ------------------------------------------------------------

export interface LandingFaqItem {
  title: string;
  content: string;
}

export interface LandingFeatureCard {
  title: string;
  description: string;
  iconType: 'boxes' | 'repeat' | 'users' | 'trending-up';
}

export interface LandingTrustCard {
  title: string;
  description: string;
  iconType: 'badge-check' | 'scan-search' | 'shield-check' | 'check-check';
}

export interface LandingComplianceStep {
  num: string;
  title: string;
  description: string;
}

export interface LandingPayoutEntry {
  month: string;
  year: string;
  label: string;
  amount: string;
  isLatest?: boolean;
}

export const landingFaqs: LandingFaqItem[] = [
  {
    title: 'What is Clue?',
    content:
      'Clue is an operating system for shared ownership of real-world assets. It lets teams tokenize any asset — property, businesses, investment deals — define ownership splits using ERC-1155 on BNB Chain, and receive automated payouts when the asset generates income.',
  },
  {
    title: 'How does fractional ownership work?',
    content:
      'When you create an asset on Clue, it gets a unique ERC-1155 token ID. Ownership is divided into shares (e.g., 1000 shares). Each stakeholder receives shares proportional to their ownership percentage. These shares can be held, transferred, or sold on the marketplace.',
  },
  {
    title: 'How do automated payouts work?',
    content:
      'When an asset generates income (rent, profit, dividends), the payout engine automatically distributes funds to all shareholders based on their ownership percentage. No manual calculations, no trust issues — everything happens on-chain.',
  },
  {
    title: 'Can I sell my shares?',
    content:
      'Yes. The Clue Marketplace lets you list your shares for sale at any time. If your asset has gained value, you can sell at a profit. Buyers can browse available shares, check yields, and purchase instantly with crypto or card.',
  },
  {
    title: 'What assets can I tokenize?',
    content:
      'Clue supports any real-world asset that generates value — rental properties, small businesses, investment deals, commercial real estate, solar farms, and more. If it has stakeholders and generates income, it can be on Clue.',
  },
  {
    title: 'Is Clue safe?',
    content:
      'Clue is built on BNB Chain with audited ERC-1155 smart contracts. All ownership records are transparent and immutable on-chain. However, all investments carry risk — please invest responsibly and understand the risks before participating.',
  },
];

export const landingFeatureCards: LandingFeatureCard[] = [
  {
    title: 'Fractional Ownership',
    description:
      'Split any real-world asset into shares using ERC-1155. One token ID, multiple owners, clean percentages.',
    iconType: 'boxes',
  },
  {
    title: 'Automated Payouts',
    description:
      'When an asset generates income, the payout engine distributes funds to all owners automatically. No manual math.',
    iconType: 'repeat',
  },
  {
    title: 'Team Workspace',
    description:
      'A dashboard to assign stakeholders, define splits, upload agreements, and manage everything — like Notion meets a cap table.',
    iconType: 'users',
  },
  {
    title: 'Marketplace',
    description:
      'Buy and sell shares of real-world assets. When your asset gains value, list your shares and profit — true liquidity for illiquid assets.',
    iconType: 'trending-up',
  },
];

export const landingTrustCards: LandingTrustCard[] = [
  {
    iconType: 'badge-check',
    title: 'Trusted Partners',
    description:
      'Didit verifies your identity in under 15 seconds — scanning 4,000+ document types across 220+ countries with liveness detection, face matching, and deepfake prevention. Bank-grade accuracy, zero friction.',
  },
  {
    iconType: 'scan-search',
    title: 'AML & Sanctions Screening',
    description:
      'Every user is screened against 1,300+ global watchlists — OFAC, UN, EU sanctions, PEP databases, and adverse media. Ongoing monitoring re-screens daily, so compliance doesn\'t stop at sign-up.',
  },
  {
    iconType: 'shield-check',
    title: 'Immutable Audit Trail',
    description:
      'KYC documents, agreements, and compliance records are encrypted and stored on 0G Storage with Merkle proof verification. Permanently provable. Impossible to tamper with.',
  },
  {
    iconType: 'check-check',
    title: 'On-Chain Compliance',
    description:
      'KYC status and risk scores live on 0G Chain with sub-second finality. BNB Chain smart contracts query this registry before allowing any trade. Fully decentralized, fully enforced.',
  },
];

export const landingComplianceSteps: LandingComplianceStep[] = [
  {
    num: '1',
    title: 'Upload',
    description: 'User scans ID via Didit SDK — liveness check and face match in seconds',
  },
  {
    num: '2',
    title: 'Verify',
    description: 'Didit verifies identity + screens against 1,300+ AML watchlists',
  },
  {
    num: '3',
    title: 'Store',
    description: '0G Storage — encrypted documents stored with Merkle proof',
  },
  {
    num: '4',
    title: 'Record',
    description: '0G Chain — KYC status written to immutable compliance registry',
  },
  {
    num: '5',
    title: 'Enforce',
    description: 'BNB Chain — smart contracts check status before every trade',
  },
];

export const landingPayoutEntries: LandingPayoutEntry[] = [
  { month: 'April', year: '2026', label: 'April 2026 Rent', amount: '+$2,400', isLatest: true },
  { month: 'March', year: '2026', label: 'March 2026 Rent', amount: '+$2,350' },
  { month: 'February', year: '2026', label: 'February 2026 Rent', amount: '+$2,410' },
  { month: 'January', year: '2026', label: 'January 2026 Rent', amount: '+$2,380' },
  { month: 'December', year: '2025', label: 'December 2025 Rent', amount: '+$2,400' },
  { month: 'November', year: '2025', label: 'November 2025 Rent', amount: '+$2,350' },
  { month: 'October', year: '2025', label: 'October 2025 Rent', amount: '+$2,420' },
  { month: 'September', year: '2025', label: 'September 2025 Rent', amount: '+$2,390' },
  { month: 'August', year: '2025', label: 'August 2025 Rent', amount: '+$2,400' },
  { month: 'July', year: '2025', label: 'July 2025 Rent', amount: '+$2,360' },
  { month: 'June', year: '2025', label: 'June 2025 Rent', amount: '+$2,410' },
  { month: 'May', year: '2025', label: 'May 2025 Rent', amount: '+$2,380' },
  { month: 'April', year: '2025', label: 'April 2025 Rent', amount: '+$2,350' },
  { month: 'March', year: '2025', label: 'March 2025 Rent', amount: '+$2,400' },
];
