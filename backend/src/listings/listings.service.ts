import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ListingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: {
    onChainId: string;
    tokenId: string;
    sellerAddress: string;
    shares: number;
    pricePerShare: number;
    txHash?: string;
  }) {
    return this.prisma.secondaryListing.create({
      data: {
        onChainId: dto.onChainId,
        tokenId: dto.tokenId,
        sellerAddress: dto.sellerAddress.toLowerCase(),
        totalShares: dto.shares,
        remaining: dto.shares,
        pricePerShare: dto.pricePerShare,
        txHash: dto.txHash,
      },
      include: { asset: true },
    });
  }

  async listActive() {
    return this.prisma.secondaryListing.findMany({
      where: { status: 'ACTIVE' },
      include: { asset: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(id: string) {
    return this.prisma.secondaryListing.findUnique({
      where: { id },
      include: { asset: true },
    });
  }

  async recordBuy(id: string, sharesBought: number) {
    const listing = await this.prisma.secondaryListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Listing not found');
    const newRemaining = listing.remaining - sharesBought;
    return this.prisma.secondaryListing.update({
      where: { id },
      data: {
        remaining: newRemaining,
        status: newRemaining <= 0 ? 'SOLD' : 'ACTIVE',
      },
      include: { asset: true },
    });
  }

  async cancel(id: string, sellerAddress: string) {
    const listing = await this.prisma.secondaryListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Listing not found');
    if (listing.sellerAddress !== sellerAddress.toLowerCase()) throw new ForbiddenException('Not your listing');
    return this.prisma.secondaryListing.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }
}
