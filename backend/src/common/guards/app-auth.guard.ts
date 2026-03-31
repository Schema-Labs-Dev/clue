import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { PrivyService } from '../../privy/privy.service';
import { UsersService } from '../../users/users.service';

@Injectable()
export class AppAuthGuard implements CanActivate {
  constructor(
    private readonly privyService: PrivyService,
    private readonly usersService: UsersService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const accessToken = this.extractAccessToken(request);

    if (!accessToken) {
      throw new UnauthorizedException('Missing bearer access token.');
    }

    let verifiedToken;

    try {
      verifiedToken = await this.privyService.verifyAccessToken(accessToken);
    } catch {
      throw new UnauthorizedException('Invalid or expired bearer access token.');
    }

    const session = await this.usersService.getActiveSession(
      verifiedToken.session_id
    );

    if (!session) {
      throw new UnauthorizedException('No active local session was found.');
    }

    if (session.user.privyDid !== verifiedToken.user_id) {
      throw new UnauthorizedException('Privy token user does not match session user.');
    }

    request.privyAuth = verifiedToken;
    request.authSession = session;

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
