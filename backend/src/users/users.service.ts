import { Injectable } from '@nestjs/common';
import {
  IdentityType,
  Prisma,
  UserRole,
  UserStatus,
  WalletType,
} from '@prisma/client';
import {
  isEmbeddedWalletLinkedAccount,
  type LinkedAccount,
  type User as PrivyUser,
} from '@privy-io/node';
import { PrismaService } from '../prisma/prisma.service';

const userWithRelations = {
  linkedIdentities: {
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  },
  wallets: {
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  },
} satisfies Prisma.UserInclude;

export type AppUserRecord = Prisma.UserGetPayload<{
  include: typeof userWithRelations;
}>;

export type AppSessionRecord = Prisma.AuthSessionGetPayload<{
  include: {
    user: {
      include: typeof userWithRelations;
    };
  };
}>;

type GoogleLinkedAccount = Extract<LinkedAccount, { type: 'google_oauth' }>;

interface SyncSessionInput {
  sessionId: string;
  accessTokenIssuedAt: Date | null;
  accessTokenExpiresAt: Date | null;
  identityTokenExpiresAt: Date | null;
  ipAddress: string | null;
  userAgent: string | null;
}

interface SyncUserInput {
  privyUser: PrivyUser;
  session: SyncSessionInput;
}

interface SyncIdentityInput {
  accountKey: string;
  type: IdentityType;
  provider: string;
  value: string;
  isVerified: boolean;
  isPrimary: boolean;
  raw: Prisma.InputJsonValue;
}

interface SyncWalletInput {
  address: string;
  walletType: WalletType;
  chainId: number;
  chainType: string;
  isPrimary: boolean;
  privyWalletId: string | null;
  raw: Prisma.InputJsonValue;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async syncPrivyUser({
    privyUser,
    session,
  }: SyncUserInput): Promise<{ user: AppUserRecord; isNewUser: boolean }> {
    const primaryEmail = this.getPrimaryEmail(privyUser);
    const primaryWalletAddress = this.getPrimaryWalletAddress(privyUser);
    const linkedIdentities = this.collectIdentities(
      privyUser,
      primaryEmail,
      primaryWalletAddress
    );
    const wallets = this.collectWallets(privyUser, primaryWalletAddress);

    return this.prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({
        where: { privyDid: privyUser.id },
      });

      const syncedUser = await tx.user.upsert({
        where: { privyDid: privyUser.id },
        update: {
          displayName: this.getDisplayName(privyUser),
          primaryEmail,
          avatarUrl: this.getAvatarUrl(privyUser),
          role: existingUser?.role ?? UserRole.USER,
          status: existingUser?.status ?? UserStatus.ACTIVE,
          lastLoginAt: new Date(),
        },
        create: {
          privyDid: privyUser.id,
          displayName: this.getDisplayName(privyUser),
          primaryEmail,
          avatarUrl: this.getAvatarUrl(privyUser),
          role: UserRole.USER,
          status: UserStatus.ACTIVE,
          lastLoginAt: new Date(),
        },
      });

      for (const identity of linkedIdentities) {
        await tx.linkedIdentity.upsert({
          where: { accountKey: identity.accountKey },
          update: {
            userId: syncedUser.id,
            type: identity.type,
            provider: identity.provider,
            value: identity.value,
            isVerified: identity.isVerified,
            isPrimary: identity.isPrimary,
            raw: identity.raw,
          },
          create: {
            userId: syncedUser.id,
            ...identity,
          },
        });
      }

      if (linkedIdentities.length > 0) {
        await tx.linkedIdentity.deleteMany({
          where: {
            userId: syncedUser.id,
            accountKey: { notIn: linkedIdentities.map((identity) => identity.accountKey) },
          },
        });
      } else {
        await tx.linkedIdentity.deleteMany({
          where: { userId: syncedUser.id },
        });
      }

      for (const wallet of wallets) {
        await tx.wallet.upsert({
          where: { address: wallet.address },
          update: {
            userId: syncedUser.id,
            walletType: wallet.walletType,
            chainId: wallet.chainId,
            chainType: wallet.chainType,
            isPrimary: wallet.isPrimary,
            privyWalletId: wallet.privyWalletId,
            raw: wallet.raw,
          },
          create: {
            userId: syncedUser.id,
            ...wallet,
          },
        });
      }

      if (wallets.length > 0) {
        await tx.wallet.deleteMany({
          where: {
            userId: syncedUser.id,
            address: { notIn: wallets.map((wallet) => wallet.address) },
          },
        });
      } else {
        await tx.wallet.deleteMany({
          where: { userId: syncedUser.id },
        });
      }

      await tx.authSession.upsert({
        where: { privySessionId: session.sessionId },
        update: {
          userId: syncedUser.id,
          accessTokenIssuedAt: session.accessTokenIssuedAt,
          accessTokenExpiresAt: session.accessTokenExpiresAt,
          identityTokenExpiresAt: session.identityTokenExpiresAt,
          ipAddress: session.ipAddress,
          userAgent: session.userAgent,
          lastSeenAt: new Date(),
          revokedAt: null,
        },
        create: {
          userId: syncedUser.id,
          privySessionId: session.sessionId,
          accessTokenIssuedAt: session.accessTokenIssuedAt,
          accessTokenExpiresAt: session.accessTokenExpiresAt,
          identityTokenExpiresAt: session.identityTokenExpiresAt,
          ipAddress: session.ipAddress,
          userAgent: session.userAgent,
          lastSeenAt: new Date(),
        },
      });

      const user = await tx.user.findUniqueOrThrow({
        where: { id: syncedUser.id },
        include: userWithRelations,
      });

      return {
        user,
        isNewUser: !existingUser,
      };
    });
  }

  async getActiveSession(sessionId: string): Promise<AppSessionRecord | null> {
    const session = await this.prisma.authSession.findUnique({
      where: { privySessionId: sessionId },
      include: {
        user: {
          include: userWithRelations,
        },
      },
    });

    if (!session || session.revokedAt) {
      return null;
    }

    await this.prisma.authSession.update({
      where: { privySessionId: sessionId },
      data: { lastSeenAt: new Date() },
    });

    return {
      ...session,
      lastSeenAt: new Date(),
    };
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.prisma.authSession.update({
      where: { privySessionId: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  presentUser(user: AppUserRecord) {
    const wallets = user.wallets.map((wallet) => ({
      id: wallet.id,
      address: wallet.address,
      walletType: wallet.walletType,
      chainId: wallet.chainId,
      chainType: wallet.chainType,
      isPrimary: wallet.isPrimary,
      privyWalletId: wallet.privyWalletId ?? null,
    }));

    const primaryWallet = wallets.find((wallet) => wallet.isPrimary) ?? wallets[0] ?? null;

    return {
      id: user.id,
      privyDid: user.privyDid,
      displayName: user.displayName,
      primaryEmail: user.primaryEmail,
      avatarUrl: user.avatarUrl,
      role: user.role,
      status: user.status,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      primaryWallet,
      wallets,
      linkedIdentities: user.linkedIdentities.map((identity) => ({
        id: identity.id,
        type: identity.type,
        provider: identity.provider,
        value: identity.value,
        isVerified: identity.isVerified,
        isPrimary: identity.isPrimary,
      })),
    };
  }

  private collectIdentities(
    privyUser: PrivyUser,
    primaryEmail: string | null,
    primaryWalletAddress: string | null
  ): SyncIdentityInput[] {
    const identities = privyUser.linked_accounts
      .map((account) =>
        this.mapIdentity(account, primaryEmail, primaryWalletAddress)
      )
      .filter((identity): identity is SyncIdentityInput => Boolean(identity));

    return identities;
  }

  private collectWallets(
    privyUser: PrivyUser,
    primaryWalletAddress: string | null
  ): SyncWalletInput[] {
    return privyUser.linked_accounts
      .map((account) => this.mapWallet(account, primaryWalletAddress))
      .filter((wallet): wallet is SyncWalletInput => Boolean(wallet));
  }

  private mapIdentity(
    account: LinkedAccount,
    primaryEmail: string | null,
    primaryWalletAddress: string | null
  ): SyncIdentityInput | null {
    switch (account.type) {
      case 'email': {
        const value = account.address.toLowerCase();
        return {
          accountKey: `email:${value}`,
          type: IdentityType.EMAIL,
          provider: 'email',
          value,
          isVerified: Boolean(account.verified_at),
          isPrimary: value === primaryEmail,
          raw: this.toJson(account),
        };
      }
      case 'google_oauth': {
        const googleAccount = account as GoogleLinkedAccount;
        const value = (googleAccount.email ?? googleAccount.subject).toLowerCase();
        return {
          accountKey: `google:${googleAccount.subject}`,
          type: IdentityType.GOOGLE,
          provider: 'google',
          value,
          isVerified: Boolean(googleAccount.verified_at),
          isPrimary:
            googleAccount.email?.toLowerCase() === primaryEmail ||
            primaryEmail === null,
          raw: this.toJson(googleAccount),
        };
      }
      case 'wallet': {
        if (account.chain_type !== 'ethereum') {
          return null;
        }

        const address = account.address.toLowerCase();
        return {
          accountKey: `wallet:${address}`,
          type: IdentityType.WALLET,
          provider:
            'wallet_client_type' in account && account.wallet_client_type
              ? account.wallet_client_type
              : 'connector_type' in account && account.connector_type
              ? account.connector_type
              : 'wallet',
          value: address,
          isVerified: Boolean(account.verified_at),
          isPrimary: address === primaryWalletAddress,
          raw: this.toJson(account),
        };
      }
      default:
        return null;
    }
  }

  private mapWallet(
    account: LinkedAccount,
    primaryWalletAddress: string | null
  ): SyncWalletInput | null {
    if (account.type !== 'wallet' || account.chain_type !== 'ethereum') {
      return null;
    }

    const normalizedAddress = account.address.toLowerCase();
    const parsedChainId =
      'chain_id' in account && account.chain_id
        ? Number.parseInt(account.chain_id, 10)
        : 97;

    return {
      address: normalizedAddress,
      walletType: isEmbeddedWalletLinkedAccount(account)
        ? WalletType.EMBEDDED
        : WalletType.EXTERNAL,
      chainId: Number.isFinite(parsedChainId) ? parsedChainId : 97,
      chainType: account.chain_type,
      isPrimary: normalizedAddress === primaryWalletAddress,
      privyWalletId:
        'id' in account && typeof account.id === 'string' ? account.id : null,
      raw: this.toJson(account),
    };
  }

  private getPrimaryEmail(privyUser: PrivyUser): string | null {
    const emailAccount = privyUser.linked_accounts.find(
      (account) => account.type === 'email'
    );

    if (emailAccount?.type === 'email') {
      return emailAccount.address.toLowerCase();
    }

    const googleAccount = privyUser.linked_accounts.find(
      (account): account is GoogleLinkedAccount =>
        account.type === 'google_oauth'
    );

    return googleAccount?.email?.toLowerCase() ?? null;
  }

  private getPrimaryWalletAddress(privyUser: PrivyUser): string | null {
    const embeddedWallet = privyUser.linked_accounts.find(
      (account) =>
        account.type === 'wallet' &&
        account.chain_type === 'ethereum' &&
        isEmbeddedWalletLinkedAccount(account)
    );

    if (embeddedWallet?.type === 'wallet') {
      return embeddedWallet.address.toLowerCase();
    }

    const firstEthereumWallet = privyUser.linked_accounts.find(
      (account) =>
        account.type === 'wallet' && account.chain_type === 'ethereum'
    );

    return firstEthereumWallet?.type === 'wallet'
      ? firstEthereumWallet.address.toLowerCase()
      : null;
  }

  private getDisplayName(privyUser: PrivyUser): string | null {
    const googleAccount = privyUser.linked_accounts.find(
      (account): account is GoogleLinkedAccount =>
        account.type === 'google_oauth'
    );

    if (googleAccount?.name?.trim()) {
      return googleAccount.name.trim();
    }

    const primaryEmail = this.getPrimaryEmail(privyUser);

    if (primaryEmail) {
      return primaryEmail.split('@')[0];
    }

    const primaryWalletAddress = this.getPrimaryWalletAddress(privyUser);
    return primaryWalletAddress ? this.truncateAddress(primaryWalletAddress) : null;
  }

  private getAvatarUrl(privyUser: PrivyUser): string | null {
    void privyUser;
    return null;
  }

  private truncateAddress(address: string): string {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  private toJson(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }
}
