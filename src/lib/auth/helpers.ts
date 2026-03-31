import type {
  User as PrivyUser,
  WalletWithMetadata,
} from '@privy-io/react-auth';
import type {ReadonlyURLSearchParams} from 'next/navigation';
import type {AppUser, AuthWallet} from './types';
import {DEFAULT_AUTH_REDIRECT} from './constants';

export function normalizeNextPath(pathname: string | null | undefined): string {
  if (!pathname || !pathname.startsWith('/')) {
    return DEFAULT_AUTH_REDIRECT;
  }

  if (pathname.startsWith('//')) {
    return DEFAULT_AUTH_REDIRECT;
  }

  return pathname;
}

export function getAuthRedirectPath(
  searchParams: Pick<ReadonlyURLSearchParams, 'get'> | null
): string {
  return normalizeNextPath(searchParams?.get('next'));
}

export function buildLoginHref(next?: string): string {
  return `/login?next=${encodeURIComponent(
    normalizeNextPath(next ?? DEFAULT_AUTH_REDIRECT)
  )}`;
}

export function buildRegisterHref(next?: string): string {
  return `/register?next=${encodeURIComponent(
    normalizeNextPath(next ?? DEFAULT_AUTH_REDIRECT)
  )}`;
}

export function isEmbeddedEthereumWallet(
  wallet: WalletWithMetadata | undefined
): wallet is WalletWithMetadata {
  return Boolean(
    wallet &&
      wallet.type === 'wallet' &&
      wallet.chainType === 'ethereum' &&
      (wallet.walletClientType === 'privy' ||
        wallet.walletClientType === 'privy-v2' ||
        wallet.connectorType === 'embedded')
  );
}

export function getPrivyEmbeddedEthereumWallet(
  user: PrivyUser | null
): WalletWithMetadata | null {
  const wallet = user?.linkedAccounts.find(
    (account): account is WalletWithMetadata =>
      account.type === 'wallet' && isEmbeddedEthereumWallet(account)
  );

  return wallet ?? null;
}

export function getPrivySyncFingerprint(user: PrivyUser | null): string {
  if (!user) {
    return 'anonymous';
  }

  const linkedAccounts = [...user.linkedAccounts]
    .map((account) => {
      switch (account.type) {
        case 'wallet':
          return [
            account.type,
            account.address.toLowerCase(),
            account.walletClientType ?? 'unknown',
            account.connectorType ?? 'unknown',
            account.chainType,
            account.walletIndex ?? 'na',
          ].join(':');
        case 'email':
          return `${account.type}:${account.address.toLowerCase()}`;
        case 'google_oauth':
          return `${account.type}:${account.subject}`;
        default:
          return `${account.type}:present`;
      }
    })
    .sort()
    .join('|');

  return `${user.id}:${linkedAccounts}`;
}

export function getPrimaryWallet(user: AppUser | null): AuthWallet | null {
  return user?.primaryWallet ?? user?.wallets[0] ?? null;
}

export function getUserDisplayName(user: AppUser | null): string {
  if (!user) {
    return 'Your account';
  }

  if (user.displayName?.trim()) {
    return user.displayName.trim();
  }

  if (user.primaryEmail) {
    return user.primaryEmail;
  }

  return user.primaryWallet
    ? truncateAddress(user.primaryWallet.address)
    : 'Your account';
}

export function getUserInitials(user: AppUser | null): string {
  const source = getUserDisplayName(user);
  const words = source
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .split(' ')
    .filter(Boolean);

  if (words.length === 0) {
    return 'CL';
  }

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

export function truncateAddress(address: string): string {
  if (address.length <= 10) {
    return address;
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

const FRIENDLY_ERRORS: Record<string, string> = {
  exited_auth_flow: '',
  user_rejected_request: 'You declined the wallet connection. Try again when ready.',
  wallet_not_found: 'No wallet detected. Please install MetaMask or another Web3 wallet.',
  chain_not_configured: 'BNB Chain is not configured in your wallet. Please add it and try again.',
  already_connected: '',
  popup_blocked: 'Your browser blocked the popup. Please allow popups for this site.',
  internal_server_error: 'The server encountered an error processing your sign-in. Please try again in a moment.',
  failed_to_fetch: 'Could not reach the server. Please check your connection.',
  identity_token: 'Session setup incomplete. Please try signing in again.',
  access_token: 'Session could not be established. Please try again.',
  unauthorized: 'Your session has expired. Please sign in again.',
};

export function parseAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const key = raw.trim().toLowerCase().replace(/\s+/g, '_');

  for (const [pattern, message] of Object.entries(FRIENDLY_ERRORS)) {
    if (key.includes(pattern)) return message;
  }

  if (raw.trim().length > 0) {
    return raw;
  }

  return 'Something went wrong. Please try again.';
}
