const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Credential Registry - Additional Tests", function () {
    let registry, admin, issuer, user;

    beforeEach(async function () {
        [admin, issuer, user] = await ethers.getSigners();

        const CredentialRegistry =
            await ethers.getContractFactory("CredentialRegistry");

        registry = await CredentialRegistry.deploy();
        await registry.waitForDeployment();

        await registry.connect(admin).addIssuer(issuer.address);
    });

    it("9. Should reject a credential with zero hash", async function () {
        await expect(
            registry.connect(issuer).submitCredential(ethers.ZeroHash)
        ).to.be.revertedWithCustomError(registry, "InvalidHash");
    });

it("10. Should reject a duplicate credential", async function () {
    const credentialHash = ethers.id("credential-duplicate");

    await registry.connect(issuer).submitCredential(credentialHash);

    await expect(
        registry.connect(issuer).submitCredential(credentialHash)
    ).to.be.revertedWithCustomError(
        registry,
        "CredentialAlreadyExists"
    );

});

it("11. Should approve and verify a credential", async function () {
    const credentialHash = ethers.id("credential-approval");

    await registry.connect(issuer).submitCredential(credentialHash);

    await expect(
        registry.connect(admin).approveCredential(credentialHash)
    ).to.emit(registry, "CredentialApproved");

    expect(await registry.verifyCredential(credentialHash)).to.equal(true);
});

it("12. Should reject a pending credential", async function () {
    const credentialHash = ethers.id("credential-rejection");

    await registry.connect(issuer).submitCredential(credentialHash);

    await expect(
        registry.connect(admin).rejectCredential(
            credentialHash,
            "Invalid academic information"
        )
    ).to.emit(registry, "CredentialRejected");

    const credential = await registry.getCredential(credentialHash);

    expect(credential.status).to.equal(5n);
});

it("13. Should suspend a valid credential", async function () {
    const credentialHash = ethers.id("credential-suspension");

    await registry.connect(issuer).submitCredential(credentialHash);

    await registry.connect(admin).approveCredential(credentialHash);

    await expect(
        registry.connect(admin).suspendCredential(credentialHash)
    ).to.emit(registry, "CredentialSuspended");

    const credential = await registry.getCredential(credentialHash);

    expect(credential.status).to.equal(3n);
    expect(await registry.verifyCredential(credentialHash)).to.equal(false);
});

it("14. Should reject approving a nonexistent credential", async function () {
    const credentialHash = ethers.id("nonexistent-credential");

    await expect(
        registry.connect(admin).approveCredential(credentialHash)
    ).to.be.revertedWithCustomError(
        registry,
        "CredentialNotFound"
    );
});

it("15. Should reject an invalid status transition", async function () {
    const credentialHash = ethers.id("invalid-transition");

    await registry.connect(issuer).submitCredential(credentialHash);

    await expect(
        registry.connect(admin).suspendCredential(credentialHash)
    ).to.be.revertedWithCustomError(
        registry,
        "InvalidStatusTransition"
    );
});

it("16. Should reject revoking a credential by an unauthorized user", async function () {
    const credentialHash = ethers.id("unauthorized-revoke");

    await registry.connect(issuer).submitCredential(credentialHash);
    await registry.connect(admin).approveCredential(credentialHash);

    await expect(
        registry.connect(user).revokeCredential(
            credentialHash,
            "Unauthorized attempt"
        )
    ).to.be.revertedWithCustomError(
        registry,
        "NotAuthorized"
    );
});

it("17. Should reinstate a suspended credential", async function () {
    const credentialHash = ethers.id("credential-reinstate");

    await registry.connect(issuer).submitCredential(credentialHash);

    await registry.connect(admin).approveCredential(credentialHash);

    await registry.connect(admin).suspendCredential(credentialHash);

    await expect(
        registry.connect(admin).reinstateCredential(credentialHash)
    ).to.emit(registry, "CredentialReinstated");

    const credential = await registry.getCredential(credentialHash);

    expect(credential.status).to.equal(2n);
    expect(await registry.verifyCredential(credentialHash)).to.equal(true);
});

it("18. Should allow admin to revoke a valid credential", async function () {
    const credentialHash = ethers.id("credential-admin-revoke");

    await registry.connect(issuer).submitCredential(credentialHash);

    await registry.connect(admin).approveCredential(credentialHash);

    await expect(
        registry.connect(admin).revokeCredential(
            credentialHash,
            "Administrative revocation"
        )
    ).to.emit(registry, "CredentialRevoked");

    const credential = await registry.getCredential(credentialHash);

    expect(credential.status).to.equal(4n);
    expect(await registry.verifyCredential(credentialHash)).to.equal(false);
});

it("19. Should allow the issuer to revoke its credential", async function () {
    const credentialHash = ethers.id("credential-issuer-revoke");

    await registry.connect(issuer).submitCredential(credentialHash);

    await registry.connect(admin).approveCredential(credentialHash);

    await expect(
        registry.connect(issuer).revokeCredential(
            credentialHash,
            "Issuer requested revocation"
        )
    ).to.emit(registry, "CredentialRevoked");

    const credential = await registry.getCredential(credentialHash);

    expect(credential.status).to.equal(4n);
    expect(await registry.verifyCredential(credentialHash)).to.equal(false);
});

it("20. Should successfully replace a valid credential", async function () {
    const oldHash = ethers.id("old-credential");
    const newHash = ethers.id("new-credential");

    await registry.connect(issuer).submitCredential(oldHash);
    await registry.connect(admin).approveCredential(oldHash);

    await expect(
        registry.connect(admin).replaceCredential(oldHash, newHash)
    ).to.emit(registry, "CredentialReplaced");

    const oldCredential = await registry.getCredential(oldHash);
    const newCredential = await registry.getCredential(newHash);

    expect(oldCredential.status).to.equal(6n);
    expect(newCredential.status).to.equal(2n);
    expect(await registry.replacedBy(oldHash)).to.equal(newHash);
});

it("21. Should return credential details correctly", async function () {
    const credentialHash = ethers.id("credential-details");

    await registry.connect(issuer).submitCredential(credentialHash);
    await registry.connect(admin).approveCredential(credentialHash);

    const credential = await registry.getCredential(credentialHash);

    expect(credential.issuer).to.equal(issuer.address);
    expect(credential.issuedAt).to.be.greaterThan(0n);
    expect(credential.status).to.equal(2n);
});

it("22. Should reject reinstating a valid credential", async function () {
    const credentialHash = ethers.id("credential-valid-reinstate");

    await registry.connect(issuer).submitCredential(credentialHash);
    await registry.connect(admin).approveCredential(credentialHash);

    await expect(
        registry.connect(admin).reinstateCredential(credentialHash)
    ).to.be.revertedWithCustomError(
        registry,
        "InvalidStatusTransition"
    );
});
it("23. Should reject replacing a rejected credential", async function () {
    const oldHash = ethers.id("credential-rejected-replace");
    const newHash = ethers.id("credential-replacement-new");

    await registry.connect(issuer).submitCredential(oldHash);
    await registry.connect(admin).rejectCredential(
        oldHash,
        "Invalid academic information"
    );

    await expect(
        registry.connect(admin).replaceCredential(oldHash, newHash)
    ).to.be.revertedWithCustomError(
        registry,
        "InvalidStatusTransition"
    );
});

});