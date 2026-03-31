import {
  Controller, Get, Post, Delete, Body, Param, UseGuards, Request,
} from '@nestjs/common';
import { IsString, IsNumber, Min, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { ListingsService } from './listings.service';
import { EventsGateway } from '../events/events.gateway';
import { AppAuthGuard } from '../common/guards/app-auth.guard';
import { PortfolioService } from '../portfolio/portfolio.service';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';
import { randomUUID } from 'crypto';

class CreateListingDto {
  @IsString() onChainId!: string;
  @IsString() tokenId!: string;
  @IsString() sellerAddress!: string;
  @IsNumber() @Min(1) @Type(() => Number) shares!: number;
  @IsNumber() @Type(() => Number) pricePerShare!: number;
  @IsOptional() @IsString() txHash?: string;
}

class RecordBuyDto {
  @IsString() buyerAddress!: string;
  @IsNumber() @Min(1) @Type(() => Number) shares!: number;
  @IsOptional() @IsString() txHash?: string;
}

class CancelListingDto {
  @IsString() sellerAddress!: string;
}

@Controller('listings')
export class ListingsController {
  constructor(
    private readonly listings: ListingsService,
    private readonly events: EventsGateway,
    private readonly portfolio: PortfolioService,
  ) {}

  @Get()
  async listActive() {
    return this.listings.listActive();
  }

  @Post()
  @UseGuards(AppAuthGuard)
  async create(@Body() dto: CreateListingDto) {
    return this.listings.create(dto);
  }

  @Post(':id/buy')
  async recordBuy(@Param('id') id: string, @Body() dto: RecordBuyDto) {
    const updated = await this.listings.recordBuy(id, dto.shares);
    this.events.emitActivity({
      id: randomUUID(),
      type: 'buy',
      user: `${dto.buyerAddress.slice(0, 6)}...${dto.buyerAddress.slice(-4)}`,
      assetId: updated.tokenId,
      assetName: updated.asset?.name ?? updated.tokenId,
      shares: dto.shares,
      price: updated.pricePerShare,
      txHash: dto.txHash ?? '',
      timestamp: new Date().toISOString(),
    });
    await this.portfolio.recordPurchase({
      tokenId: updated.tokenId,
      buyerAddress: dto.buyerAddress,
      shares: dto.shares,
      pricePerShare: updated.pricePerShare,
      source: 'SECONDARY',
      txHash: dto.txHash,
    });
    return { ok: true };
  }

  @Delete(':id')
  @UseGuards(AppAuthGuard)
  async cancel(
    @Param('id') id: string,
    @Body() dto: CancelListingDto,
    @Request() _req: AuthenticatedRequest,
  ) {
    return this.listings.cancel(id, dto.sellerAddress);
  }
}
