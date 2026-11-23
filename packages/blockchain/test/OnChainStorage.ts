
import { expect } from "chai";
import { network } from "hardhat";
import { ethers } from "ethers";

describe("OnChainStorage", function () {
  async function deployFixture() {
    const { ethers: hardhatEthers } = await network.create();
    const contract = await hardhatEthers.deployContract("OnChainStorage");
    await contract.waitForDeployment();

    const [owner, other] = await hardhatEthers.getSigners();

    return { contract, owner, other };
  }

  it("Should store and retrieve data", async function () {
    const { contract } = await deployFixture();

    const content = ethers.toUtf8Bytes("Hello DAppStorageLab");
    const dataId = ethers.keccak256(ethers.toUtf8Bytes("file-1"));

    await contract.store(dataId, content);

    const result = await contract.retrieve(dataId);

    expect(result).to.equal(ethers.hexlify(content));
  });

  it("Should reject duplicate IDs", async function () {
    const { contract } = await deployFixture();

    const dataId = ethers.keccak256(ethers.toUtf8Bytes("file-1"));
    const content = ethers.toUtf8Bytes("Test");

    await contract.store(dataId, content);

    await expect(contract.store(dataId, content))
      .to.be.revertedWith("ID already exists");
  });

  it("Should prevent unauthorized deletion", async function () {
    const { contract, other } = await deployFixture();

    const dataId = ethers.keccak256(ethers.toUtf8Bytes("file-1"));
    const content = ethers.toUtf8Bytes("Test");

    await contract.store(dataId, content);

    await expect(contract.connect(other).deleteData(dataId))
      .to.be.revertedWith("Not the owner");
  });

  it("Should allow the owner to delete data", async function () {
    const { contract } = await deployFixture();

    const dataId = ethers.keccak256(ethers.toUtf8Bytes("file-1"));
    const content = ethers.toUtf8Bytes("Test");

    await contract.store(dataId, content);
    await contract.deleteData(dataId);

    await expect(contract.retrieve(dataId))
      .to.be.revertedWith("Data not found");
  });
});
