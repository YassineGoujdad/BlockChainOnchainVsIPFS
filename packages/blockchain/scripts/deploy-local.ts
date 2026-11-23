
import { network } from "hardhat";

async function main() {
  // Hardhat 3: connect to the network selected with --network
  const { ethers } = await network.create();

  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts...");
  console.log("Deployer:", deployer.address);

  const OnChainStorage = await ethers.getContractFactory("OnChainStorage");
  const onChainStorage = await OnChainStorage.deploy();
  await onChainStorage.waitForDeployment();

  const onChainAddress = await onChainStorage.getAddress();
  console.log("OnChainStorage:", onChainAddress);

  const IPFSStorage = await ethers.getContractFactory("IPFSStorage");
  const ipfsStorage = await IPFSStorage.deploy();
  await ipfsStorage.waitForDeployment();

  const ipfsAddress = await ipfsStorage.getAddress();
  console.log("IPFSStorage:", ipfsAddress);

  console.log("Deployment completed successfully.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
