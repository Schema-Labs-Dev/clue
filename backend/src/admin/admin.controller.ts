import {
  Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Request, Logger, HttpCode,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminAuthGuard } from './admin-auth.guard';

@Controller('admin')
export class AdminController {
  private readonly logger = new Logger(AdminController.name);

  constructor(private readonly admin: AdminService) {}

  // ─── Auth (no guard) ────────────────────────────────────────────────

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: { email: string; password: string }) {
    const result = await this.admin.login(body.email, body.password);
    if (!result) {
      return { success: false, error: 'Invalid credentials' };
    }
    return { success: true, ...result };
  }

  // ─── Stats ──────────────────────────────────────────────────────────

  @Get('stats')
  @UseGuards(AdminAuthGuard)
  async stats() {
    return this.admin.getStats();
  }

  // ─── Users ──────────────────────────────────────────────────────────

  @Get('users')
  @UseGuards(AdminAuthGuard)
  async users(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.admin.listUsers({
      search,
      status,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
  }

  @Get('users/:id')
  @UseGuards(AdminAuthGuard)
  async userDetail(@Param('id') id: string) {
    return this.admin.getUserDetail(id);
  }

  @Post('users/:id/suspend')
  @UseGuards(AdminAuthGuard)
  async suspendUser(@Param('id') id: string) {
    await this.admin.suspendUser(id);
    return { success: true };
  }

  @Post('users/:id/activate')
  @UseGuards(AdminAuthGuard)
  async activateUser(@Param('id') id: string) {
    await this.admin.activateUser(id);
    return { success: true };
  }

  // ─── Assets ─────────────────────────────────────────────────────────

  @Get('assets')
  @UseGuards(AdminAuthGuard)
  async assets(
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ) {
    return this.admin.listAssets({ search, type, status });
  }

  @Get('assets/:tokenId')
  @UseGuards(AdminAuthGuard)
  async assetDetail(@Param('tokenId') tokenId: string) {
    return this.admin.getAssetDetail(tokenId);
  }

  @Post('assets/:tokenId/approve')
  @UseGuards(AdminAuthGuard)
  async approveAsset(@Param('tokenId') tokenId: string) {
    await this.admin.approveAsset(tokenId);
    this.logger.log(`Asset ${tokenId} approved`);
    return { success: true };
  }

  @Post('assets/:tokenId/suspend')
  @UseGuards(AdminAuthGuard)
  async suspendAsset(@Param('tokenId') tokenId: string) {
    await this.admin.suspendAsset(tokenId);
    this.logger.log(`Asset ${tokenId} suspended`);
    return { success: true };
  }

  // ─── Transactions ───────────────────────────────────────────────────

  @Get('transactions')
  @UseGuards(AdminAuthGuard)
  async transactions(
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.admin.listTransactions({
      search,
      type,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 30,
    });
  }

  // ─── Payouts ────────────────────────────────────────────────────────

  @Get('payouts')
  @UseGuards(AdminAuthGuard)
  async payouts() {
    return this.admin.listPayouts();
  }

  // ─── Marketplace ────────────────────────────────────────────────────

  @Get('marketplace')
  @UseGuards(AdminAuthGuard)
  async marketplace() {
    return this.admin.listMarketplace();
  }
}
