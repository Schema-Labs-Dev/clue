import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ChainService } from '../chain/chain.service';
import { KycService } from '../kyc/kyc.service';
import * as crypto from 'crypto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chain: ChainService,
    private readonly kyc: KycService,
  ) {}

  // ─── Auth ───────────────────────────────────────────────────────────

  async login(email: string, password: string) {
    const user = await this.prisma.user.findFirst({
      where: { primaryEmail: email, role: 'ADMIN' },
    });

    if (!user || !user.adminPassword) {
      return null;
    }

    const hash = crypto.createHash('sha256').update(password).digest('hex');
    if (hash !== user.adminPassword) {
      return null;
    }

    const token = Buffer.from(`${user.id}:${hash.slice(0, 16)}`).toString('base64');
    return { token, user: { id: user.id, email: user.primaryEmail, name: user.displayName } };
  }

  // ─── Stats ──────────────────────────────────────────────────────────

  async getStats() {
    const [totalUsers, activeAssets, pendingAssets, purchases, claims] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.asset.count({ where: { status: 'ACTIVE' } }),
      this.prisma.asset.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.purchase.aggregate({ _sum: { pricePerShare: true, shares: true } }),
      this.prisma.dividendClaim.aggregate({ _sum: { amount: true } }),
    ]);

    // Calculate total value locked from purchases
    const allPurchases = await this.prisma.purchase.findMany({
      select: { shares: true, pricePerShare: true },
    });
    const totalValueLocked = allPurchases.reduce(
      (sum, p) => sum + p.shares * p.pricePerShare, 0,
    );

    return {
      totalUsers,
      activeAssets,
      pendingAssets,
      totalValueLocked,
      totalPayouts: claims._sum?.amount ?? 0,
    };
  }

  // ─── Users ──────────────────────────────────────────────────────────

  async listUsers(params: { search?: string; status?: string; page?: number; limit?: number }) {
    const { search, status, page = 1, limit = 20 } = params;
    const where: any = {};

    if (status && status !== 'all') {
      where.status = status.toUpperCase();
    }

    if (search) {
      where.OR = [
        { displayName: { contains: search, mode: 'insensitive' } },
        { primaryEmail: { contains: search, mode: 'insensitive' } },
        { wallets: { some: { address: { contains: search, mode: 'insensitive' } } } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        include: { wallets: true, _count: { select: { assets: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      users: users.map((u) => ({
        id: u.id,
        name: u.displayName ?? 'Unknown',
        email: u.primaryEmail ?? '',
        wallet: u.wallets[0]?.address ?? '',
        status: u.status,
        role: u.role,
        assetsOwned: u._count.assets,
        joinedDate: u.createdAt.toISOString(),
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  async getUserDetail(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        wallets: true,
        assets: true,
        authSessions: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!user) return null;

    // Get purchases for this user's wallets
    const addresses = user.wallets.map((w) => w.address.toLowerCase());
    const [purchases, claims] = await Promise.all([
      this.prisma.purchase.findMany({
        where: { buyerAddress: { in: addresses } },
        include: { asset: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.dividendClaim.findMany({
        where: { holderAddress: { in: addresses } },
        include: { asset: true },
        orderBy: { claimedAt: 'desc' },
      }),
    ]);

    const totalInvested = purchases.reduce((s, p) => s + p.shares * p.pricePerShare, 0);
    const totalYield = claims.reduce((s, c) => s + c.amount, 0);

    return {
      id: user.id,
      name: user.displayName ?? 'Unknown',
      email: user.primaryEmail ?? '',
      wallets: user.wallets.map((w) => ({ address: w.address, type: w.walletType, chainId: w.chainId })),
      status: user.status,
      role: user.role,
      joinedDate: user.createdAt.toISOString(),
      assetsCreated: user.assets.length,
      totalInvested,
      totalYield,
      totalTransactions: purchases.length + claims.length,
      purchases: purchases.map((p) => ({
        id: p.id,
        assetName: p.asset?.name ?? p.tokenId,
        shares: p.shares,
        pricePerShare: p.pricePerShare,
        total: p.shares * p.pricePerShare,
        date: p.createdAt.toISOString(),
        txHash: p.txHash,
      })),
      claims: claims.map((c) => ({
        id: c.id,
        assetName: c.asset?.name ?? c.tokenId,
        amount: c.amount,
        date: c.claimedAt.toISOString(),
        txHash: c.txHash,
      })),
      sessions: user.authSessions.map((s) => ({
        id: s.id,
        date: s.createdAt.toISOString(),
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
      })),
    };
  }

  async suspendUser(id: string) {
    return this.prisma.user.update({ where: { id }, data: { status: 'SUSPENDED' } });
  }

  async activateUser(id: string) {
    return this.prisma.user.update({ where: { id }, data: { status: 'ACTIVE' } });
  }

  // ─── Assets ─────────────────────────────────────────────────────────

  async listAssets(params: { search?: string; type?: string; status?: string }) {
    const { search, type, status } = params;
    const where: any = {};

    if (status && status !== 'all') {
      where.status = status.toUpperCase() === 'PENDING' ? 'PENDING_REVIEW' : status.toUpperCase();
    }
    if (type && type !== 'all') {
      where.assetType = type;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { tokenId: { contains: search } },
      ];
    }

    return this.prisma.asset.findMany({
      where,
      include: { creator: { select: { displayName: true, primaryEmail: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAssetDetail(tokenId: string) {
    const asset = await this.prisma.asset.findUnique({
      where: { tokenId },
      include: {
        creator: { select: { id: true, displayName: true, primaryEmail: true } },
        purchases: { include: { asset: true }, orderBy: { createdAt: 'desc' }, take: 20 },
        dividendClaims: { orderBy: { claimedAt: 'desc' }, take: 20 },
        secondaryListings: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    return asset;
  }

  async approveAsset(tokenId: string) {
    return this.prisma.asset.update({
      where: { tokenId },
      data: { status: 'ACTIVE' },
    });
  }

  async suspendAsset(tokenId: string) {
    return this.prisma.asset.update({
      where: { tokenId },
      data: { status: 'INACTIVE' },
    });
  }

  // ─── Transactions ───────────────────────────────────────────────────

  async listTransactions(params: { search?: string; type?: string; page?: number; limit?: number }) {
    const { search, type, page = 1, limit = 20 } = params;

    const purchaseWhere: any = {};
    const claimWhere: any = {};

    if (search) {
      purchaseWhere.OR = [
        { buyerAddress: { contains: search, mode: 'insensitive' } },
        { txHash: { contains: search, mode: 'insensitive' } },
        { asset: { name: { contains: search, mode: 'insensitive' } } },
      ];
      claimWhere.OR = [
        { holderAddress: { contains: search, mode: 'insensitive' } },
        { txHash: { contains: search, mode: 'insensitive' } },
        { asset: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const showBuy = !type || type === 'all' || type === 'buy';
    const showPayout = !type || type === 'all' || type === 'payout';

    const [purchases, claims] = await Promise.all([
      showBuy
        ? this.prisma.purchase.findMany({
            where: purchaseWhere,
            include: { asset: true },
            orderBy: { createdAt: 'desc' },
            take: limit,
          })
        : [],
      showPayout
        ? this.prisma.dividendClaim.findMany({
            where: claimWhere,
            include: { asset: true },
            orderBy: { claimedAt: 'desc' },
            take: limit,
          })
        : [],
    ]);

    const items = [
      ...purchases.map((p) => ({
        id: p.id,
        type: 'buy' as const,
        user: p.buyerAddress,
        assetName: p.asset?.name ?? p.tokenId,
        tokenId: p.tokenId,
        shares: p.shares,
        amount: p.shares * p.pricePerShare,
        date: p.createdAt.toISOString(),
        status: 'completed',
        txHash: p.txHash,
      })),
      ...claims.map((c) => ({
        id: c.id,
        type: 'payout' as const,
        user: c.holderAddress,
        assetName: c.asset?.name ?? c.tokenId,
        tokenId: c.tokenId,
        shares: 0,
        amount: c.amount,
        date: c.claimedAt.toISOString(),
        status: 'completed',
        txHash: c.txHash,
      })),
    ];

    items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return items.slice(0, limit);
  }

  // ─── Payouts ────────────────────────────────────────────────────────

  async listPayouts() {
    // Group dividend claims by tokenId
    const claims = await this.prisma.dividendClaim.findMany({
      include: { asset: true },
      orderBy: { claimedAt: 'desc' },
    });

    const byAsset = new Map<string, typeof claims>();
    for (const c of claims) {
      if (!byAsset.has(c.tokenId)) byAsset.set(c.tokenId, []);
      byAsset.get(c.tokenId)!.push(c);
    }

    return Array.from(byAsset.entries()).map(([tokenId, records]) => ({
      tokenId,
      assetName: records[0].asset?.name ?? tokenId,
      totalAmount: records.reduce((s, r) => s + r.amount, 0),
      recipients: new Set(records.map((r) => r.holderAddress)).size,
      latestDate: records[0].claimedAt.toISOString(),
      status: 'distributed',
    }));
  }

  // ─── Marketplace ────────────────────────────────────────────────────

  async listMarketplace() {
    const [listings, totalVolume] = await Promise.all([
      this.prisma.secondaryListing.findMany({
        include: { asset: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.purchase.aggregate({
        where: { source: 'SECONDARY' },
        _sum: { pricePerShare: true, shares: true },
      }),
    ]);

    return {
      listings: listings.map((l) => ({
        id: l.id,
        onChainId: l.onChainId,
        assetName: l.asset?.name ?? l.tokenId,
        tokenId: l.tokenId,
        seller: l.sellerAddress,
        shares: l.totalShares,
        remaining: l.remaining,
        pricePerShare: l.pricePerShare,
        totalValue: l.totalShares * l.pricePerShare,
        status: l.status,
        date: l.createdAt.toISOString(),
        txHash: l.txHash,
      })),
      stats: {
        activeListings: listings.filter((l) => l.status === 'ACTIVE').length,
        totalListings: listings.length,
      },
    };
  }
}
