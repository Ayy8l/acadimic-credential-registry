const fs = require("fs");
const hre = require("hardhat");

async function send(label, txPromise) {
  const tx = await txPromise;
  await tx.wait();
  console.log(`${label} -> ${tx.hash}`);
}

async function main() {
  const [me] = await hre.ethers.getSigners();
  const { address } = JSON.parse(
    fs.readFileSync(`deployment-${hre.network.name}.json`)
  );
  const registry = await hre.ethers.getContractAt("CredentialRegistry", address);

  // Fake data only. The random salt stops anyone from guessing the hash.
  const salt = hre.ethers.hexlify(hre.ethers.randomBytes(32));
  const hash = hre.ethers.solidityPackedKeccak256(
    ["string", "bytes32"],
    ["DEMO-DEGREE-001", salt]
  );
  console.log("Credential hash:", hash);

  if (!(await registry.isIssuer(me.address))) {
    await send("1) addIssuer", registry.addIssuer(me.address));
  }
  await send("2) submitCredential", registry.submitCredential(hash));
  await send("3) approveCredential", registry.approveCredential(hash));
  console.log("Valid after approval?", await registry.verifyCredential(hash));

  await send("4) revokeCredential", registry.revokeCredential(hash, "Demo revocation"));
  console.log("Valid after revocation?", await registry.verifyCredential(hash));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
