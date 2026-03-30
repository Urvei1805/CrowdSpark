import fs from "node:fs";
import path from "node:path";

import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const crowdfunding = await ethers.deployContract("Crowdfunding");
  await crowdfunding.waitForDeployment();

  const contractAddress = await crowdfunding.getAddress();
  const outputDir = path.join(process.cwd(), "frontend", "config");

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(
    path.join(outputDir, "deployment.json"),
    JSON.stringify(
      {
        address: contractAddress,
        network: "localhost",
      },
      null,
      2
    )
  );

  console.log(`Crowdfunding deployed to: ${contractAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
