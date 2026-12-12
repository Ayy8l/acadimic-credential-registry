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
    // Original test 1
    it("Should allow admin to add an issuer", async function () {
        await expect(registry.connect(admin).addIssuer(issuer.address))
            .to.emit(registry, "IssuerAdded")
            .withArgs(issuer.address);
        expect(await registry.isIssuer(issuer.address)).to.equal(true);
    });
    // Original test 2
    it("Should reject unauthorized issuer management", async function () {
        await registry.connect(admin).addIssuer(issuer.address);
        await expect(
            registry.connect(user).addIssuer(user.address)
        ).to.be.revertedWithCustomError(registry, "NotAdmin");
        await expect(
            registry.connect(user).removeIssuer(issuer.address)
        ).to.be.revertedWithCustomError(registry, "NotAdmin");
    });
    // Original test 3
    it("Should reject zero address", async function () {
        await expect(
            registry.connect(admin).addIssuer(ethers.ZeroAddress)
        ).to.be.revertedWithCustomError(registry, "ZeroAddress");
    });
    // Original test 4
    it("Should reject duplicate issuer", async function () {
        await registry.connect(admin).addIssuer(issuer.address);
        await expect(
            registry.connect(admin).addIssuer(issuer.address)
        ).to.be.revertedWithCustomError(registry, "AlreadyIssuer");
    });
    // Original test 5
    it("Should allow admin to remove an issuer", async function () {
        await registry.connect(admin).addIssuer(issuer.address);
        await expect(registry.connect(admin).removeIssuer(issuer.address))
            .to.emit(registry, "IssuerRemoved")
            .withArgs(issuer.address);
        expect(await registry.isIssuer(issuer.address)).to.equal(false);
    });
    // Original test 6
    it("Should reject removing an unknown issuer", async function () {
        await expect(
            registry.connect(admin).removeIssuer(user.address)
        ).to.be.revertedWithCustomError(registry, "NotAnIssuer");
    });
    // Original test 7
    it("Should allow an issuer to submit a credential", async function () {
        await registry.connect(admin).addIssuer(issuer.address);
        const credentialHash = ethers.id("credential-001");
        await expect(
            registry.connect(issuer).submitCredential(credentialHash)
        )
            .to.emit(registry, "CredentialSubmitted")
            .withArgs(credentialHash, issuer.address);
        expect(await registry.verifyCredential(credentialHash)).to.equal(false);
    });
    // Original test 8
    it("Should reject unauthorized credential submission", async function () {
        const credentialHash = ethers.id("credential-002");
        await expect(
            registry.connect(user).submitCredential(credentialHash)
        ).to.be.revertedWithCustomError(registry, "NotIssuer");
    });
    // 5 tests added after the original 8: admin transfer
    it("Should allow admin to initiate admin transfer", async function () {
        await expect(
            registry.connect(admin).transferAdmin(issuer.address)
        )
            .to.emit(registry, "AdminTransferStarted")
            .withArgs(admin.address, issuer.address);
        expect(await registry.pendingAdmin()).to.equal(issuer.address);
    });
    it("Should reject admin transfer to zero address", async function () {
        await expect(
            registry.connect(admin).transferAdmin(ethers.ZeroAddress)
        ).to.be.revertedWithCustomError(registry, "ZeroAddress");
    });
    it("Should reject unauthorized admin transfer", async function () {
        await expect(
            registry.connect(user).transferAdmin(user.address)
        ).to.be.revertedWithCustomError(registry, "NotAdmin");
    });

    it("Should allow pending admin to accept admin role", async function () {
        await registry.connect(admin).transferAdmin(issuer.address);
        await expect(
            registry.connect(issuer).acceptAdmin()
        )
            .to.emit(registry, "AdminTransferred")
            .withArgs(admin.address, issuer.address);
        expect(await registry.admin()).to.equal(issuer.address);
        expect(await registry.pendingAdmin()).to.equal(ethers.ZeroAddress);
    });
    it("Should reject unauthorized admin acceptance", async function () {
        await registry.connect(admin).transferAdmin(issuer.address);
        await expect(
            registry.connect(user).acceptAdmin()
        ).to.be.revertedWithCustomError(registry, "NotAuthorized");
    });
    // 3 tests added after the original 8: replace credential edge cases
    it("Should reject replacing a credential with zero hash", async function () {
        const oldHash = ethers.id("replace-zero-old");
        await registry.connect(admin).addIssuer(issuer.address);
        await registry.connect(issuer).submitCredential(oldHash);
        await registry.connect(admin).approveCredential(oldHash);
        await expect(
            registry.connect(admin).replaceCredential(oldHash, ethers.ZeroHash)
        ).to.be.revertedWithCustomError(registry, "InvalidHash");
    });
    it("Should reject replacing a nonexistent credential", async function () {
        const oldHash = ethers.id("nonexistent-old");
        const newHash = ethers.id("replacement-new");
        await expect(
            registry.connect(admin).replaceCredential(oldHash, newHash)
        ).to.be.revertedWithCustomError(registry, "CredentialNotFound");
    });
    it("Should reject replacing a credential with an existing hash", async function () {
        const oldHash = ethers.id("existing-old");
        const newHash = ethers.id("existing-new");
        await registry.connect(admin).addIssuer(issuer.address);
        await registry.connect(issuer).submitCredential(oldHash);
        await registry.connect(admin).approveCredential(oldHash);
        await registry.connect(issuer).submitCredential(newHash);
        await expect(
            registry.connect(admin).replaceCredential(oldHash, newHash)
        ).to.be.revertedWithCustomError(
            registry,
            "CredentialAlreadyExists"
        );
    });
});