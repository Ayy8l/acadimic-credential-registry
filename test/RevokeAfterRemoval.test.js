const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry - revoke after issuer removal", function () {
  let registry, admin, issuer;
  const hash = ethers.keccak256(ethers.toUtf8Bytes("cred-1"));
  const REVOKED = 4;

  beforeEach(async function () {
    [admin, issuer] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("CredentialRegistry");
    registry = await Factory.deploy();
    await registry.waitForDeployment();

    await registry.addIssuer(issuer.address);
    await registry.connect(issuer).submitCredential(hash);
    await registry.approveCredential(hash);
  });

  it("active issuer can revoke their credential", async function () {
    await registry.connect(issuer).revokeCredential(hash, "reason");
    const cred = await registry.getCredential(hash);
    expect(Number(cred.status)).to.equal(REVOKED);
  });

  it("removed issuer can NOT revoke", async function () {
    await registry.removeIssuer(issuer.address);
    await expect(
      registry.connect(issuer).revokeCredential(hash, "reason")
    ).to.be.revertedWithCustomError(registry, "NotAuthorized");
  });

  it("admin can still revoke after issuer is removed", async function () {
    await registry.removeIssuer(issuer.address);
    await registry.revokeCredential(hash, "reason");
    const cred = await registry.getCredential(hash);
    expect(Number(cred.status)).to.equal(REVOKED);
  });
});
