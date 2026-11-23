
import { expect } from "chai";
import { network } from "hardhat";

describe("IPFSStorage", function () {
  async function deployFixture() {
    const { ethers } = await network.create();
    const contract = await ethers.deployContract("IPFSStorage");
    await contract.waitForDeployment();

    const [owner, other] = await ethers.getSigners();

    return { contract, owner, other };
  }

  it("Should store and retrieve a CID", async function () {
    const { contract } = await deployFixture();

    const fileId = "0x" + "1".repeat(64);
    const cid = "QmExampleCID123456789";

    await contract.storeCID(fileId, cid);

    expect(await contract.retrieveCID(fileId)).to.equal(cid);
  });

  it("Should reject duplicate file IDs", async function () {
    const { contract } = await deployFixture();

    const fileId = "0x" + "1".repeat(64);

    await contract.storeCID(fileId, "QmExampleCID");

    await expect(
      contract.storeCID(fileId, "QmAnotherCID")
    ).to.be.revertedWith("File already exists");
  });

  it("Should prevent unauthorized deletion", async function () {
    const { contract, other } = await deployFixture();

    const fileId = "0x" + "1".repeat(64);

    await contract.storeCID(fileId, "QmExampleCID");

    await expect(
      contract.connect(other).deleteCID(fileId)
    ).to.be.revertedWith("Not the owner");
  });

  it("Should allow the owner to delete a CID", async function () {
    const { contract } = await deployFixture();

    const fileId = "0x" + "1".repeat(64);

    await contract.storeCID(fileId, "QmExampleCID");
    await contract.deleteCID(fileId);

    await expect(
      contract.retrieveCID(fileId)
    ).to.be.revertedWith("File not found");
  });
});
