# CrowdSpark

CrowdSpark is a decentralized crowdfunding app with:

- a Solidity smart contract for campaign creation, contributions, claims, and refunds
- a Hardhat workflow for local testing and deployment
- a lightweight frontend that connects to MetaMask

## Project Structure

- `contracts/Crowdfunding.sol`: crowdfunding smart contract
- `scripts/deploy.js`: deploys locally and writes the deployed address to the frontend config
- `test/Crowdfunding.js`: contract tests
- `frontend/`: browser interface

## Run Locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start a local Hardhat node in one terminal:

   ```bash
   npm run node
   ```

3. Deploy the contract in a second terminal:

   ```bash
   npm run deploy:local
   ```

4. Serve the frontend from the project root in a third terminal:

   ```bash
   python3 -m http.server 8080
   ```

5. Open `http://127.0.0.1:8080/frontend/` and connect MetaMask to:

- RPC URL: `http://127.0.0.1:8545`
- Chain ID: `31337`

Import one of the funded private keys shown by `npm run node` into MetaMask, then create campaigns and contribute.

## Test

```bash
npm test
```
