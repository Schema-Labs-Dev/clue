import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SaveAssetDto } from './dto/save-asset.dto';

@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async save(userId: string, dto: SaveAssetDto) {
    this.logger.log(`Saving asset tokenId=${dto.tokenId} for user=${userId}`);

    const asset = await this.prisma.asset.upsert({
      where: { tokenId: dto.tokenId },
      update: {
        txHash: dto.txHash,
      },
      create: {
        tokenId: dto.tokenId,
        name: dto.name,
        assetType: dto.assetType,
        location: dto.location,
        description: dto.description,
        totalValuation: dto.totalValuation,
        totalShares: dto.totalShares,
        sharesToSell: dto.sharesToSell,
        pricePerShare: dto.pricePerShare,
        kycRequired: dto.kycRequired ?? false,
        imageUrl: dto.imageUrl,
        documents: (dto.documents ?? []) as unknown as Prisma.InputJsonValue,
        txHash: dto.txHash,
        status: 'PENDING_REVIEW',
        creatorId: userId,
      },
    });

    return asset;
  }

  async listAll() {
    return this.prisma.asset.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listByCreator(userId: string) {
    return this.prisma.asset.findMany({
      where: { creatorId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(tokenId: string) {
    return this.prisma.asset.findUnique({ where: { tokenId } });
  }

  async decrementShares(tokenId: string, shares: number) {
    return this.prisma.asset.update({
      where: { tokenId },
      data: { sharesToSell: { decrement: shares } },
    });
  }

  async update(tokenId: string, creatorId: string, dto: { imageUrl?: string; pricePerShare?: number }) {
    const asset = await this.prisma.asset.findUnique({ where: { tokenId } });
    if (!asset || asset.creatorId !== creatorId) {
      throw new Error('Not authorized');
    }
    const data: Record<string, unknown> = {};
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl;
    if (dto.pricePerShare !== undefined) data.pricePerShare = dto.pricePerShare;
    return this.prisma.asset.update({ where: { tokenId }, data });
  }
}
