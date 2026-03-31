import { Controller, Post, Get, Param, Body, Request, UseGuards, Logger } from '@nestjs/common';
import { KycService } from './kyc.service';
import { AppAuthGuard } from '../common/guards/app-auth.guard';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';

@Controller('kyc')
export class KycController {
  private readonly logger = new Logger(KycController.name);

  constructor(private readonly kyc: KycService) {}

  /**
   * Dev-only: instantly grant BASIC KYC to the authenticated user's primary wallet.
   * Replace with real Didit webhook in production.
   */
  @Post('dev-verify')
  @UseGuards(AppAuthGuard)
  async devVerify(@Request() req: AuthenticatedRequest) {
    const wallets = req.authSession!.user.wallets;
    const wallet = wallets.find((w) => w.isPrimary) ?? wallets[0];

    if (!wallet) {
      return { success: false, error: 'No wallet linked to your account' };
    }

    const result = await this.kyc.verifyUser(wallet.address, 'dev-bypass');
    return { success: true, ...result };
  }

  /**
   * Called by our Next.js webhook handler when Didit approves a user.
   * Flow: Didit webhook → /api/kyc/webhook (Next.js) → this endpoint → on-chain write
   */
  @Post('didit-approved')
  async diditApproved(
    @Body() body: { walletAddress: string; sessionId: string; decision?: any },
  ) {
    this.logger.log(`Didit approval received for ${body.walletAddress} (session: ${body.sessionId})`);

    if (!body.walletAddress) {
      return { success: false, error: 'walletAddress is required' };
    }

    // Extract AML/PEP results from Didit decision if available
    let sanctionsCleared = true;
    let pepCleared = true;

    if (body.decision?.aml_screenings?.length) {
      const aml = body.decision.aml_screenings[0];
      sanctionsCleared = aml.status === 'Clear' || aml.total_hits === 0;
      // PEP is included in AML hits — if any PEP hits, flag it
      const pepHits = aml.hits?.filter((h: any) => h.entity_type === 'pep') ?? [];
      pepCleared = pepHits.length === 0;
    }

    if (!sanctionsCleared) {
      this.logger.warn(`Sanctions check FAILED for ${body.walletAddress}`);
      return { success: false, error: 'Sanctions screening did not clear' };
    }

    try {
      const result = await this.kyc.verifyUser(
        body.walletAddress,
        body.sessionId,
        sanctionsCleared,
        pepCleared,
      );
      return { success: true, ...result };
    } catch (err) {
      this.logger.error(`On-chain KYC write failed for ${body.walletAddress}:`, err);
      return { success: false, error: 'On-chain verification failed' };
    }
  }

  /**
   * Check on-chain KYC status for any wallet address.
   */
  @Get('status/:address')
  async status(@Param('address') address: string) {
    const verified = await this.kyc.isVerified(address);
    return { address, verified };
  }
}
