const fs = require("fs");
const hre = require("hardhat");

async function send(label, txPromise) {
  const tx = await txPromise;
  await tx.wait();
  console.log(`${label} -> ${tx.hash}`);
}

async function main() {
  const { ethers } = hre;
  const [admin] = await ethers.getSigners();
  const { address } = JSON.parse(
    fs.readFileSync(`deployment-${hre.network.name}.json`)
  );
  const registry = await ethers.getContractAt("CredentialRegistry", address);

  // A second, separate account plays the role of the issuer (e.g. a college),
  // so the demo shows real role separation: admin != issuer.
  const issuer = ethers.Wallet.createRandom().connect(ethers.provider);
  console.log("Admin :", admin.address);
  console.log("Issuer:", issuer.address);

  // Fake data only. The random salt stops anyone from guessing the hash.
  const salt = ethers.hexlify(ethers.randomBytes(32));
  const hash = ethers.solidityPackedKeccak256(
    ["string", "bytes32"],
    ["DEMO-DEGREE-001", salt]
  );
  console.log("Credential hash:", hash);

  // 1) Admin gives the issuer a little ETH for gas, then registers it
  await send(
    "1) fund issuer     ",
    admin.sendTransaction({ to: issuer.address, value: ethers.parseEther("0.005") })
  );
  await send("2) addIssuer       ", registry.addIssuer(issuer.address));

  // Access-control check (read-only simulation, costs no gas):
  // the admin is not an issuer, so it must not be able to submit credentials.
  try {
    await registry.submitCredential.staticCall(hash);
    console.log("UNEXPECTED: admin was allowed to submit");
  } catch (e) {
    // Read the custom error name (works on both local and public networks)
    const raw = typeof e.data === "string" ? e.data : e.data?.data;
    let name = e.revert?.name;
    if (!name && typeof raw === "string") {
      try { name = registry.interface.parseError(raw)?.name; } catch {}
    }
    console.log("Admin submit rejected as expected:", name || e.shortMessage || e.message);
  }

  // 2) The issuer submits, the admin approves
  await send("3) submitCredential", registry.connect(issuer).submitCredential(hash));
  await send("4) approveCredential", registry.approveCredential(hash));
  console.log("Valid after approval?  ", await registry.verifyCredential(hash));

  // 3) The admin revokes
  await send("5) revokeCredential", registry.revokeCredential(hash, "Demo revocation"));
  console.log("Valid after revocation?", await registry.verifyCredential(hash));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
