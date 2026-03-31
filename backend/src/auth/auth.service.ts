import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { VerifyAccessTokenResponse } from '@privy-io/node';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';
import { PrivyService } from '../privy/privy.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly privyService: PrivyService,
    private readonly usersService: UsersService
  ) {}

  async syncUser(request: AuthenticatedRequest, identityToken: string) {
    const verifiedToken = request.privyAuth;

    if (!verifiedToken) {
      throw new UnauthorizedException('Missing verified Privy access token.');
    }

    const privyUser = await this.privyService.verifyIdentityToken(identityToken);

    if (privyUser.id !== verifiedToken.user_id) {
      throw new UnauthorizedException('Identity token does not match access token user.');
    }

    const { user, isNewUser } = await this.usersService.syncPrivyUser({
      privyUser,
      session: this.buildSessionPayload(
        verifiedToken,
        identityToken,
        request
      ),
    });

    return {
      user: this.usersService.presentUser(user),
      isNewUser,
    };
  }

  async getMe(request: AuthenticatedRequest) {
    const session = request.authSession;

    if (!session) {
      throw new UnauthorizedException('No authenticated session was found.');
    }

    return {
      user: this.usersService.presentUser(session.user),
    };
  }

  async logout(request: AuthenticatedRequest) {
    const session = request.authSession;

    if (!session) {
      throw new UnauthorizedException('No authenticated session was found.');
    }

    await this.usersService.revokeSession(session.privySessionId);
    return { success: true };
  }

  private buildSessionPayload(
    verifiedToken: VerifyAccessTokenResponse,
    identityToken: string,
    request: AuthenticatedRequest
  ) {
    return {
      sessionId: verifiedToken.session_id,
      accessTokenIssuedAt: this.fromUnixSeconds(verifiedToken.issued_at),
      accessTokenExpiresAt: this.fromUnixSeconds(verifiedToken.expiration),
      identityTokenExpiresAt: this.getIdentityTokenExpiry(identityToken),
      ipAddress: this.getIpAddress(request),
      userAgent: request.headers['user-agent'] ?? null,
    };
  }

  private fromUnixSeconds(value: number | null | undefined): Date | null {
    if (!value) {
      return null;
    }

    return new Date(value * 1000);
  }

  private getIpAddress(request: AuthenticatedRequest): string | null {
    const forwardedFor = request.headers['x-forwarded-for'];

    if (typeof forwardedFor === 'string' && forwardedFor.length > 0) {
      return forwardedFor.split(',')[0]?.trim() ?? null;
    }

    return request.ip ?? null;
  }

  private getIdentityTokenExpiry(identityToken: string): Date | null {
    try {
      const [, payload] = identityToken.split('.');

      if (!payload) {
        return null;
      }

      const parsedPayload = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8')
      ) as { exp?: number };

      if (!parsedPayload.exp) {
        return null;
      }

      return new Date(parsedPayload.exp * 1000);
    } catch {
      return null;
    }
  }
}
