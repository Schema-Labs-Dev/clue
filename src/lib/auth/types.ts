export type AuthStatus =
  | 'loading'
  | 'anonymous'
  | 'syncing'
  | 'authenticated'
  | 'error';

export interface AuthLinkedIdentity {
  id: string;
  type: 'EMAIL' | 'GOOGLE' | 'WALLET';
  provider: string;
  value: string;
  isVerified: boolean;
  isPrimary: boolean;
}

export interface AuthWallet {
  id: string;
  address: string;
  walletType: 'EMBEDDED' | 'EXTERNAL';
  chainId: number;
  chainType: string;
  isPrimary: boolean;
  privyWalletId: string | null;
}

export interface AppUser {
  id: string;
  privyDid: string;
  displayName: string | null;
  primaryEmail: string | null;
  avatarUrl: string | null;
  role: string;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  primaryWallet: AuthWallet | null;
  wallets: AuthWallet[];
  linkedIdentities: AuthLinkedIdentity[];
}

export interface AuthSyncResponse {
  user: AppUser;
  isNewUser: boolean;
}

export interface AuthMeResponse {
  user: AppUser;
}
