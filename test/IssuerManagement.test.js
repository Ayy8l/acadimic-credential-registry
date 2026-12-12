const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Issuer Management", function () {
let registry, admin, issuer, user;

beforeEach(async function () {
    [admin, issuer, user] = await ethers.getSigners();

    const CredentialRegistry =
        await ethers.getContractFactory("CredentialRegistry");

    registry = await CredentialRegistry.deploy();
    await registry.waitForDeployment();
});

it("Should allow admin to add an issuer", async function () {
    await expect(registry.connect(admin).addIssuer(issuer.address))
        .to.emit(registry, "IssuerAdded")
        .withArgs(issuer.address);

    expect(await registry.isIssuer(issuer.address))
        .to.equal(true);
        });
        it("Should reject unauthorized issuer management", async function () {
await registry.connect(admin).addIssuer(issuer.address);

await expect(
    registry.connect(user).addIssuer(user.address)
).to.be.revertedWithCustomError(registry, "NotAdmin");

await expect(
    registry.connect(user).removeIssuer(issuer.address)
).to.be.revertedWithCustomError(registry, "NotAdmin");
});
it("Should reject zero address", async function () {
    await expect(
        registry.connect(admin).addIssuer(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(registry, "ZeroAddress");
});
it("Should reject duplicate issuer", async function () {
await registry.connect(admin).addIssuer(issuer.address);

await expect(
    registry.connect(admin).addIssuer(issuer.address)
).to.be.revertedWithCustomError(registry, "AlreadyIssuer");
});
it("Should allow admin to remove an issuer", async function () {
await registry.connect(admin).addIssuer(issuer.address);

await expect(registry.connect(admin).removeIssuer(issuer.address))
    .to.emit(registry, "IssuerRemoved")
    .withArgs(issuer.address);

expect(await registry.isIssuer(issuer.address))
    .to.equal(false);
});
it("Should reject removing an unknown issuer", async function () {
    await expect(
        registry.connect(admin).removeIssuer(user.address)
    ).to.be.revertedWithCustomError(registry, "NotAnIssuer");
});
it("Should allow an issuer to submit a credential", async function () {
await registry.connect(admin).addIssuer(issuer.address);

const credentialHash = ethers.id("credential-001");

await expect(
    registry.connect(issuer).submitCredential(credentialHash)
).to.emit(registry, "CredentialSubmitted")
    .withArgs(credentialHash, issuer.address);

expect(await registry.verifyCredential(credentialHash))
    .to.equal(false);
});
it("Should reject unauthorized credential submission", async function () {
const credentialHash = ethers.id("credential-002");

await expect(
    registry.connect(user).submitCredential(credentialHash)
).to.be.revertedWithCustomError(registry, "NotIssuer");
});
});
