import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { PrivyService } from '../../privy/privy.service';

@Injectable()
export class SyncGuard implements CanActivate {
  constructor(private readonly privyService: PrivyService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const accessToken = this.extractAccessToken(request);

    if (!accessToken) {
      throw new UnauthorizedException('Missing bearer access token.');
    }

    try {
      request.privyAuth = await this.privyService.verifyAccessToken(accessToken);
    } catch {
      throw new UnauthorizedException('Invalid or expired bearer access token.');
    }

    return true;
  }

  private extractAccessToken(request: AuthenticatedRequest): string | null {
    const authorization = request.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      return null;
    }

    return authorization.slice('Bearer '.length).trim();
  }
}
