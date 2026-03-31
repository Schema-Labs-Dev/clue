import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';
import { AppAuthGuard } from '../common/guards/app-auth.guard';
import { SyncGuard } from '../common/guards/sync.guard';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sync')
  @UseGuards(SyncGuard)
  async sync(
    @Req() request: AuthenticatedRequest,
    @Headers('privy-id-token') identityToken?: string
  ) {
    if (!identityToken) {
      throw new BadRequestException('Missing privy-id-token header.');
    }

    return this.authService.syncUser(request, identityToken);
  }

  @Get('me')
  @UseGuards(AppAuthGuard)
  async me(@Req() request: AuthenticatedRequest) {
    return this.authService.getMe(request);
  }

  @Post('logout')
  @UseGuards(AppAuthGuard)
  async logout(@Req() request: AuthenticatedRequest) {
    return this.authService.logout(request);
  }
}
