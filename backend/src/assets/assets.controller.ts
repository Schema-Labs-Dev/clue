import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Request,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsString, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { AssetsService } from './assets.service';
import { SaveAssetDto } from './dto/save-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';
import { AppAuthGuard } from '../common/guards/app-auth.guard';
import { StorageService } from '../storage/storage.service';
import { EventsGateway } from '../events/events.gateway';
import { PortfolioService } from '../portfolio/portfolio.service';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';
import { randomUUID } from 'crypto';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

class RecordBuyDto {
  @IsString()
  buyerAddress!: string;

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  shares!: number;

  @IsNumber()
  @Type(() => Number)
  pricePerShare!: number;

  @IsString()
  txHash!: string;
}

@Controller('assets')
export class AssetsController {
  constructor(
    private readonly assets: AssetsService,
    private readonly storage: StorageService,
    private readonly events: EventsGateway,
    private readonly portfolio: PortfolioService,
  ) {}

  /** All active assets — public, used by marketplace */
  @Get()
  async listAll() {
    return this.assets.listAll();
  }

  /** Upload a supporting document → returns { url, name, mimeType, rootHash } */
  @Post('upload-document')
  @UseGuards(AppAuthGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async uploadDocument(@UploadedFile() file: any) {
    if (!file) throw new BadRequestException('No file provided');
    const { url, rootHash } = await this.storage.uploadDocument(file.buffer, file.originalname, file.mimetype);
    return { url, name: file.originalname, mimeType: file.mimetype, rootHash };
  }

  /** Upload asset cover image → returns { url } */
  @Post('upload-image')
  @UseGuards(AppAuthGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BYTES } }))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async uploadImage(@UploadedFile() file: any) {
    if (!file) throw new BadRequestException('No file provided');
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, WebP or GIF allowed');
    }
    const url = await this.storage.uploadImage(file.buffer, file.originalname, file.mimetype);
    return { url };
  }

  /** Called by frontend after createAsset() tx is confirmed on-chain */
  @Post()
  @UseGuards(AppAuthGuard)
  async save(@Request() req: AuthenticatedRequest, @Body() dto: SaveAssetDto) {
    const userId = req.authSession!.user.id;
    const asset = await this.assets.save(userId, dto);
    return { success: true, asset };
  }

  @Get('mine')
  @UseGuards(AppAuthGuard)
  async mine(@Request() req: AuthenticatedRequest) {
    const userId = req.authSession!.user.id;
    return this.assets.listByCreator(userId);
  }

  /** Record a confirmed primary share purchase and broadcast via WebSocket */
  @Post(':tokenId/buy')
  async recordBuy(@Param('tokenId') tokenId: string, @Body() dto: RecordBuyDto) {
    const [asset] = await Promise.all([
      this.assets.getById(tokenId),
      this.assets.decrementShares(tokenId, dto.shares),
    ]);
    this.events.emitActivity({
      id: randomUUID(),
      type: 'buy',
      user: `${dto.buyerAddress.slice(0, 6)}...${dto.buyerAddress.slice(-4)}`,
      assetId: tokenId,
      assetName: asset?.name ?? tokenId,
      shares: dto.shares,
      price: dto.pricePerShare,
      txHash: dto.txHash,
      timestamp: new Date().toISOString(),
    });
    await this.portfolio.recordPurchase({
      tokenId,
      buyerAddress: dto.buyerAddress,
      shares: dto.shares,
      pricePerShare: dto.pricePerShare,
      source: 'PRIMARY',
      txHash: dto.txHash,
    });
    return { ok: true };
  }

  @Patch(':tokenId')
  @UseGuards(AppAuthGuard)
  async update(
    @Request() req: AuthenticatedRequest,
    @Param('tokenId') tokenId: string,
    @Body() dto: UpdateAssetDto,
  ) {
    const userId = req.authSession!.user.id;
    return this.assets.update(tokenId, userId, dto);
  }

  @Get(':tokenId')
  async getOne(@Param('tokenId') tokenId: string) {
    return this.assets.getById(tokenId);
  }
}
