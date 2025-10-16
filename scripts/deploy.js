import pkg from "hardhat";
const { ethers } = pkg;
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("Starting SecretLottery contract deployment...");

  // Get deployment account
  const [deployer] = await ethers.getSigners();
  console.log("Deployment account:", deployer.address);
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  // Deploy contract
  const SecretLottery = await ethers.getContractFactory("SecretLottery");
  console.log("Deploying contract...");

  const secretLottery = await SecretLottery.deploy();
  await secretLottery.waitForDeployment();

  const contractAddress = await secretLottery.getAddress();
  const deployTx = secretLottery.deploymentTransaction();

  console.log("✅ SecretLottery contract deployed successfully!");
  console.log("Contract address:", contractAddress);
  console.log("Deployment transaction hash:", deployTx.hash);

  // Wait for block confirmations
  console.log("Waiting for block confirmations...");
  await deployTx.wait(2);

  // Verify contract deployment
  console.log("Verifying contract deployment...");
  const owner = await secretLottery.owner();
  const currentRoundId = await secretLottery.currentRoundId();
  const houseFeePercent = await secretLottery.HOUSE_FEE_PERCENT();

  console.log("Contract owner:", owner);
  console.log("Current round ID:", currentRoundId.toString());
  console.log("Platform fee:", houseFeePercent.toString() + "%");

  // Update frontend configuration files
  await updateFrontendConfig(contractAddress);

  console.log("\n🎉 Deployment complete! You can now start the frontend application.");
  console.log("Frontend file location: ./frontend/");
  console.log("Open frontend/index.html in your browser to use the application");
}

// Update frontend configuration files
async function updateFrontendConfig(contractAddress) {
  try {
    const configPath = path.join(__dirname, "..", "frontend", "contract-config.js");
    let configContent = fs.readFileSync(configPath, "utf8");

    // Update contract address
    configContent = configContent.replace(
      /export const CONTRACT_ADDRESS = '';/,
      `export const CONTRACT_ADDRESS = '${contractAddress}';`
    );

    fs.writeFileSync(configPath, configContent);
    console.log("✅ Frontend configuration file updated");

    // Also update the address in app.js
    const appJsPath = path.join(__dirname, "..", "frontend", "app.js");
    let appJsContent = fs.readFileSync(appJsPath, "utf8");

    appJsContent = appJsContent.replace(
      /const CONTRACT_ADDRESS = '';/,
      `const CONTRACT_ADDRESS = '${contractAddress}';`
    );

    fs.writeFileSync(appJsPath, appJsContent);
    console.log("✅ app.js configuration updated");

  } catch (error) {
    console.error("❌ Failed to update frontend configuration:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });