import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PrivyClient,
  type User as PrivyUser,
  type VerifyAccessTokenResponse,
} from '@privy-io/node';

@Injectable()
export class PrivyService {
  private client: PrivyClient | null = null;

  constructor(private readonly configService: ConfigService) {}

  verifyAccessToken(accessToken: string): Promise<VerifyAccessTokenResponse> {
    return this.getClient().utils().auth().verifyAccessToken(accessToken);
  }

  verifyIdentityToken(identityToken: string): Promise<PrivyUser> {
    return this.getClient().users().get({ id_token: identityToken });
  }

  private getClient(): PrivyClient {
    if (this.client) {
      return this.client;
    }

    const appId = this.configService.get<string>('PRIVY_APP_ID');
    const appSecret = this.configService.get<string>('PRIVY_APP_SECRET');

    if (!appId || !appSecret) {
      throw new ServiceUnavailableException(
        'Privy credentials are missing. Set PRIVY_APP_ID and PRIVY_APP_SECRET in backend/.env before using auth endpoints.'
      );
    }

    this.client = new PrivyClient({
      appId,
      appSecret,
    });

    return this.client;
  }
}
