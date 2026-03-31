import { Injectable, Logger } from '@nestjs/common';

export interface ZeroGUploadResult {
  rootHash: string;
  txHash: string;
}

@Injectable()
export class ZeroGService {
  private readonly logger = new Logger(ZeroGService.name);

  private get rpc() { return process.env.OG_CHAIN_RPC!; }
  private get indexerUrl() { return process.env.OG_INDEXER_URL!; }
  private get privateKey() { return process.env.OG_PRIVATE_KEY!; }

  /**
   * Upload a buffer to 0G Storage and return {rootHash, txHash}.
   * Uses MemData (in-memory, no temp file) so the Buffer is passed directly.
   *
   * The rootHash is the Merkle root of the file — store it on-chain to allow
   * anyone to verify the document's authenticity without trusting a central server.
   */
  async upload(buffer: Buffer): Promise<ZeroGUploadResult> {
    // Use the new @0gfoundation SDK (v1.x) — the old @0glabs SDK (v0.3.x)
    // has a stale flow contract ABI that doesn't match current testnet/mainnet.
    const { MemData, Indexer } = await import('@0gfoundation/0g-ts-sdk');
    const { ethers } = await import('ethers');

    const provider = new ethers.JsonRpcProvider(this.rpc);
    const signer = new ethers.Wallet(this.privateKey, provider);
    const indexer = new Indexer(this.indexerUrl);

    // --- Pre-flight: log wallet balance vs estimated cost ---
    const address = await signer.getAddress();
    const balance = await provider.getBalance(address);
    const gasPrice = (await provider.getFeeData()).gasPrice ?? 0n;
    const estimatedGas = 300_000n; // typical 0G submit gas
    const estimatedGasCost = gasPrice * estimatedGas;
    const numChunks = BigInt(Math.ceil(buffer.length / 256));
    const estimatedStorageFee = numChunks * gasPrice;
    const estimatedTotal = estimatedGasCost + estimatedStorageFee;

    this.logger.log(
      `\n` +
      `╔══════════════════════════════════════════════════════╗\n` +
      `║           0G UPLOAD PRE-FLIGHT CHECK                ║\n` +
      `╠══════════════════════════════════════════════════════╣\n` +
      `║  Wallet:          ${address}  \n` +
      `║  Balance:         ${ethers.formatEther(balance)} A0GI\n` +
      `║  File size:       ${(buffer.length / 1024).toFixed(1)} KB (${numChunks} chunks)\n` +
      `║  Gas price:       ${ethers.formatUnits(gasPrice, 'gwei')} gwei\n` +
      `║  Est. gas cost:   ${ethers.formatEther(estimatedGasCost)} A0GI\n` +
      `║  Est. storage fee:${ethers.formatEther(estimatedStorageFee)} A0GI\n` +
      `║  Est. total:      ${ethers.formatEther(estimatedTotal)} A0GI\n` +
      `║  Surplus:         ${ethers.formatEther(balance - estimatedTotal)} A0GI\n` +
      `╚══════════════════════════════════════════════════════╝`,
    );

    if (balance < estimatedTotal) {
      throw new Error(
        `Insufficient A0GI balance: have ${ethers.formatEther(balance)}, ` +
        `need ~${ethers.formatEther(estimatedTotal)}. ` +
        `Fund wallet ${address} via https://faucet.0g.ai`,
      );
    }

    const file = new MemData(buffer);

    // Pre-compute rootHash from the Merkle tree (deterministic, same buffer = same rootHash)
    const [tree, treeErr] = await file.merkleTree();
    if (treeErr != null || tree == null) {
      throw new Error(`0G MerkleTree failed: ${treeErr}`);
    }
    const rootHash: string = tree.rootHash() ?? '';

    // Upload to 0G Storage (idempotent — if file already exists it's a no-op)
    const [tx, uploadErr] = await indexer.upload(file, this.rpc, signer);
    if (uploadErr != null) {
      throw new Error(`0G upload failed: ${uploadErr}`);
    }

    const txHash: string = (tx && 'txHash' in tx) ? tx.txHash : '';
    this.logger.log(`0G upload success rootHash=${rootHash} txHash=${txHash}`);
    return { rootHash, txHash };
  }
}
