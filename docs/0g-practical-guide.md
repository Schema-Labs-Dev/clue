# 0G Practical Guide — For Humans and AI Agents

> Simple, no-bullshit guide to understanding and using the 0G network.
> Written so both a developer AND an AI agent can follow it.

---

## What Is 0G in 30 Seconds

0G is like AWS but decentralized. It gives you four things:

1. **Storage** — Upload files/data that nobody can tamper with (think S3 but immutable and decentralized)
2. **Chain** — An EVM blockchain where you deploy Solidity contracts (think Ethereum but faster, 11K TPS)
3. **Compute** — Rent GPUs to run AI models (think OpenAI API but decentralized, runs DeepSeek, Qwen, GLM)
4. **DA** — Data availability for rollups (think Celestia competitor, 50 Gbps)

You can use each piece independently. Your app on Ethereum/Base/Polygon can use 0G Storage without touching 0G Chain.

---

## How Each Piece Works (Plain English)

### Storage — "Upload once, verify forever"

**What it does:** You upload a file (JSON, PDF, image, whatever). 0G splits it across multiple nodes with erasure coding (30% of nodes can die and your data survives). You get back a `rootHash` — a Merkle tree root that uniquely identifies your data. Anyone with the rootHash can download and cryptographically verify the data hasn't been tampered with.

**Two layers:**
- **Log (immutable)** — Write once, read forever. Like a blockchain for files. Perfect for receipts, legal docs, KYC records.
- **KV (mutable)** — Key-value store you can update. Like Redis but decentralized. Perfect for "latest status" pointers.

**The catch:** Storage is PUBLIC. Anyone with the rootHash can download. For sensitive data, encrypt BEFORE uploading (AES-256-GCM).

**Cost:** Cheap. Paid in 0G tokens, based on file size.

### Chain — "Ethereum but faster"

**What it does:** Full EVM chain. Deploy the same Solidity code you'd deploy on Ethereum. Sub-second finality, 11K TPS.

- Chain ID: `16661` (mainnet), `16602` (testnet)
- RPC: `https://evmrpc.0g.ai`
- Gas token: 0G (native, 18 decimals)
- Explorer: `https://chainscan.0g.ai`

**Important:** Set `evmVersion: "cancun"` in your compiler or deployment fails.

**Sending tokens is identical to sending ETH** — it's a standard EVM `sendTransaction`.

### Compute — "OpenAI API but decentralized"

**What it does:** GPU providers register their services on-chain. You deposit 0G tokens, pick a provider, and call their inference endpoint. The API is OpenAI-compatible (`/v1/chat/completions`).

**Available models:** DeepSeek V3.1, GLM-5, Qwen 2.5 72B (vision), Whisper (speech-to-text), Flux (images).

**Sealed Inference (TEE):** Some providers run inside Intel TDX + H100 GPU hardware enclaves. The AI processes your data without the provider ever seeing it. Perfect for KYC/PII — the GPU owner literally cannot access your data.

**How payment works:**
1. Create a ledger (min 3 0G, one-time)
2. Fund a provider's sub-account (min 1 0G)
3. Each request gets a single-use auth header from the SDK
4. Provider deducts tokens per request based on token count

### DA — "Data availability for rollups"

**What it does:** If you're building an L2/rollup, DA is where you post transaction data so it's available for verification. 0G DA does 50 Gbps (orders of magnitude faster than Celestia/EigenDA).

**Most apps don't need DA directly.** It's for rollup builders. You can use it for event streaming (fire-and-forget immutable event logs) but Storage is simpler for most use cases.

---

## Getting Started — Step by Step

### Step 1: Get a Wallet

Any EVM wallet works — MetaMask, Rabby, OKX Wallet, SafePal.

Add 0G Mainnet:
```
Network Name: 0G Mainnet
RPC URL: https://evmrpc.0g.ai
Chain ID: 16661
Currency Symbol: 0G
Block Explorer: https://chainscan.0g.ai
```

For testnet:
```
Network Name: 0G Galileo Testnet
RPC URL: https://evmrpc-testnet.0g.ai
Chain ID: 16602
Currency Symbol: A0GI
Block Explorer: https://chainscan-galileo.0g.ai
```

### Step 2: Get 0G Tokens

**Testnet:**
- Go to https://faucet.0g.ai
- Paste your address
- Get 0.1 A0GI per day
- Alternative: https://cloud.google.com/application/web3/faucet/0g/galileo

**Mainnet:**
- Buy 0G on Binance, Bybit, KuCoin, Gate.io, Kraken, Bitget, MEXC, or others
- Withdraw to your 0G Chain address (select 0G network when withdrawing)
- Or bridge from Ethereum via XSwap (Chainlink CCIP) at the 0G Hub
- Or swap at `hub.0g.ai/swap`

### Step 3: Send 0G Tokens

It's just a normal EVM transfer:

**MetaMask:** Add the 0G network, click Send, paste recipient address, enter amount.

**Programmatic (TypeScript):**
```typescript
import { createWalletClient, http, parseEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

const account = privateKeyToAccount('0xYOUR_PRIVATE_KEY');

const client = createWalletClient({
  account,
  chain: {
    id: 16661,
    name: '0G Mainnet',
    nativeCurrency: { name: '0G', symbol: '0G', decimals: 18 },
    rpcUrls: { default: { http: ['https://evmrpc.0g.ai'] } },
  },
  transport: http('https://evmrpc.0g.ai'),
});

const hash = await client.sendTransaction({
  to: '0xRECIPIENT_ADDRESS',
  value: parseEther('7'),  // Send 7 0G
});

console.log('TX hash:', hash);
// View at: https://chainscan.0g.ai/tx/<hash>
```

**Using cast (Foundry CLI):**
```bash
cast send 0xRECIPIENT_ADDRESS \
  --value 7ether \
  --rpc-url https://evmrpc.0g.ai \
  --private-key $PRIVATE_KEY
```

### Step 4: Check Your Balance

```bash
# Using cast
cast balance 0xYOUR_ADDRESS --rpc-url https://evmrpc.0g.ai

# Or in browser
# https://chainscan.0g.ai/address/0xYOUR_ADDRESS
```

---

## Using 0G Storage

### Install

```bash
npm install @0gfoundation/0g-ts-sdk ethers
```

### Upload JSON

```typescript
import { Indexer, ZgFile } from '@0gfoundation/0g-ts-sdk';
import { ethers } from 'ethers';
import { writeFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

const INDEXER = 'https://indexer-storage-turbo.0g.ai';
const RPC = 'https://evmrpc.0g.ai';

const provider = new ethers.JsonRpcProvider(RPC);
const signer = new ethers.Wallet(PRIVATE_KEY, provider);
const indexer = new Indexer(INDEXER);

// Prepare data
const data = { hello: 'world', timestamp: Date.now() };
const tmpPath = path.join(tmpdir(), `upload-${Date.now()}.json`);
writeFileSync(tmpPath, JSON.stringify(data));

// Upload
const file = await ZgFile.fromFilePath(tmpPath);
const [tree] = await file.merkleTree();
const rootHash = tree.rootHash();

const [tx, err] = await indexer.upload(file, RPC, signer);
if (err) throw err;

await file.close();
unlinkSync(tmpPath);

console.log('Root hash:', rootHash);
console.log('View at:', `https://storagescan.0g.ai/file/${rootHash}`);
```

### Download

```typescript
const indexer = new Indexer('https://indexer-storage-turbo.0g.ai');

const err = await indexer.download(rootHash, '/tmp/output.json', true); // true = verify proof
if (err) throw err;

const data = JSON.parse(await readFile('/tmp/output.json', 'utf8'));
```

### Encrypt Before Upload (for sensitive data)

```typescript
import crypto from 'crypto';

const key = crypto.randomBytes(32); // Save this key securely!
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const encrypted = Buffer.concat([cipher.update(JSON.stringify(sensitiveData)), cipher.final()]);

const envelope = {
  algorithm: 'aes-256-gcm',
  iv: iv.toString('hex'),
  authTag: cipher.getAuthTag().toString('hex'),
  ciphertext: encrypted.toString('base64'),
};

// Upload `envelope` as JSON — it's gibberish without the key
```

### CLI (Go)

```bash
# Install
git clone https://github.com/0gfoundation/0g-storage-client.git
cd 0g-storage-client && go build

# Upload
./0g-storage-client upload \
  --url https://evmrpc.0g.ai \
  --key $PRIVATE_KEY \
  --indexer https://indexer-storage-turbo.0g.ai \
  --file ./my-file.json

# Download with proof
./0g-storage-client download \
  --indexer https://indexer-storage-turbo.0g.ai \
  --root 0xabc123... \
  --file ./downloaded.json \
  --proof
```

---

## Using 0G Compute

### Install

```bash
npm install @0glabs/0g-serving-broker ethers
```

### Setup and Fund

```typescript
import { createZGComputeNetworkBroker } from '@0glabs/0g-serving-broker';
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider('https://evmrpc.0g.ai');
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
const broker = await createZGComputeNetworkBroker(wallet);

// One-time: create ledger (min 3 0G)
await broker.ledger.addLedger(3);

// Fund a specific provider
await broker.ledger.transferFund(providerAddress, 'inference', 5);

// Acknowledge provider (one-time per provider)
await broker.inference.acknowledgeProviderSigner(providerAddress);
```

### Make an Inference Call

```typescript
// Get fresh auth headers (single-use)
const prompt = 'What is the capital of France?';
const headers = await broker.inference.getRequestHeaders(providerAddress, prompt);

// Call the provider's OpenAI-compatible endpoint
const response = await fetch(`${providerUrl}/v1/chat/completions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify({
    model: 'deepseek-chat-v3-0324',
    messages: [{ role: 'user', content: prompt }],
  }),
});

const result = await response.json();
console.log(result.choices[0].message.content);
```

### Or Use OpenAI SDK Directly

If the provider supports proxy mode:

```typescript
import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: `${providerUrl}/v1/proxy`,
  apiKey: 'app-sk-YOUR_SECRET',
});

const completion = await client.chat.completions.create({
  model: 'deepseek-chat-v3-0324',
  messages: [{ role: 'user', content: 'Hello!' }],
});
```

### CLI

```bash
# Install globally
npm install -g @0glabs/0g-serving-broker

# Setup
0g-compute-cli setup-network
0g-compute-cli login

# Fund
0g-compute-cli deposit --amount 10
0g-compute-cli get-account

# Discover providers
0g-compute-cli inference list-providers

# Use a provider
0g-compute-cli inference acknowledge-provider --provider 0xABC...
0g-compute-cli transfer-fund --provider 0xABC... --amount 5
0g-compute-cli inference get-secret --provider 0xABC...

# Manage funds
0g-compute-cli retrieve-fund
0g-compute-cli refund --amount 5
```

---

## Deploying Smart Contracts

### Hardhat

```javascript
// hardhat.config.js
module.exports = {
  networks: {
    '0g-mainnet': {
      url: 'https://evmrpc.0g.ai',
      chainId: 16661,
      accounts: [process.env.PRIVATE_KEY],
    },
    '0g-testnet': {
      url: 'https://evmrpc-testnet.0g.ai',
      chainId: 16602,
      accounts: [process.env.PRIVATE_KEY],
    },
  },
  solidity: {
    version: '0.8.19',
    settings: {
      evmVersion: 'cancun',  // DO NOT FORGET THIS
      optimizer: { enabled: true, runs: 200 },
    },
  },
};
```

```bash
npx hardhat run scripts/deploy.js --network 0g-mainnet

npx hardhat verify --network 0g-mainnet <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

### Foundry

```bash
forge create --rpc-url https://evmrpc.0g.ai \
  --private-key $PRIVATE_KEY \
  --evm-version cancun \
  src/MyContract.sol:MyContract

forge verify-contract <ADDRESS> src/MyContract.sol:MyContract \
  --etherscan-api-key <KEY> \
  --verifier-url https://chainscan.0g.ai/open/api \
  --chain-id 16661
```

---

## Using 0G DA (Data Availability)

Most apps don't need this directly. It's for:
- Building rollups/L2s that need cheap DA
- Fire-and-forget event streaming

### Setup DA Client (Docker)

```bash
git clone https://github.com/0gfoundation/0g-da-client.git
cd 0g-da-client
docker build -t 0g-da-client -f combined.Dockerfile .
docker run -d --env-file envfile.env --name 0g-da-client \
  -v ./run:/runtime -p 51001:51001 0g-da-client combined
```

The DA client runs as a sidecar and exposes gRPC on port 51001.

### Post a Blob

```typescript
// Using gRPC client
const data = Buffer.from(JSON.stringify({
  eventType: 'kyc_verified',
  userId: 'user_123',
  timestamp: Date.now(),
}));

// Fire-and-forget — don't block your main flow
client.disperseBlob({ data }, (err, reply) => {
  if (err) console.warn('DA post failed (non-critical):', err.message);
  else console.log('Blob dispersed:', reply.requestId);
});
```

### Rollup Integration

0G DA works as DA backend for:
- OP Stack (via `0g-da-op-plasma` sidecar)
- Arbitrum Nitro
- Caldera RaaS
- EigenLayer AVS

---

## Environment Variables Template

```bash
# === Master Toggle ===
ZERO_G_ENABLED=true

# === 0G Chain ===
ZERO_G_CHAIN_RPC_URL=https://evmrpc.0g.ai
ZERO_G_CHAIN_ID=16661
ZERO_G_CHAIN_PRIVATE_KEY=0x...           # Your deployer/signer wallet
ZERO_G_CHAINSCAN_URL=https://chainscan.0g.ai

# === 0G Storage ===
ZERO_G_STORAGE_INDEXER_URL=https://indexer-storage-turbo.0g.ai
ZERO_G_STORAGE_FLOW_ADDRESS=0x62D4144dB0F0a6fBBaeb6296c785C71B3D57C526
ZERO_G_STORAGE_ENCRYPTION_KEY=           # 32-byte hex for encrypting before upload
ZERO_G_STORAGE_STREAM_ID=               # For KV writes (create once, reuse)
ZERO_G_STORAGESCAN_URL=https://storagescan.0g.ai

# === 0G Compute (optional) ===
ZERO_G_COMPUTE_ENABLED=true
ZERO_G_COMPUTE_PROVIDER=                 # Provider wallet address
ZERO_G_COMPUTE_BASE_URL=                 # Provider endpoint
ZERO_G_COMPUTE_API_KEY=                  # app-sk-... auth token
ZERO_G_COMPUTE_MODEL=deepseek-chat-v3-0324

# === 0G DA (optional) ===
ZERO_G_DA_ENABLED=false
ZERO_G_DA_GRPC_URL=localhost:51001

# === Sealed Inference (optional) ===
ZERO_G_SEALED_INFERENCE_ENABLED=false
```

---

## Common Gotchas

| Gotcha | Solution |
|--------|----------|
| Contract deploy fails silently | Set `evmVersion: "cancun"` in compiler settings |
| Storage data is public | Encrypt with AES-256-GCM BEFORE uploading |
| Duplicate uploads waste tokens | Hash your payload, check DB before uploading |
| Compute deposit minimum is 3 0G | Deposit at least 3 0G to the ledger contract |
| Compute auth headers expire | Generate fresh headers per request via SDK |
| Faucet gives only 0.1/day | Plan accordingly or use multiple wallets for testing |
| Turbo indexer is faster | Use `indexer-storage-turbo.0g.ai` not `indexer-storage.0g.ai` |
| DA sidecar not running | DA posts fail silently — check Docker container is up |
| Chain ID confusion | Mainnet=16661, Testnet=16602. Double check wallet network |
| ethers v6 required | `@0gfoundation/0g-ts-sdk` needs `ethers@6.x`, not v5 |

---

## Quick Reference — All URLs

| What | URL |
|------|-----|
| Mainnet RPC | `https://evmrpc.0g.ai` |
| Testnet RPC | `https://evmrpc-testnet.0g.ai` |
| Chain Explorer (Mainnet) | `https://chainscan.0g.ai` |
| Chain Explorer (Testnet) | `https://chainscan-galileo.0g.ai` |
| Storage Explorer | `https://storagescan.0g.ai` |
| Mainnet Indexer (Turbo) | `https://indexer-storage-turbo.0g.ai` |
| Testnet Indexer (Turbo) | `https://indexer-storage-testnet-turbo.0g.ai` |
| Storage Flow Contract (Mainnet) | `0x62D4144dB0F0a6fBBaeb6296c785C71B3D57C526` |
| Faucet (Testnet) | `https://faucet.0g.ai` |
| Google Faucet | `https://cloud.google.com/application/web3/faucet/0g/galileo` |
| DEX Swap | `hub.0g.ai/swap` |
| Docs | `https://docs.0g.ai` |
| GitHub | `https://github.com/0gfoundation` |
| Discord | `https://discord.com/invite/0glabs` |
| Whitepaper | `https://docs.0g.ai/whitepaper.pdf` |

---

## Quick Reference — All SDKs

| Package | Install | Purpose |
|---------|---------|---------|
| `@0gfoundation/0g-ts-sdk` | `npm install @0gfoundation/0g-ts-sdk ethers` | Storage (upload, download, KV) |
| `@0glabs/0g-serving-broker` | `npm install @0glabs/0g-serving-broker ethers` | Compute (inference, fine-tuning) |
| Go storage client | `go get github.com/0gfoundation/0g-storage-client` | Storage CLI + SDK |
| DA client | Docker (`0g-da-client`) | Data availability sidecar |

---

## For AI Agents: Integration Decision Tree

```
What do you need to do?
│
├── Store data immutably?
│   └── Use 0G Storage (Log layer)
│       ├── Sensitive data? → Encrypt first (AES-256-GCM)
│       └── Public data? → Upload directly
│
├── Track mutable state?
│   └── Use 0G Storage (KV layer)
│       └── Create a streamId, write key-value pairs
│
├── Run AI inference?
│   ├── Sensitive/private data?
│   │   └── Use 0G Sealed Inference (TEE provider)
│   └── General inference?
│       └── Use 0G Compute (any provider)
│
├── Deploy smart contracts?
│   └── Use 0G Chain (EVM, chain ID 16661)
│       └── Set evmVersion: "cancun"
│
├── Anchor hashes on-chain?
│   └── Deploy anchor contract on 0G Chain
│       └── Store hash, verify independently
│
├── Build a rollup?
│   └── Use 0G DA (50 Gbps throughput)
│
└── Stream events?
    └── Use 0G DA (fire-and-forget blobs)
```
