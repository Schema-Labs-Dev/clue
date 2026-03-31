import type { Request } from 'express';
import type { VerifyAccessTokenResponse } from '@privy-io/node';
import type { AppSessionRecord } from '../../users/users.service';

export interface AuthenticatedRequest extends Request {
  privyAuth?: VerifyAccessTokenResponse;
  authSession?: AppSessionRecord;
}
