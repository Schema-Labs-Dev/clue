import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ChainService } from '../chain/chain.service';

const ZERO_BYTES32 =
  '0x0000000000000000000000000000000000000000000000000000000000000000' as `0x${string}`;

const KYC_REGISTRY_ABI = [
  {
    inputs: [
      { internalType: 'address', name: 'user', type: 'address' },
      { internalType: 'uint8', name: 'level', type: 'uint8' },
      { internalType: 'uint256', name: 'validityPeriod', type: 'uint256' },
      { internalType: 'bytes32', name: 'documentHash', type: 'bytes32' },
      { internalType: 'string', name: 'storageRootHash', type: 'string' },
      { internalType: 'bool', name: 'sanctionsCleared', type: 'bool' },
      { internalType: 'bool', name: 'pepCleared', type: 'bool' },
    ],
    name: 'verify',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'user', type: 'address' }],
    name: 'isVerified',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'user', type: 'address' },
      { internalType: 'string', name: 'reason', type: 'string' },
    ],
    name: 'revoke',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

@Injectable()
export class KycService {
  private readonly logger = new Logger(KycService.name);

  constructor(private readonly chain: ChainService) {}

  /**
   * Verify a user on-chain via KYCRegistry.verify()
   *
   * Called by:
   * 1. POST /kyc/didit-approved (Didit webhook flow — production)
   * 2. POST /kyc/dev-verify (dev shortcut — testing)
   *
   * @param walletAddress  User's wallet address
   * @param sessionRef     Didit session ID or 'dev-bypass'
   * @param sanctionsCleared  Whether Didit AML check passed (default true)
   * @param pepCleared        Whether Didit PEP check passed (default true)
   */
  async verifyUser(
    walletAddress: string,
    sessionRef: string,
    sanctionsCleared = true,
    pepCleared = true,
  ): Promise<{ txHash: string; address: string }> {
    const registryAddress = process.env.KYC_REGISTRY_ADDRESS as `0x${string}`;
    if (!registryAddress) {
      throw new BadRequestException('KYC_REGISTRY_ADDRESS not configured');
    }

    this.logger.log(`Verifying KYC on-chain for ${walletAddress} (ref: ${sessionRef})`);

    // TODO (production): Before calling verify(), upload encrypted KYC docs to 0G Storage:
    //   1. Fetch verified docs from Didit API using session ID
    //   2. Encrypt with AES-256-GCM (per-user key from KMS)
    //   3. Upload to 0G Storage → get rootHash
    //   4. Compute documentHash = keccak256(encryptedBytes)
    //   5. Pass both below instead of ZERO_BYTES32 and session ref string
    const storageRootHash = sessionRef === 'dev-bypass'
      ? 'dev-bypass-no-0g-storage'
      : `didit-session-${sessionRef}`;

    const hash = await this.chain.writeContract({
      address: registryAddress,
      abi: KYC_REGISTRY_ABI,
      functionName: 'verify',
      args: [
        walletAddress as `0x${string}`,
        1, // KYCLevel.BASIC (Didit does ID + liveness + AML = BASIC level)
        BigInt(365 * 24 * 3600), // 1 year validity
        ZERO_BYTES32, // documentHash — TODO: replace with real hash when 0G is wired
        storageRootHash,
        sanctionsCleared,
        pepCleared,
      ],
    });

    await this.chain.waitForReceipt(hash);
    this.logger.log(`KYC verified on-chain for ${walletAddress}. tx: ${hash}`);

    return { txHash: hash, address: walletAddress };
  }

  /**
   * Check if a wallet address is verified on-chain
   */
  async isVerified(walletAddress: string): Promise<boolean> {
    const registryAddress = process.env.KYC_REGISTRY_ADDRESS as `0x${string}`;
    if (!registryAddress) return false;

    try {
      return this.chain.readContract({
        address: registryAddress,
        abi: KYC_REGISTRY_ABI,
        functionName: 'isVerified',
        args: [walletAddress as `0x${string}`],
      }) as Promise<boolean>;
    } catch (err) {
      this.logger.error(`Failed to check KYC status for ${walletAddress}:`, err);
      return false;
    }
  }

  /**
   * Revoke a user's KYC on-chain (sanctions hit, fraud, etc.)
   */
  async revokeUser(walletAddress: string, reason: string): Promise<{ txHash: string }> {
    const registryAddress = process.env.KYC_REGISTRY_ADDRESS as `0x${string}`;
    if (!registryAddress) {
      throw new BadRequestException('KYC_REGISTRY_ADDRESS not configured');
    }

    this.logger.log(`Revoking KYC for ${walletAddress}. Reason: ${reason}`);

    const hash = await this.chain.writeContract({
      address: registryAddress,
      abi: KYC_REGISTRY_ABI,
      functionName: 'revoke',
      args: [walletAddress as `0x${string}`, reason],
    });

    await this.chain.waitForReceipt(hash);
    this.logger.log(`KYC revoked for ${walletAddress}. tx: ${hash}`);

    return { txHash: hash };
  }
}
