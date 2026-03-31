import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

interface DeploymentRecord {
  network: string;
  chainId: number;
  deployedAt: string;
  deployer: string;
  contracts: {
    MockBUSD:        string;
    KYCRegistry:     string;
    ClueRWA:         string;
    ClueMarketplace: string;
  };
  txHashes: {
    MockBUSD:        string;
    KYCRegistry:     string;
    ClueRWA:         string;
    ClueMarketplace: string;
    setMarketplace:  string;
  };
}

async function main() {
  const [deployer] = await ethers.getSigners();
  const network    = await ethers.provider.getNetwork();
  const chainId    = Number(network.chainId);

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("         CLUE RWA PLATFORM — Contract Deployment");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`Network:  ${network.name} (chainId: ${chainId})`);
  console.log(`Deployer: ${deployer.address}`);
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Balance:  ${ethers.formatEther(balance)} BNB`);
  console.log("─────────────────────────────────────────────────────\n");

  // ── 1. MockBUSD ───────────────────────────────────────────────────────────
  console.log("[ 1/4 ] Deploying MockBUSD...");
  const MockBUSD = await ethers.getContractFactory("MockBUSD");
  const mockBUSD = await MockBUSD.deploy();
  const mockBUSDReceipt = await mockBUSD.deploymentTransaction()!.wait();
  const busdAddr = await mockBUSD.getAddress();
  console.log(`        ✓ MockBUSD:        ${busdAddr}`);
  console.log(`          tx: ${mockBUSDReceipt!.hash}`);

  // ── 2. KYCRegistry ───────────────────────────────────────────────────────
  console.log("\n[ 2/4 ] Deploying KYCRegistry...");
  const KYCRegistry = await ethers.getContractFactory("KYCRegistry");
  const kycRegistry = await KYCRegistry.deploy(deployer.address);
  const kycReceipt  = await kycRegistry.deploymentTransaction()!.wait();
  const kycAddr     = await kycRegistry.getAddress();
  console.log(`        ✓ KYCRegistry:     ${kycAddr}`);
  console.log(`          tx: ${kycReceipt!.hash}`);

  // ── 3. ClueRWA ───────────────────────────────────────────────────────────
  console.log("\n[ 3/4 ] Deploying ClueRWA...");
  const ClueRWA  = await ethers.getContractFactory("ClueRWA");
  const clueRWA  = await ClueRWA.deploy(
    busdAddr,           // BUSD token
    kycAddr,            // KYC registry
    deployer.address    // Fee recipient (use multisig on mainnet)
  );
  const rwaReceipt = await clueRWA.deploymentTransaction()!.wait();
  const rwaAddr    = await clueRWA.getAddress();
  console.log(`        ✓ ClueRWA:         ${rwaAddr}`);
  console.log(`          tx: ${rwaReceipt!.hash}`);

  // ── 4. ClueMarketplace ───────────────────────────────────────────────────
  console.log("\n[ 4/4 ] Deploying ClueMarketplace...");
  const ClueMarketplace = await ethers.getContractFactory("ClueMarketplace");
  const marketplace     = await ClueMarketplace.deploy(
    busdAddr,           // BUSD token
    rwaAddr,            // ClueRWA contract
    deployer.address    // Fee recipient
  );
  const mpReceipt  = await marketplace.deploymentTransaction()!.wait();
  const mpAddr     = await marketplace.getAddress();
  console.log(`        ✓ ClueMarketplace: ${mpAddr}`);
  console.log(`          tx: ${mpReceipt!.hash}`);

  // ── 5. Wire: register marketplace in ClueRWA ──────────────────────────────
  console.log("\n[ ⚙  ] Wiring contracts...");
  const wireTx = await clueRWA.setMarketplace(mpAddr);
  await wireTx.wait();
  console.log(`        ✓ ClueRWA.marketplace → ${mpAddr}`);
  console.log(`          tx: ${wireTx.hash}`);

  // ── 6. Testnet: mint test BUSD ─────────────────────────────────────────────
  const isTestnet = chainId === 97 || chainId === 31337;
  if (isTestnet) {
    console.log("\n[ 🪙  ] Testnet: minting 1,000,000 BUSD to deployer...");
    const mintTx = await mockBUSD.mint(
      deployer.address,
      ethers.parseEther("1000000")
    );
    await mintTx.wait();
    console.log(`        ✓ 1,000,000 tBUSD minted to ${deployer.address}`);
  }

  // ── 7. Save deployment record ──────────────────────────────────────────────
  const record: DeploymentRecord = {
    network:     network.name,
    chainId,
    deployedAt:  new Date().toISOString(),
    deployer:    deployer.address,
    contracts: {
      MockBUSD:        busdAddr,
      KYCRegistry:     kycAddr,
      ClueRWA:         rwaAddr,
      ClueMarketplace: mpAddr,
    },
    txHashes: {
      MockBUSD:        mockBUSDReceipt!.hash,
      KYCRegistry:     kycReceipt!.hash,
      ClueRWA:         rwaReceipt!.hash,
      ClueMarketplace: mpReceipt!.hash,
      setMarketplace:  wireTx.hash,
    },
  };

  const deploymentsDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(deploymentsDir, { recursive: true });
  const filename = `${network.name}_${chainId}_${Date.now()}.json`;
  fs.writeFileSync(path.join(deploymentsDir, filename),       JSON.stringify(record, null, 2));
  fs.writeFileSync(path.join(deploymentsDir, "latest.json"),  JSON.stringify(record, null, 2));

  // ── 8. Summary ────────────────────────────────────────────────────────────
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("         DEPLOYMENT COMPLETE");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`MockBUSD:        ${busdAddr}`);
  console.log(`KYCRegistry:     ${kycAddr}`);
  console.log(`ClueRWA:         ${rwaAddr}`);
  console.log(`ClueMarketplace: ${mpAddr}`);
  console.log(`\nSaved to: deployments/${filename}`);

  if (chainId === 97) {
    const scanner = "https://testnet.bscscan.com/address/";
    console.log(`\nBscScan Testnet:`);
    console.log(`  MockBUSD:        ${scanner}${busdAddr}`);
    console.log(`  KYCRegistry:     ${scanner}${kycAddr}`);
    console.log(`  ClueRWA:         ${scanner}${rwaAddr}`);
    console.log(`  ClueMarketplace: ${scanner}${mpAddr}`);
    console.log(`\nVerify: npm run verify:testnet`);
  }
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
