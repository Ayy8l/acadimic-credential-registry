const fs = require("fs");
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Network:", hre.network.name);
  console.log("Deployer:", deployer.address);
  console.log("Balance:", hre.ethers.formatEther(balance), "ETH");
  if (balance === 0n) throw new Error("No ETH. Use a faucet first.");

  const Factory = await hre.ethers.getContractFactory("CredentialRegistry");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const txHash = contract.deploymentTransaction().hash;
  console.log("Contract address:", address);
  console.log("Transaction hash:", txHash);

  fs.writeFileSync(
    `deployment-${hre.network.name}.json`,
    JSON.stringify({ address, txHash, deployer: deployer.address }, null, 2)
  );

  // Wait a few blocks so Etherscan can see the contract before verification
  if (hre.network.name === "sepolia") {
    await contract.deploymentTransaction().wait(5);
    console.log("Ready to verify.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
