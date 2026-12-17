# Academic Credential Registry

CYB433 - Blockchain Technologies | Group: G11

An Ethereum smart contract for issuing and verifying university degrees.
Only hashes are stored on-chain; no personal data is published.

## Members
| Name                    | Student ID | Contribution                                                             |
|-------------------------|------------|--------------------------------------------------------------------------|
|Ayah Saud Alnakhli       |  4451187   |Initial project setup, role and issuer management, credential data model, |
|                         |            |events, custom errors, and repository integration.                        |
|Bayan Saud Alamri        |  4451192   |Implementation of credential submission, approval, rejection, verification|
|                         |            |and suspension functions.                                                 |
|Wejdan Salem Alharbi     |  4450202   |Smart contract development, credential lifecycle functions, access control|
|                         |            |vulnerability remediation, and regression testing.                        |                     
|Ruba Salman Alsaedi      |  4456411   |Issuer management unit testing, including 16 test cases.                  |
|Leen Omar Alahmadi       |  4452406   |Credential registry unit testing and credential lifecycle validation.     |
|Shahad Abdullah Alraddadi|  4455322   |Vulnerability scanning using Slither, security analysis, smart contract   |
|                                      |refactoring remediation verification, and initial and final audit reports.|                 
|Jawhara Abdulaziz Alharbi|  4451208   |Gas measurement, smart contract optimization, and before-and-after gas analysis.|
|Layan Abdullah Almaghthawi| 4456453   |Sepolia deployment, Etherscan contract verification, and post-deployment operations.|


## Deployment (Sepolia testnet)
- Contract address: 0x1460ECb59317aB04C5dfE73dc8C376FC0dB96A3D
- Etherscan (verified): https://sepolia.etherscan.io/address/0x1460ECb59317aB04C5dfE73dc8C376FC0dB96A3D#code

## How to run
```bash
npm install
npm test
npm run coverage
```

## Deploy and interact (needs your own .env)
Copy `.env.example` to `.env` and fill in your values, then:
```bash
npx hardhat run scripts/deploy.js --network sepolia
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
npx hardhat run scripts/interact.js --network sepolia
```

## Project structure
- `contracts/` smart contract
- `test/` unit tests
- `scripts/` deployment and interaction scripts
- `audit/` Slither reports (initial and final)
- `gas/` gas reports (before and after optimization)