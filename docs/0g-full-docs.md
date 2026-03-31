# 0G (Zero Gravity) — Complete Integration Guide

> Comprehensive reference for integrating 0G's decentralized AI infrastructure into any project.
> Covers Storage, Chain, Compute, DA, Sealed Inference, and iNFTs.
> Tailored with RWA + KYC context throughout.

---

## Table of Contents

1. [Overview](#1-overview)
2. [0G Chain (EVM L1)](#2-0g-chain)
3. [0G Storage](#3-0g-storage)
4. [0G Data Availability (DA)](#4-0g-data-availability)
5. [0G Compute Network](#5-0g-compute-network)
6. [0G Sealed Inference (TEE)](#6-0g-sealed-inference)
7. [iNFTs & ERC-7857](#7-infts--erc-7857)
8. [Token & Economics](#8-token--economics)
9. [SDKs & Tools](#9-sdks--tools)
10. [RWA + KYC Integration Patterns](#10-rwa--kyc-integration-patterns)
11. [Contract Addresses Reference](#11-contract-addresses-reference)
12. [Network Reference](#12-network-reference)
13. [Architecture Patterns & Best Practices](#13-architecture-patterns--best-practices)

---

## 1. Overview

0G is a decentralized AI operating system — the first AI-focused L1 chain. It provides modular infrastructure across four pillars:

| Component | What It Does | RWA/KYC Relevance |
|-----------|-------------|-------------------|
| **Storage** | Immutable + mutable decentralized storage with Merkle proofs | Encrypted KYC documents, compliance records, audit trails |
| **Chain** | EVM-compatible L1 with sub-second finality, 11K TPS | RWA tokenization, on-chain compliance, ownership records |
| **Compute** | Decentralized GPU marketplace for AI inference & fine-tuning | Privacy-preserving KYC/AML checks, document verification |
| **DA** | Data availability layer at 50 Gbps throughput | L2/rollup data availability for RWA chains |

Each component is **independently usable** — you can integrate 0G Storage from an Ethereum/Polygon/Base app without migrating to 0G Chain.

**Key Links:**
- Docs: https://docs.0g.ai
- GitHub: https://github.com/0gfoundation
- Builder Hub: https://build.0g.ai
- Discord: https://discord.com/invite/0glabs
- Whitepaper: https://docs.0g.ai/whitepaper.pdf

---

## 2. 0G Chain

### 2.1 Network Details

| Parameter | Mainnet | Testnet (Galileo) |
|-----------|---------|-------------------|
| Chain ID | `16661` | `16602` |
| Native Token | 0G | 0G |
| RPC | `https://evmrpc.0g.ai` | `https://evmrpc-testnet.0g.ai` |
| Block Explorer | `https://chainscan.0g.ai` | `https://chainscan-galileo.0g.ai` |
| Storage Explorer | `https://storagescan.0g.ai` | `https://storagescan-galileo.0g.ai` |
| Ecosystem Explorer | `https://explorer.0g.ai` | `https://explorer.0g.ai/testnet/home` |
| Faucet | — | `https://faucet.0g.ai` |

**Third-Party RPC Providers:** QuickNode, ThirdWeb, Ankr, dRPC

### 2.2 Architecture

- **Consensus:** Optimized CometBFT (Tendermint-derived)
- **Throughput:** 11,000 TPS per shard
- **Finality:** Sub-second
- **EVM:** Full Ethereum compatibility — deploy standard Solidity unchanged
- **EVM Version:** `cancun` (required for deployment — set this in your compiler)
- **Validator Selection:** VRF (Verifiable Random Function)
- **Security:** Byzantine fault tolerance via proof-of-stake

### 2.3 Smart Contract Deployment

**Hardhat:**
```javascript
// hardhat.config.js
module.exports = {
  networks: {
    "0g-mainnet": {
      url: "https://evmrpc.0g.ai",
      chainId: 16661,
      accounts: [process.env.PRIVATE_KEY],
    },
    "0g-testnet": {
      url: "https://evmrpc-testnet.0g.ai",
      chainId: 16602,
      accounts: [process.env.PRIVATE_KEY],
    },
  },
  solidity: {
    version: "0.8.19",
    settings: {
      evmVersion: "cancun",  // REQUIRED
      optimizer: { enabled: true, runs: 200 },
    },
  },
};
```

**Foundry:**
```toml
# foundry.toml
[profile.default]
evm_version = "cancun"

[rpc_endpoints]
0g_mainnet = "https://evmrpc.0g.ai"
0g_testnet = "https://evmrpc-testnet.0g.ai"
```

```bash
# Deploy with Foundry
forge create --rpc-url https://evmrpc.0g.ai \
  --private-key $PRIVATE_KEY \
  --evm-version cancun \
  src/MyContract.sol:MyContract

# Verify
forge verify-contract <ADDRESS> src/MyContract.sol:MyContract \
  --etherscan-api-key <KEY> \
  --verifier-url https://chainscan.0g.ai/open/api \
  --chain-id 16661
```

**Hardhat Verification:**
```javascript
etherscan: {
  apiKey: { "0g-mainnet": "YOUR_KEY" },
  customChains: [{
    network: "0g-mainnet",
    chainId: 16661,
    urls: {
      apiURL: "https://chainscan.0g.ai/open/api",
      browserURL: "https://chainscan.0g.ai"
    }
  }]
}
```

### 2.4 Precompiled Contracts

| Precompile | Address | Purpose |
|------------|---------|---------|
| DASigners | `0x0000000000000000000000000000000000001000` | DA signature management, quorum queries |
| Wrapped0GBase | `0x0000000000000000000000000000000000001002` | Wrap/unwrap native 0G to ERC20 (W0G) |

Additional deployed contracts:
- **W0G Token:** `0x1Cd0690fF9a693f5EF2dD976660a8dAFc81A109c`
- **Staking:** `0xea224dBB52F57752044c0C86aD50930091F561B9`

### 2.5 Staking

- Minimum self-delegation: 500 0G tokens
- Commission format: 10000 = 1%, 50000 = 5%
- Share-based delegation with proportional rewards
- 24-hour undelegation delay

### 2.6 Adding 0G Chain to Wallets (viem/wagmi)

```typescript
import { defineChain } from 'viem';

export const zeroGMainnet = defineChain({
  id: 16661,
  name: '0G Mainnet',
  nativeCurrency: { name: '0G', symbol: '0G', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://evmrpc.0g.ai'] },
  },
  blockExplorers: {
    default: { name: '0G ChainScan', url: 'https://chainscan.0g.ai' },
  },
});

export const zeroGTestnet = defineChain({
  id: 16602,
  name: '0G Galileo Testnet',
  nativeCurrency: { name: '0G', symbol: '0G', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://evmrpc-testnet.0g.ai'] },
  },
  blockExplorers: {
    default: { name: '0G ChainScan', url: 'https://chainscan-galileo.0g.ai' },
  },
  testnet: true,
});
```

---

## 3. 0G Storage

### 3.1 Architecture

Distributed data storage with on-chain incentive mechanisms. Uses a **two-lane architecture:**

1. **Data Publishing Lane** — metadata and availability proofs verified on 0G consensus
2. **Data Storage Lane** — actual data, erasure coded with 30% fault tolerance

### 3.2 Storage Layers

| Layer | Type | URI Format | Use Cases |
|-------|------|-----------|-----------|
| **Log** | Immutable (append-only) | `0g://log/{rootHash}` | KYC documents, audit records, receipts, legal docs, ML datasets |
| **KV** | Mutable (key-value) | `0g://kv/{streamId}/{key}` | User status tracking, compliance state, real-time lookups |

**Log Layer** — Once written, data can never be changed. Every upload produces a unique `rootHash` (Merkle tree root). Anyone can download and verify integrity.

**KV Layer** — Supports updates. Data is organized by `streamId` (a namespace you create) and `key`. Perfect for mutable records like compliance status, user profiles, or pointers to the latest immutable snapshot.

### 3.3 Consensus: Proof of Random Access (PoRA)

- Random challenge selection, cryptographic hash proof, speed-based validation
- Mining range cap: 8 TB per operation (prevents centralization)
- Retrieval speed: ~200 MBPS under congestion
- Guaranteed availability with 30% erasure coding redundancy

### 3.4 Pricing

- Fixed, transparent, on-chain pricing
- Turbo fee formula: `unitPrice = 11 / pricePerToken / 1024 * 256`
- Paid in 0G token (native)

### 3.5 TypeScript SDK

**Install:**
```bash
npm install @0gfoundation/0g-ts-sdk ethers
```

> Peer dependency: `ethers@6.13.1`

#### Upload a File

```typescript
import { Indexer, ZgFile, getFlowContract } from '@0gfoundation/0g-ts-sdk';
import { ethers } from 'ethers';

const INDEXER_URL = 'https://indexer-storage-turbo.0g.ai';
const RPC_URL = 'https://evmrpc.0g.ai';
const FLOW_ADDRESS = '0x62D4144dB0F0a6fBBaeb6296c785C71B3D57C526';

const provider = new ethers.JsonRpcProvider(RPC_URL);
const signer = new ethers.Wallet(PRIVATE_KEY, provider);
const indexer = new Indexer(INDEXER_URL);

// From file path
const file = await ZgFile.fromFilePath('/path/to/document.pdf');
const [tree, treeErr] = await file.merkleTree();
if (treeErr) throw treeErr;
console.log('Root Hash:', tree.rootHash());

// Upload
const [tx, uploadErr] = await indexer.upload(file, RPC_URL, signer);
if (uploadErr) throw uploadErr;
console.log('Uploaded! TX:', tx);

await file.close();
```

#### Upload JSON Data (In-Memory)

```typescript
import { Indexer, Blob } from '@0gfoundation/0g-ts-sdk';
import { writeFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

// Write JSON to temp file, upload, clean up
const data = { type: 'kyc_record', userId: '...', status: 'verified', timestamp: Date.now() };
const tmpPath = path.join(tmpdir(), `upload-${Date.now()}.json`);
writeFileSync(tmpPath, JSON.stringify(data));

const file = await ZgFile.fromFilePath(tmpPath);
const [tree] = await file.merkleTree();
const rootHash = tree.rootHash();

const [tx, err] = await indexer.upload(file, RPC_URL, signer);
await file.close();
unlinkSync(tmpPath);

// rootHash is your permanent reference — store it in your database
console.log('Stored permanently at root hash:', rootHash);
```

#### Download and Verify

```typescript
const indexer = new Indexer(INDEXER_URL);

// Download with proof verification (withProof = true)
const err = await indexer.download(rootHash, '/tmp/output.json', true);
if (err) throw err;

// Read and parse
const raw = await readFile('/tmp/output.json', 'utf8');
const data = JSON.parse(raw);
```

#### KV Store — Write

```typescript
import { Indexer, Batcher, getFlowContract } from '@0gfoundation/0g-ts-sdk';

const indexer = new Indexer(INDEXER_URL);
const flowContract = getFlowContract(FLOW_ADDRESS, signer);

// Select storage nodes
const [nodes, err] = await indexer.selectNodes(1);
if (err) throw err;

// Create batcher and write key-value pairs
const batcher = new Batcher(1, nodes, flowContract, RPC_URL);
const streamId = '0x...'; // Your stream ID (create once, reuse)
const key = Buffer.from('user:kyc:0x1234', 'utf8');
const value = Buffer.from(JSON.stringify({ status: 'verified', level: 3 }), 'utf8');

batcher.streamDataBuilder.set(streamId, key, value);
const [tx, batchErr] = await batcher.exec();
if (batchErr) throw batchErr;
```

#### KV Store — Read

```typescript
import { KvClient } from '@0gfoundation/0g-ts-sdk';
import { ethers } from 'ethers';

const kvClient = new KvClient('http://<kv-node>:6789');
const streamId = '0x...';
const key = ethers.encodeBase64(Buffer.from('user:kyc:0x1234', 'utf8'));

const value = await kvClient.getValue(streamId, key);
const data = JSON.parse(Buffer.from(value, 'base64').toString('utf8'));
```

### 3.6 Go SDK

```bash
go get github.com/0gfoundation/0g-storage-client
```

```go
package main

import (
    "github.com/0gfoundation/0g-storage-client/blockchain"
    "github.com/0gfoundation/0g-storage-client/indexer"
    "github.com/0gfoundation/0g-storage-client/core"
)

func main() {
    // Initialize client
    w3client := blockchain.MustNewWeb3(evmRpc, privateKey)
    idxClient, _ := indexer.NewClient(indexerUrl)

    // Upload
    rootHash, _ := core.MerkleRoot(filePath)
    err := idxClient.SplitableUpload(ctx, w3client, filePath, 0, nil)

    // Download
    err := idxClient.Download(ctx, rootHash, outputPath, true) // withProof=true
}
```

### 3.7 Storage CLI

```bash
git clone https://github.com/0gfoundation/0g-storage-client.git
cd 0g-storage-client && go build

# Upload
./0g-storage-client upload \
  --url https://evmrpc.0g.ai \
  --key $PRIVATE_KEY \
  --indexer https://indexer-storage-turbo.0g.ai \
  --file ./document.pdf

# Download with proof
./0g-storage-client download \
  --indexer https://indexer-storage-turbo.0g.ai \
  --root 0xabc123... \
  --file ./output.pdf \
  --proof
```

### 3.8 RESTful Gateway

Storage nodes can expose a REST API:

```
GET /file?txSeq=7                    # By transaction sequence
GET /file?root=0xabc123...           # By root hash
GET /file/{txSeq}/path/to/file       # Specific file in directory upload
```

### 3.9 Encryption

0G Storage itself is public — anyone with the root hash can download. For sensitive data (KYC docs, PII), **encrypt before uploading.**

**AES-256-GCM Envelope Pattern (recommended):**

```typescript
import crypto from 'crypto';

function encrypt(data: Buffer, key: Buffer): {
  iv: string; authTag: string; ciphertext: string; algorithm: string; version: number;
} {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  return {
    version: 1,
    algorithm: 'aes-256-gcm',
    iv: iv.toString('hex'),
    authTag: cipher.getAuthTag().toString('hex'),
    ciphertext: encrypted.toString('base64'),
  };
}

function decrypt(envelope: { iv: string; authTag: string; ciphertext: string }, key: Buffer): Buffer {
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm', key,
    Buffer.from(envelope.iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(envelope.authTag, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
    decipher.final(),
  ]);
}

// Usage:
const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex'); // 32 bytes
const plaintext = Buffer.from(JSON.stringify(kycData));
const envelope = encrypt(plaintext, key);

// Upload envelope as JSON to 0G Storage
// Only someone with the key can decrypt after download
```

### 3.10 Browser Usage

```typescript
import { Blob, Indexer } from '@0gfoundation/0g-ts-sdk/browser';
// Requires vite-plugin-node-polyfills for Vite projects
```

---

## 4. 0G Data Availability

### 4.1 Architecture

- Modular, layered design decoupling storage, availability, and consensus
- **50 Gbps throughput** demonstrated on testnet
- VRF-based random node selection (vs. EigenDA's static committees)
- Built-in storage layer (unique vs. Celestia/EigenDA)
- Maximum blob size: **32,505,852 bytes** (~31 MB)

### 4.2 How It Works

1. Data padded and organized as 1024×1024 matrix (31-byte elements)
2. Expanded to 3072×1024 via erasure coding (3× redundancy)
3. Erasure commitment (KZG over BN254) + data root submitted on-chain
4. Rows distributed to DA nodes in quorums
5. BLS aggregate signatures from >2/3 of DA nodes confirm availability
6. Data retrievable by any party with the blob header

### 4.3 Key Parameters

| Parameter | Value |
|-----------|-------|
| Epoch Duration | ~8 hours |
| Sample Period | ~1.5 minutes (30 blocks) |
| Max Blob Size | 32,505,852 bytes |
| Redundancy | 3× erasure coding |

### 4.4 DA Client Setup

**Hardware:** 8 GB RAM, 2 CPU cores, 100 MBps bandwidth

```bash
git clone https://github.com/0gfoundation/0g-da-client.git
cd 0g-da-client
docker build -t 0g-da-client -f combined.Dockerfile .
docker run -d --env-file envfile.env --name 0g-da-client \
  -v ./run:/runtime -p 51001:51001 0g-da-client combined
```

The DA client exposes a **gRPC endpoint on port 51001**.

### 4.5 gRPC Protocol

```protobuf
service Disperser {
  rpc DisperseBlob(DisperseBlobRequest) returns (DisperseBlobReply);
  rpc GetBlobStatus(BlobStatusRequest) returns (BlobStatusReply);
  rpc RetrieveBlob(RetrieveBlobRequest) returns (RetrieveBlobReply);
}

message DisperseBlobRequest {
  bytes data = 1;
}

message DisperseBlobReply {
  BlobStatus result = 1;
  bytes request_id = 2;
}

enum BlobStatus {
  UNKNOWN = 0;
  PROCESSING = 1;
  CONFIRMED = 2;
  FAILED = 3;
  FINALIZED = 4;
  INSUFFICIENT_SIGNATURES = 5;
}
```

### 4.6 Rust SDK

```rust
// Cargo.toml
// zg-encoder = { git = "https://github.com/0gfoundation/0g-da-encoder.git" }

let client = DaClient::new("http://localhost:51001").await?;

// Disperse a blob
let reply = client.disperse_blob(data).await?;

// Disperse and wait for finalization
let header = client.disperse_blob_with_finalize(data).await?;

// Large data — auto-split
let chunks = client.split_and_disperse_blob(large_data).await?;

// Check status
let status = client.get_blob_status(request_id).await?;

// Retrieve
let blob = client.retrieve_blob(storage_root, epoch, quorum_id).await?;
```

### 4.7 TypeScript DA Integration (Fire-and-Forget Pattern)

```typescript
// Post events to DA layer without blocking your main flow
// Requires running DA client sidecar on localhost:51001

import { credentials } from '@grpc/grpc-js';
import { DisperserClient } from './proto/disperser_grpc_pb';

const DA_GRPC_URL = process.env.ZERO_G_DA_GRPC_URL || 'localhost:51001';

function postDAEvent(eventType: string, payload: Record<string, unknown>) {
  const client = new DisperserClient(DA_GRPC_URL, credentials.createInsecure());
  const data = Buffer.from(JSON.stringify({ eventType, payload, timestamp: Date.now() }));

  // Fire-and-forget — don't await, don't block
  client.disperseBlob({ data }, (err, reply) => {
    if (err) console.warn('DA post failed (non-critical):', err.message);
    else console.log('DA blob dispersed:', reply.requestId);
  });
}

// Usage:
postDAEvent('kyc_verified', { userId: '...', level: 3, verifiedAt: Date.now() });
postDAEvent('asset_tokenized', { assetId: '...', tokenAddress: '0x...' });
```

### 4.8 Rollup Integrations

0G DA works as a data availability backend for:
- **OP Stack** — via `0g-da-op-plasma` sidecar (`--altda.enabled=true`)
- **Arbitrum Nitro** — supported
- **Caldera RaaS** — supported
- **EigenLayer AVS** — supported
- **Babylon AVS** — supported

### 4.9 Contract Addresses

| Contract | Testnet |
|----------|---------|
| DAEntrance | `0xE75A073dA5bb7b0eC622170Fd268f35E675a957B` |
| DASigners (precompile) | `0x0000000000000000000000000000000000001000` |

---

## 5. 0G Compute Network

### 5.1 Architecture

A decentralized GPU marketplace with four components:

1. **Smart Contracts** — payments, service registry, settlement
2. **Provider Network** — GPU owners running model services
3. **Client SDKs** — developer integration (OpenAI-compatible)
4. **Verification Layer** — ensures computation integrity (TEE, OPML, ZKML)

### 5.2 Available Models (Mainnet)

| Model | Type | Input Price (per 1M tokens) | Output Price |
|-------|------|-----------------------------|--------------|
| DeepSeek V3.1 | Chat | 0.49 0G | 0.15 0G |
| deepseek-chat-v3-0324 | Chat | 0.30 0G | 1.00 0G |
| gpt-oss-120b | Chat | 0.10 0G | 0.49 0G |
| qwen2.5-vl-72b-instruct | Chat + Vision | 0.49 0G | 0.49 0G |
| gpt-oss-20b | Chat | 0.05 0G | 0.11 0G |
| whisper-large-v3 | Speech-to-Text | 0.05 0G | 0.11 0G |
| flux-turbo | Text-to-Image | 0.003 0G/image | — |

### 5.3 SDK

**Install:**
```bash
npm install @0glabs/0g-serving-broker ethers
```

**Setup:**
```typescript
import { createZGComputeNetworkBroker } from '@0glabs/0g-serving-broker';
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider('https://evmrpc.0g.ai');
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
const broker = await createZGComputeNetworkBroker(wallet);
```

**Fund Your Account:**
```typescript
// Create ledger (minimum 3 0G, one-time)
await broker.ledger.addLedger(3);

// Transfer funds to a specific provider
await broker.ledger.transferFund(providerAddress, 'inference', amount);
```

**Discover Services:**
```typescript
const services = await broker.inference.listService();
// Returns: [{ provider, model, url, pricePerToken, ... }]

// Acknowledge provider (one-time per provider)
await broker.inference.acknowledgeProviderSigner(providerAddress);

// Get service details
const { endpoint, model } = await broker.inference.getServiceMetadata(providerAddress);
```

**Make Inference Requests:**
```typescript
// Get auth headers (single-use per request)
const headers = await broker.inference.getRequestHeaders(providerAddress, prompt);

// Call the service
const response = await fetch(`${endpoint}/v1/chat/completions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify({
    model,
    messages: [{ role: 'user', content: 'Analyze this KYC document...' }],
  }),
});
```

### 5.4 OpenAI-Compatible Direct Access

If the provider exposes an OpenAI-compatible proxy:

```typescript
import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: `${serviceUrl}/v1/proxy`,
  apiKey: 'app-sk-YOUR_SECRET',
});

const completion = await client.chat.completions.create({
  model: 'deepseek-chat-v3-0324',
  messages: [{ role: 'user', content: 'Verify identity document...' }],
});
```

### 5.5 API Endpoints (Per Provider)

```
POST <service_url>/v1/proxy/chat/completions     # Chat inference
POST <service_url>/v1/proxy/images/generations    # Image generation
POST <service_url>/v1/proxy/audio/transcriptions  # Speech-to-text

# Async (for long-running jobs)
POST <service_url>/v1/async/images/generations    # Submit job
GET  <service_url>/v1/async/jobs/{jobId}          # Poll status
```

### 5.6 Account Management

- **Two-tier system:** Main Account → Provider Sub-Accounts
- Minimum ledger: 3 0G (contract requirement, one-time)
- Minimum per provider: 1 0G
- 24-hour lock period for refunds
- Single-use authentication headers per request (replay protection)

### 5.7 Fine-Tuning

**Supported Models:**
| Model | Params | Price (per 1M tokens) |
|-------|--------|----------------------|
| Qwen2.5-0.5B-Instruct | 500M | 0.5 0G |
| Qwen3-32B | 32B | 4 0G |

**Dataset Format:** JSONL with instruction/input/output, chat messages, or text completion:

```jsonl
{"instruction": "Classify KYC risk level", "input": "US resident, $2M investment, PEP=false", "output": "LOW_RISK"}
{"instruction": "Classify KYC risk level", "input": "High-risk jurisdiction, $500K, PEP=true", "output": "HIGH_RISK"}
```

Minimum 10 examples required.

**Training Config:**
```json
{
  "neftune_noise_alpha": 5,
  "num_train_epochs": 3,
  "per_device_train_batch_size": 2,
  "learning_rate": 0.0002
}
```

**Output:** LoRA adapter files (`adapter_config.json`, `adapter_model.safetensors`, `tokenizer.json`)

**Pricing:** `(tokenSize / 1M) × pricePerMillionTokens × trainEpochs + storageReserve`

### 5.8 CLI

```bash
npm install -g @0glabs/0g-serving-broker

0g-compute-cli setup-network
0g-compute-cli login
0g-compute-cli deposit --amount 10
0g-compute-cli get-account
0g-compute-cli inference list-providers
0g-compute-cli inference acknowledge-provider --provider <ADDR>
0g-compute-cli inference get-secret --provider <ADDR>
0g-compute-cli transfer-fund --provider <ADDR> --amount 5
0g-compute-cli retrieve-fund
0g-compute-cli refund --amount 5
```

---

## 6. 0G Sealed Inference

### 6.1 What Is It

Sealed Inference runs AI inference inside **TEE hardware enclaves** (Trusted Execution Environments). The AI model processes data without ever exposing it to the compute provider, the network, or anyone else.

**Hardware:** Intel TDX CPUs + NVIDIA H100/H200 GPUs

### 6.2 How It Works

1. Request is encrypted before leaving the client
2. Data enters TEE enclave — isolated from host OS, hypervisor, and admin
3. Model runs inference inside the enclave
4. Result is encrypted and returned
5. **Attestation report** proves the computation ran inside a genuine TEE

The key insight: **even the GPU provider cannot see the data being processed.** This is perfect for KYC/AML where regulations prohibit exposing PII to third parties.

### 6.3 Verification Methods

| Method | How | Hardware Required | Speed |
|--------|-----|-------------------|-------|
| **TEEML** | TEE attestation (Intel TDX + H100) | Intel TDX + H100/H200 | Fast |
| **OPML** | Optimistic ML — challenge/response | Any GPU | Medium |
| **ZKML** | Zero-knowledge proof of computation | Any GPU | Slow |

Currently, all marketplace services use **TeeML** verification.

### 6.4 Integration Pattern

```typescript
// When calling 0G Compute, sealed inference is automatic if the provider uses TEE
// The SDK handles attestation verification

const broker = await createZGComputeNetworkBroker(wallet);
const services = await broker.inference.listService();

// Filter for TEE-verified providers
const teeProviders = services.filter(s => s.verifiability === 'TeeML');

// Use a TEE provider for sensitive KYC inference
const headers = await broker.inference.getRequestHeaders(teeProviders[0].provider, prompt);
const response = await fetch(teeProviders[0].url + '/v1/chat/completions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify({
    model: teeProviders[0].model,
    messages: [{
      role: 'system',
      content: 'You are a KYC compliance checker. Evaluate the following identity documents.'
    }, {
      role: 'user',
      content: JSON.stringify(sensitiveKycData) // Safe — runs inside TEE
    }],
  }),
});

// Response includes attestation proof
const result = await response.json();
// result.verificationStatus === 'sealed_tee'
```

### 6.5 RWA/KYC Use Cases for Sealed Inference

1. **KYC Document Verification** — AI analyzes passport/ID images inside TEE, never exposing PII
2. **AML Risk Scoring** — Evaluate transaction patterns against watchlists without leaking customer data
3. **PEP (Politically Exposed Person) Screening** — Cross-reference against databases in privacy-preserving manner
4. **Sanctions Screening** — Match addresses against OFAC/EU lists inside enclave
5. **Policy Evaluation** — Evaluate compliance rules (refund eligibility, investment limits) without exposing business logic
6. **Document Classification** — Classify uploaded documents (proof of address, bank statements) in TEE

---

## 7. iNFTs & ERC-7857

### 7.1 Standard

ERC-7857 extends ERC-721 for tokenizing AI agents (and potentially RWAs) with encrypted metadata.

### 7.2 Core Functions

```solidity
interface IERC7857 is IERC721 {
    // Transfer with re-encryption of sealed metadata
    function transfer(
        address from,
        address to,
        uint256 tokenId,
        bytes calldata sealedKey,
        bytes calldata proof
    ) external;

    // Clone an AI agent/asset NFT
    function clone(
        address to,
        uint256 tokenId,
        bytes calldata sealedKey,
        bytes calldata proof
    ) external returns (uint256);

    // Authorize usage without transferring ownership
    function authorizeUsage(
        uint256 tokenId,
        address executor,
        bytes calldata permissions
    ) external;
}
```

### 7.3 Encryption

- **Symmetric:** AES-256-GCM for data encryption
- **Asymmetric:** RSA-4096 or ECC-P384 for key sealing
- **Oracle:** TEE-based re-encryption or ZKP circuit-based verification

### 7.4 RWA Relevance

- Tokenize real-world assets with **encrypted legal documents embedded in the NFT**
- Ownership proofs, compliance records, and KYC status sealed in the token
- Transfers trigger oracle-verified re-encryption — new owner gets access, old owner loses it
- `authorizeUsage` enables regulated access without ownership transfer (custody/fund managers)

---

## 8. Token & Economics

| Property | Value |
|----------|-------|
| Symbol | 0G |
| Type | Native gas token on 0G Chain |
| Uses | Gas fees, staking, compute payments, storage fees, DA fees |
| Bridge | XSwap (Chainlink CCIP) — Ethereum ↔ 0G |
| DEX | `hub.0g.ai/swap` (ETH, USDT, USDC pairs) |
| CEX | Binance, Bybit, KuCoin, Gate.io, Kraken, Bitget, MEXC, HTX, Upbit, LBank, HashKey |
| Wallets | MetaMask, SafePal, OKX Wallet, Rabby |

---

## 9. SDKs & Tools

| SDK/Tool | Language | Package | Purpose |
|----------|----------|---------|---------|
| 0g-ts-sdk | TypeScript | `@0gfoundation/0g-ts-sdk` | Storage upload/download, KV store |
| 0g-storage-client | Go | `github.com/0gfoundation/0g-storage-client` | Storage SDK + CLI |
| 0g-serving-broker | TypeScript | `@0glabs/0g-serving-broker` | Compute inference/fine-tuning SDK + CLI |
| 0g-da-client | Go/Docker | `github.com/0gfoundation/0g-da-client` | DA blob submission sidecar |
| 0g-da-rust-sdk | Rust | `github.com/0glabs/0g-da-rust-sdk` | DA blob disperse/retrieve |
| 0g-python-api | Python | `zerog_python_api` | Storage (prototype only, not production) |
| 0g-da-encoder | Rust | `github.com/0gfoundation/0g-da-encoder` | DA encoding (GPU-accelerated) |
| 0g-da-retriever | Go | `github.com/0gfoundation/0g-da-retriever` | DA blob retrieval |
| 0g-storage-contracts | Solidity | `github.com/0gfoundation/0g-storage-contracts` | Storage smart contracts |
| 0g-serving-contract | Solidity | `github.com/0gfoundation/0g-serving-contract` | Compute/serving smart contracts |

### Starter Kits

| Kit | Language | Repo |
|-----|----------|------|
| Compute Starter | TypeScript | `github.com/0gfoundation/0g-compute-ts-starter-kit` |
| Storage Starter (TS) | TypeScript | `github.com/0gfoundation/0g-storage-ts-starter-kit` |
| Storage Starter (Go) | Go | `github.com/0gfoundation/0g-storage-go-starter-kit` |

---

## 10. RWA + KYC Integration Patterns

### 10.1 Architecture: RWA Platform on 0G

```
┌─────────────────────────────────────────────────────────┐
│                    RWA Platform                          │
├──────────┬──────────┬───────────┬──────────┬────────────┤
│  KYC     │  Asset   │  Compliance│ Trading  │  Reporting │
│  Module  │  Registry│  Engine    │ Engine   │  Module    │
└────┬─────┴────┬─────┴─────┬─────┴────┬─────┴──────┬─────┘
     │          │           │          │            │
     ▼          ▼           ▼          ▼            ▼
┌─────────┐ ┌────────┐ ┌─────────┐ ┌────────┐ ┌────────┐
│0G Sealed│ │0G Chain│ │0G Sealed│ │0G Chain│ │0G      │
│Inference│ │(EVM)   │ │Inference│ │(EVM)   │ │Storage │
│(KYC AI) │ │(Tokens)│ │(AML AI) │ │(Trading│ │(Audit  │
└─────────┘ └────────┘ └─────────┘ └────────┘ │Trail)  │
                                               └────────┘
     └──────────────────────┬───────────────────────┘
                            │
                    ┌───────▼────────┐
                    │  0G DA Layer   │
                    │  (Event Stream)│
                    └────────────────┘
```

### 10.2 KYC Document Storage

```typescript
// 1. User uploads KYC documents (passport, proof of address, etc.)
// 2. Encrypt locally before uploading to 0G Storage
// 3. Store root hash in your database
// 4. Only authorized parties can decrypt

import crypto from 'crypto';
import { Indexer, ZgFile } from '@0gfoundation/0g-ts-sdk';
import { writeFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

interface KycDocument {
  userId: string;
  documentType: 'passport' | 'drivers_license' | 'proof_of_address' | 'bank_statement';
  data: Buffer;           // Raw document bytes
  metadata: {
    country: string;
    expiryDate?: string;
    documentNumber?: string;  // Hashed, not plaintext
  };
}

async function storeKycDocument(doc: KycDocument, encryptionKey: Buffer): Promise<{
  rootHash: string;
  storedAt: string;
}> {
  // Step 1: Encrypt the document
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(doc.data), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const envelope = {
    version: 1,
    algorithm: 'aes-256-gcm',
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
    ciphertext: encrypted.toString('base64'),
    metadata: {
      userId: doc.userId,
      documentType: doc.documentType,
      country: doc.metadata.country,
      storedAt: new Date().toISOString(),
    },
  };

  // Step 2: Write to temp file
  const tmpPath = path.join(tmpdir(), `kyc-${Date.now()}.json`);
  writeFileSync(tmpPath, JSON.stringify(envelope));

  // Step 3: Upload to 0G Storage (immutable)
  const indexer = new Indexer('https://indexer-storage-turbo.0g.ai');
  const file = await ZgFile.fromFilePath(tmpPath);
  const [tree] = await file.merkleTree();
  const rootHash = tree.rootHash();

  const [tx, err] = await indexer.upload(file, 'https://evmrpc.0g.ai', signer);
  if (err) throw err;

  await file.close();
  unlinkSync(tmpPath);

  // Step 4: Store reference in your database
  // db.kycDocuments.create({ userId, documentType, rootHash, storedAt })

  return { rootHash, storedAt: envelope.metadata.storedAt };
}
```

### 10.3 On-Chain KYC Status Registry

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract KYCRegistry is AccessControl {
    bytes32 public constant KYC_VERIFIER_ROLE = keccak256("KYC_VERIFIER");

    enum KYCLevel { NONE, BASIC, ENHANCED, FULL }

    struct KYCRecord {
        KYCLevel level;
        uint256 verifiedAt;
        uint256 expiresAt;
        bytes32 documentHash;       // Hash of encrypted doc on 0G Storage
        string storageRootHash;     // 0G Storage root hash for audit
        bool sanctionsCleared;
        bool pepCleared;
    }

    mapping(address => KYCRecord) public records;

    event KYCVerified(address indexed user, KYCLevel level, string storageRootHash);
    event KYCRevoked(address indexed user, string reason);
    event KYCExpired(address indexed user);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(KYC_VERIFIER_ROLE, msg.sender);
    }

    function verify(
        address user,
        KYCLevel level,
        uint256 validityPeriod,
        bytes32 documentHash,
        string calldata storageRootHash,
        bool sanctionsCleared,
        bool pepCleared
    ) external onlyRole(KYC_VERIFIER_ROLE) {
        require(level != KYCLevel.NONE, "Invalid KYC level");
        require(sanctionsCleared, "Sanctions check required");

        records[user] = KYCRecord({
            level: level,
            verifiedAt: block.timestamp,
            expiresAt: block.timestamp + validityPeriod,
            documentHash: documentHash,
            storageRootHash: storageRootHash,
            sanctionsCleared: sanctionsCleared,
            pepCleared: pepCleared
        });

        emit KYCVerified(user, level, storageRootHash);
    }

    function isVerified(address user) external view returns (bool) {
        KYCRecord memory r = records[user];
        return r.level != KYCLevel.NONE && r.expiresAt > block.timestamp;
    }

    function getLevel(address user) external view returns (KYCLevel) {
        KYCRecord memory r = records[user];
        if (r.expiresAt <= block.timestamp) return KYCLevel.NONE;
        return r.level;
    }

    function requireKYC(address user, KYCLevel minLevel) external view {
        KYCRecord memory r = records[user];
        require(r.level >= minLevel, "Insufficient KYC level");
        require(r.expiresAt > block.timestamp, "KYC expired");
        require(r.sanctionsCleared, "Sanctions check failed");
    }

    function revoke(address user, string calldata reason) external onlyRole(KYC_VERIFIER_ROLE) {
        records[user].level = KYCLevel.NONE;
        emit KYCRevoked(user, reason);
    }
}
```

### 10.4 RWA Token with KYC Gating

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface IKYCRegistry {
    enum KYCLevel { NONE, BASIC, ENHANCED, FULL }
    function requireKYC(address user, KYCLevel minLevel) external view;
    function isVerified(address user) external view returns (bool);
}

contract RWAToken is ERC20, Ownable {
    IKYCRegistry public kycRegistry;
    IKYCRegistry.KYCLevel public requiredLevel;

    // 0G Storage root hash for the asset's legal documents
    string public assetDocumentHash;

    constructor(
        string memory name,
        string memory symbol,
        address _kycRegistry,
        IKYCRegistry.KYCLevel _requiredLevel,
        string memory _assetDocumentHash
    ) ERC20(name, symbol) Ownable(msg.sender) {
        kycRegistry = IKYCRegistry(_kycRegistry);
        requiredLevel = _requiredLevel;
        assetDocumentHash = _assetDocumentHash;
    }

    function _update(address from, address to, uint256 amount) internal override {
        // Skip checks for minting (from = 0) and burning (to = 0)
        if (from != address(0)) {
            kycRegistry.requireKYC(from, requiredLevel);
        }
        if (to != address(0)) {
            kycRegistry.requireKYC(to, requiredLevel);
        }
        super._update(from, to, amount);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        kycRegistry.requireKYC(to, requiredLevel);
        _mint(to, amount);
    }
}
```

### 10.5 Compliance Audit Trail

```typescript
// Every compliance-relevant event gets stored immutably on 0G Storage
// + optionally posted to 0G DA for real-time monitoring

interface ComplianceEvent {
  eventType: 'kyc_submitted' | 'kyc_verified' | 'kyc_rejected' | 'kyc_expired'
    | 'aml_check_passed' | 'aml_check_failed' | 'sanctions_hit'
    | 'pep_flagged' | 'transfer_blocked' | 'transfer_approved'
    | 'document_uploaded' | 'document_verified';
  userId: string;
  timestamp: string;
  details: Record<string, unknown>;
  operator?: string;          // Who performed the action
  regulatoryBasis?: string;   // Which regulation requires this
}

async function recordComplianceEvent(event: ComplianceEvent): Promise<string> {
  // 1. Store immutably on 0G Storage
  const rootHash = await uploadJsonTo0GStorage(event, encryptionKey);

  // 2. Anchor hash on 0G Chain (optional — for chain-verifiable audit trail)
  await anchorOnChain(rootHash, event.eventType);

  // 3. Post to DA layer (fire-and-forget, for real-time monitoring)
  postDAEvent(event.eventType, { rootHash, userId: event.userId });

  // 4. Store reference in local DB
  await db.complianceLog.create({
    data: {
      eventType: event.eventType,
      userId: event.userId,
      storageRootHash: rootHash,
      timestamp: event.timestamp,
    },
  });

  return rootHash;
}
```

### 10.6 Privacy-Preserving KYC with Sealed Inference

```typescript
// Use 0G Sealed Inference for KYC verification
// Sensitive documents are processed inside TEE — the compute provider never sees them

async function verifyKycWithSealedInference(
  documentImage: Buffer,
  selfieImage: Buffer,
  documentType: string,
): Promise<{
  verified: boolean;
  confidence: number;
  riskLevel: 'low' | 'medium' | 'high';
  flags: string[];
  verificationMethod: 'sealed_tee';
}> {
  const broker = await createZGComputeNetworkBroker(wallet);
  const services = await broker.inference.listService();

  // Find a TEE-verified vision model
  const teeVisionProvider = services.find(
    s => s.verifiability === 'TeeML' && s.model.includes('vl')
  );
  if (!teeVisionProvider) throw new Error('No TEE vision provider available');

  // Build the prompt
  const prompt = {
    role: 'user',
    content: [
      { type: 'text', text: `Verify this ${documentType}. Check: 1) Document authenticity indicators, 2) Face match with selfie, 3) Expiry date validity, 4) Red flags (tampering, inconsistencies). Return JSON: { verified, confidence, riskLevel, flags }` },
      { type: 'image_url', url: `data:image/jpeg;base64,${documentImage.toString('base64')}` },
      { type: 'image_url', url: `data:image/jpeg;base64,${selfieImage.toString('base64')}` },
    ],
  };

  const headers = await broker.inference.getRequestHeaders(
    teeVisionProvider.provider, JSON.stringify(prompt)
  );

  const response = await fetch(teeVisionProvider.url + '/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({
      model: teeVisionProvider.model,
      messages: [prompt],
      response_format: { type: 'json_object' },
    }),
  });

  const result = await response.json();
  const parsed = JSON.parse(result.choices[0].message.content);

  return {
    ...parsed,
    verificationMethod: 'sealed_tee',
  };
}
```

### 10.7 Full KYC Flow

```
User Submits KYC Documents
         │
         ▼
┌──────────────────────┐
│ 1. Encrypt Documents │  (AES-256-GCM, client-side)
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ 2. Upload to         │  Root hash = permanent reference
│    0G Storage        │  Documents are immutable, encrypted
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ 3. Sealed Inference  │  TEE-verified AI checks:
│    (0G Compute)      │  - Document authenticity
│                      │  - Face matching
│                      │  - Data extraction (name, DOB, address)
│                      │  - PII never leaves enclave
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ 4. Sanctions/PEP     │  TEE-verified screening:
│    Screening         │  - OFAC/EU sanctions lists
│    (0G Compute)      │  - PEP database check
│                      │  - Adverse media scan
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ 5. On-Chain KYC      │  Smart contract on 0G Chain:
│    Registry Update   │  - Record KYC level
│    (0G Chain)        │  - Link to 0G Storage root hash
│                      │  - Set expiry
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ 6. Compliance Event  │  Immutable audit trail:
│    to 0G Storage     │  - Event type, timestamp, operator
│    + DA Layer        │  - Storage root hash reference
│                      │  - DA for real-time monitoring
└──────────────────────┘
```

---

## 11. Contract Addresses Reference

### 0G Chain — Storage Contracts

| Contract | Mainnet | Testnet |
|----------|---------|---------|
| Flow | `0x62D4144dB0F0a6fBBaeb6296c785C71B3D57C526` | `0x22E03a6A89B950F1c82ec5e74F8eCa321a105296` |
| Mine | `0xCd01c5Cd953971CE4C2c9bFb95610236a7F414fe` | `0x00A9E9604b0538e06b268Fb297Df333337f9593b` |
| Reward | `0x457aC76B58ffcDc118AABD6DbC63ff9072880870` | `0xA97B57b4BdFEA2D0a25e535bd849ad4e6C440A69` |

### 0G Chain — System Contracts

| Contract | Address |
|----------|---------|
| DASigners (precompile) | `0x0000000000000000000000000000000000001000` |
| Wrapped0GBase (precompile) | `0x0000000000000000000000000000000000001002` |
| W0G Token | `0x1Cd0690fF9a693f5EF2dD976660a8dAFc81A109c` |
| Staking | `0xea224dBB52F57752044c0C86aD50930091F561B9` |

### 0G Chain — DA Contracts

| Contract | Testnet |
|----------|---------|
| DAEntrance | `0xE75A073dA5bb7b0eC622170Fd268f35E675a957B` |

### Storage Indexer URLs

| Network | URL |
|---------|-----|
| Mainnet (Turbo) | `https://indexer-storage-turbo.0g.ai` |
| Mainnet (Standard) | `https://indexer-storage.0g.ai` |
| Testnet (Turbo) | `https://indexer-storage-testnet-turbo.0g.ai` |
| Testnet (Standard) | `https://indexer-storage-testnet-standard.0g.ai` |

---

## 12. Network Reference

### RPCs

| Network | RPC URL |
|---------|---------|
| 0G Mainnet | `https://evmrpc.0g.ai` |
| 0G Galileo Testnet | `https://evmrpc-testnet.0g.ai` |

### Block Explorers

| Explorer | URL |
|----------|-----|
| ChainScan (Mainnet) | `https://chainscan.0g.ai` |
| ChainScan (Testnet) | `https://chainscan-galileo.0g.ai` |
| StorageScan (Mainnet) | `https://storagescan.0g.ai` |
| StorageScan (Testnet) | `https://storagescan-galileo.0g.ai` |
| Ecosystem Explorer | `https://explorer.0g.ai` |

### Faucets (Testnet Only)

- Primary: `https://faucet.0g.ai`
- Google Cloud: `https://cloud.google.com/application/web3/faucet/0g/galileo`
- Limit: 0.1 0G per wallet per day

### Bridges

- XSwap (Chainlink CCIP): Ethereum ↔ 0G
- 0G Hub Swap: `hub.0g.ai/swap`

---

## 13. Architecture Patterns & Best Practices

### 13.1 Graceful Degradation

Always design your integration so it works **with or without 0G.** Use a feature flag:

```typescript
const ZERO_G_ENABLED = process.env.ZERO_G_ENABLED === 'true';

async function storeDocument(doc: Buffer) {
  // Always store in your primary DB
  const record = await db.documents.create({ data: doc });

  // Optionally replicate to 0G
  if (ZERO_G_ENABLED) {
    try {
      const rootHash = await uploadTo0GStorage(doc);
      await db.documents.update({ where: { id: record.id }, data: { storageRootHash: rootHash } });
    } catch (err) {
      logger.warn('0G Storage upload failed (non-critical)', err);
      // Continue — the document is still in your primary DB
    }
  }

  return record;
}
```

### 13.2 Idempotent Operations

0G Storage uploads are **not idempotent** — uploading the same data twice produces two separate entries. Hash your payload and check before uploading:

```typescript
import crypto from 'crypto';

async function publishOnce(data: unknown, entityKey: string) {
  const hash = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');

  // Check if we already published this exact payload
  const existing = await db.artifacts.findFirst({
    where: { entityKey, payloadHash: hash },
  });
  if (existing) return existing; // Skip — already published

  // Upload
  const rootHash = await uploadTo0GStorage(data);
  return db.artifacts.create({ data: { entityKey, payloadHash: hash, rootHash } });
}
```

### 13.3 Fire-and-Forget DA

DA events should never block your main flow. Use the pattern:

```typescript
function postDAEvent(type: string, payload: unknown) {
  // void = fire-and-forget, don't await
  void disperseBlob(type, payload).catch(err => {
    logger.warn('DA event failed (non-critical):', err.message);
  });
}
```

### 13.4 Encryption Before Storage

0G Storage is **public by default.** Anyone with the root hash can download. For any sensitive data:

1. Encrypt with AES-256-GCM **before** uploading
2. Store the encryption key separately (HSM, KMS, or env var)
3. The root hash is safe to share — it's just a Merkle tree root, not a decryption key

### 13.5 Timeouts and Retries

```typescript
const STORAGE_TIMEOUT_MS = 45_000;  // 45 seconds for uploads/downloads
const CHAIN_TIMEOUT_MS = 45_000;    // 45 seconds for on-chain writes
const COMPUTE_TIMEOUT_MS = 60_000;  // 60 seconds for inference

// Use AbortSignal for HTTP calls
const controller = new AbortController();
setTimeout(() => controller.abort(), STORAGE_TIMEOUT_MS);
```

### 13.6 Environment Variables Template

```bash
# === 0G Master Toggle ===
ZERO_G_ENABLED=true

# === 0G Chain ===
ZERO_G_CHAIN_RPC_URL=https://evmrpc.0g.ai
ZERO_G_CHAIN_ID=16661
ZERO_G_CHAIN_PRIVATE_KEY=0x...           # Signer wallet for on-chain writes

# === 0G Storage ===
ZERO_G_STORAGE_INDEXER_URL=https://indexer-storage-turbo.0g.ai
ZERO_G_STORAGE_FLOW_ADDRESS=0x62D4144dB0F0a6fBBaeb6296c785C71B3D57C526
ZERO_G_STORAGE_ENCRYPTION_KEY=           # 32-byte hex key for encrypting sensitive data
ZERO_G_STORAGE_STREAM_ID=               # For KV layer writes (create once, reuse)

# === 0G Compute ===
ZERO_G_COMPUTE_ENABLED=true
ZERO_G_COMPUTE_PROVIDER=                 # Provider wallet address
ZERO_G_COMPUTE_BASE_URL=                 # Provider's OpenAI-compatible endpoint
ZERO_G_COMPUTE_API_KEY=                  # Auth token
ZERO_G_COMPUTE_MODEL=deepseek-chat-v3-0324

# === 0G DA ===
ZERO_G_DA_ENABLED=false
ZERO_G_DA_GRPC_URL=localhost:51001       # DA sidecar gRPC

# === 0G Sealed Inference ===
ZERO_G_SEALED_INFERENCE_ENABLED=true     # Enable TEE-backed compute

# === Explorers (for linking in UI) ===
ZERO_G_CHAINSCAN_URL=https://chainscan.0g.ai
ZERO_G_STORAGESCAN_URL=https://storagescan.0g.ai
```

### 13.7 What Goes Where

| Data Type | 0G Component | Layer | Encrypted? |
|-----------|-------------|-------|-----------|
| KYC documents (passport, ID) | Storage | Log (immutable) | Yes (AES-256-GCM) |
| KYC verification status | Chain | Smart contract | No (public) |
| KYC status pointer | Storage | KV (mutable) | No |
| Compliance audit events | Storage + DA | Log + DA blob | Yes (Storage), No (DA) |
| RWA token metadata | Chain | Smart contract | No |
| Legal documents for RWA | Storage | Log | Yes |
| AML/sanctions results | Compute (Sealed) | TEE | N/A (in-memory only) |
| User risk scores | Compute (Sealed) | TEE | N/A (in-memory only) |
| Transaction history | Storage + Chain | Log + contract | Optional |
| Asset valuation reports | Storage | Log | Yes |
| Regulatory filings | Storage | Log | Yes |
