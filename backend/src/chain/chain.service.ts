import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createWalletClient, createPublicClient, http } from 'viem';
import { bscTestnet } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';

@Injectable()
export class ChainService implements OnModuleInit {
  private readonly logger = new Logger(ChainService.name);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private walletClient: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public publicClient: any;
  private signerAddr!: `0x${string}`;

  onModuleInit() {
    const raw = process.env.BACKEND_SIGNER_PRIVATE_KEY;
    if (!raw) {
      this.logger.warn('BACKEND_SIGNER_PRIVATE_KEY not set — on-chain writes disabled');
      return;
    }

    const pk = (raw.startsWith('0x') ? raw : `0x${raw}`) as `0x${string}`;
    const account = privateKeyToAccount(pk);
    this.signerAddr = account.address;

    const rpc =
      process.env.BNB_TESTNET_RPC ||
      'https://data-seed-prebsc-1-s1.binance.org:8545/';

    this.walletClient = createWalletClient({
      account,
      chain: bscTestnet,
      transport: http(rpc),
    });

    this.publicClient = createPublicClient({
      chain: bscTestnet,
      transport: http(rpc),
    });

    this.logger.log(`Chain service ready. Signer: ${this.signerAddr}`);
  }

  get signerAddress(): `0x${string}` {
    return this.signerAddr;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async writeContract(args: any): Promise<`0x${string}`> {
    if (!this.walletClient) throw new Error('Chain service not initialised (no private key?)');
    return this.walletClient.writeContract(args) as Promise<`0x${string}`>;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async readContract(args: any): Promise<unknown> {
    if (!this.publicClient) throw new Error('Chain service not initialised');
    return this.publicClient.readContract(args);
  }

  async waitForReceipt(hash: `0x${string}`) {
    if (!this.publicClient) throw new Error('Chain service not initialised');
    return this.publicClient.waitForTransactionReceipt({ hash, timeout: 60_000 });
  }
}
