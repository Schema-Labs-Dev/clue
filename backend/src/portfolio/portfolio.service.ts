import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PortfolioService {
  constructor(private readonly prisma: PrismaService) {}

  async recordPurchase(dto: {
    tokenId: string;
    buyerAddress: string;
    shares: number;
    pricePerShare: number;
    source: 'PRIMARY' | 'SECONDARY';
    txHash?: string;
  }) {
    return this.prisma.purchase.create({
      data: {
        tokenId: dto.tokenId,
        buyerAddress: dto.buyerAddress.toLowerCase(),
        shares: dto.shares,
        pricePerShare: dto.pricePerShare,
        source: dto.source,
        txHash: dto.txHash,
      },
    });
  }

  async getHoldings(walletAddresses: string[]) {
    const addresses = walletAddresses.map((a) => a.toLowerCase());
    const purchases = await this.prisma.purchase.findMany({
      where: { buyerAddress: { in: addresses } },
      include: { asset: true },
    });

    // Group by tokenId
    const byToken = new Map<string, typeof purchases>();
    for (const p of purchases) {
      if (!byToken.has(p.tokenId)) byToken.set(p.tokenId, []);
      byToken.get(p.tokenId)!.push(p);
    }

    return Array.from(byToken.entries()).map(([tokenId, records]) => {
      const totalShares = records.reduce((s, r) => s + r.shares, 0);
      const totalCost = records.reduce((s, r) => s + r.shares * r.pricePerShare, 0);
      const avgBuyPrice = totalShares > 0 ? totalCost / totalShares : 0;
      const asset = records[0].asset;
      return {
        tokenId,
        assetName: asset?.name ?? tokenId,
        assetType: asset?.assetType ?? '',
        imageUrl: asset?.imageUrl ?? null,
        currentPrice: asset?.pricePerShare ?? 0,
        totalShares: asset?.totalShares ?? 0,
        avgBuyPrice,
        costBasis: totalCost,
      };
    });
  }

  async recordClaim(dto: {
    tokenId: string;
    holderAddress: string;
    amount: number;
    txHash?: string;
  }) {
    return this.prisma.dividendClaim.create({
      data: {
        tokenId: dto.tokenId,
        holderAddress: dto.holderAddress.toLowerCase(),
        amount: dto.amount,
        txHash: dto.txHash,
      },
    });
  }

  async getPayouts(walletAddresses: string[]) {
    const addresses = walletAddresses.map((a) => a.toLowerCase());
    return this.prisma.dividendClaim.findMany({
      where: { holderAddress: { in: addresses } },
      include: { asset: true },
      orderBy: { claimedAt: 'desc' },
    });
  }

  async getTransactions(walletAddresses: string[], limit = 10) {
    const addresses = walletAddresses.map((a) => a.toLowerCase());

    const [purchases, claims] = await Promise.all([
      this.prisma.purchase.findMany({
        where: { buyerAddress: { in: addresses } },
        include: { asset: true },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      this.prisma.dividendClaim.findMany({
        where: { holderAddress: { in: addresses } },
        include: { asset: true },
        orderBy: { claimedAt: 'desc' },
        take: limit,
      }),
    ]);

    const txs = [
      ...purchases.map((p) => ({
        id: p.id,
        type: 'buy' as const,
        assetName: p.asset?.name ?? p.tokenId,
        tokenId: p.tokenId,
        shares: p.shares,
        pricePerShare: p.pricePerShare,
        total: p.shares * p.pricePerShare,
        timestamp: p.createdAt.toISOString(),
        status: 'completed' as const,
        txHash: p.txHash,
      })),
      ...claims.map((c) => ({
        id: c.id,
        type: 'payout' as const,
        assetName: c.asset?.name ?? c.tokenId,
        tokenId: c.tokenId,
        shares: 0,
        pricePerShare: 0,
        total: c.amount,
        timestamp: c.claimedAt.toISOString(),
        status: 'completed' as const,
        txHash: c.txHash,
      })),
    ];

    txs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return txs.slice(0, limit);
  }

  async getActivity(userId: string, walletAddresses: string[], limit = 50) {
    const addresses = walletAddresses.map((a) => a.toLowerCase());

    const [purchases, claims, listings, assets, sessions] = await Promise.all([
      this.prisma.purchase.findMany({
        where: { buyerAddress: { in: addresses } },
        include: { asset: true },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      this.prisma.dividendClaim.findMany({
        where: { holderAddress: { in: addresses } },
        include: { asset: true },
        orderBy: { claimedAt: 'desc' },
        take: limit,
      }),
      this.prisma.secondaryListing.findMany({
        where: { sellerAddress: { in: addresses } },
        include: { asset: true },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      this.prisma.asset.findMany({
        where: { creatorId: userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      this.prisma.authSession.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    const items: {
      id: string;
      category: 'trades' | 'payouts' | 'system';
      icon: 'buy' | 'sell' | 'payout' | 'system';
      description: string;
      timestamp: string;
      status: 'completed' | 'pending' | 'info';
      txHash: string | null;
    }[] = [];

    for (const p of purchases) {
      const label = p.source === 'SECONDARY' ? 'Bought (secondary)' : 'Bought';
      items.push({
        id: `purchase-${p.id}`,
        category: 'trades',
        icon: 'buy',
        description: `${label} ${p.shares} share${p.shares !== 1 ? 's' : ''} of ${p.asset?.name ?? p.tokenId}`,
        timestamp: p.createdAt.toISOString(),
        status: 'completed',
        txHash: p.txHash,
      });
    }

    for (const c of claims) {
      items.push({
        id: `claim-${c.id}`,
        category: 'payouts',
        icon: 'payout',
        description: `Payout received: $${c.amount.toFixed(2)} from ${c.asset?.name ?? c.tokenId}`,
        timestamp: c.claimedAt.toISOString(),
        status: 'completed',
        txHash: c.txHash,
      });
    }

    for (const l of listings) {
      items.push({
        id: `listing-${l.id}`,
        category: 'trades',
        icon: 'sell',
        description: `Listed ${l.totalShares} share${l.totalShares !== 1 ? 's' : ''} of ${l.asset?.name ?? l.tokenId} for sale`,
        timestamp: l.createdAt.toISOString(),
        status: l.status === 'ACTIVE' ? 'pending' : 'completed',
        txHash: l.txHash,
      });
    }

    for (const a of assets) {
      items.push({
        id: `asset-${a.id}`,
        category: 'system',
        icon: 'system',
        description: `Created asset: ${a.name}`,
        timestamp: a.createdAt.toISOString(),
        status: 'completed',
        txHash: a.txHash,
      });
    }

    for (const s of sessions) {
      items.push({
        id: `session-${s.id}`,
        category: 'system',
        icon: 'system',
        description: 'Signed in',
        timestamp: s.createdAt.toISOString(),
        status: 'info',
        txHash: null,
      });
    }

    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return items.slice(0, limit);
  }
}
