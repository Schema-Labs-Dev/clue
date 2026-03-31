import { Controller, Get, Post, Body, Request, UseGuards } from '@nestjs/common';
import { IsString, IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { PortfolioService } from './portfolio.service';
import { AppAuthGuard } from '../common/guards/app-auth.guard';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';

class RecordClaimDto {
  @IsString() tokenId!: string;
  @IsString() holderAddress!: string;
  @IsNumber() @Type(() => Number) amount!: number;
  @IsOptional() @IsString() txHash?: string;
}

@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly portfolio: PortfolioService) {}

  @Get('holdings')
  @UseGuards(AppAuthGuard)
  async holdings(@Request() req: AuthenticatedRequest) {
    const addresses = req.authSession!.user.wallets.map((w) => w.address);
    return this.portfolio.getHoldings(addresses);
  }

  @Get('payouts')
  @UseGuards(AppAuthGuard)
  async payouts(@Request() req: AuthenticatedRequest) {
    const addresses = req.authSession!.user.wallets.map((w) => w.address);
    return this.portfolio.getPayouts(addresses);
  }

  @Get('transactions')
  @UseGuards(AppAuthGuard)
  async transactions(@Request() req: AuthenticatedRequest) {
    const addresses = req.authSession!.user.wallets.map((w) => w.address);
    return this.portfolio.getTransactions(addresses);
  }

  @Get('activity')
  @UseGuards(AppAuthGuard)
  async activity(@Request() req: AuthenticatedRequest) {
    const userId = req.authSession!.user.id;
    const addresses = req.authSession!.user.wallets.map((w) => w.address);
    return this.portfolio.getActivity(userId, addresses);
  }

  @Post('claim')
  async recordClaim(@Body() dto: RecordClaimDto) {
    return this.portfolio.recordClaim(dto);
  }
}
