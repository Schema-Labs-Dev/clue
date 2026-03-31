import { run } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function verifyContract(
  address: string,
  constructorArguments: unknown[],
  name: string
) {
  try {
    await run("verify:verify", { address, constructorArguments });
    console.log(`✓ ${name} verified at ${address}`);
  } catch (e: unknown) {
    const msg = (e as Error).message;
    if (msg.includes("Already Verified") || msg.includes("already verified")) {
      console.log(`  ${name}: already verified`);
    } else {
      console.error(`✗ ${name}: ${msg}`);
    }
  }
}

async function main() {
  const latestPath = path.join(__dirname, "..", "deployments", "latest.json");
  if (!fs.existsSync(latestPath)) {
    throw new Error("No deployment found. Run `npm run deploy:testnet` first.");
  }

  const deployment = JSON.parse(fs.readFileSync(latestPath, "utf8"));
  const { contracts, deployer } = deployment;

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  CLUE — BscScan Contract Verification");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`Deployment: ${deployment.network} (${deployment.chainId})`);
  console.log(`Deployed:   ${deployment.deployedAt}\n`);

  await verifyContract(contracts.MockBUSD,        [],                                                           "MockBUSD");
  await verifyContract(contracts.KYCRegistry,     [deployer],                                                   "KYCRegistry");
  await verifyContract(contracts.ClueRWA,         [contracts.MockBUSD, contracts.KYCRegistry, deployer],        "ClueRWA");
  await verifyContract(contracts.ClueMarketplace, [contracts.MockBUSD, contracts.ClueRWA, deployer],            "ClueMarketplace");

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

main().catch(console.error);
