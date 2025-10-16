# SecretLotto

A privacy-preserving blockchain lottery platform built on Ethereum using Solidity smart contracts.

## Features

- **Decentralized Lottery System**: Create and participate in lottery rounds on the blockchain
- **Privacy-Focused**: Designed with privacy considerations for lottery participants
- **Smart Contract Based**: Fully automated lottery logic using Ethereum smart contracts
- **MetaMask Integration**: Easy wallet connection and transaction signing
- **Sepolia Testnet Support**: Deploy and test on Ethereum's Sepolia testnet
- **Responsive UI**: Modern, user-friendly interface

## Technology Stack

- **Smart Contracts**: Solidity ^0.8.18
- **Development Framework**: Hardhat
- **Frontend**: HTML, CSS, JavaScript
- **Web3 Library**: ethers.js v6
- **Network**: Ethereum Sepolia Testnet

## Project Structure

```
secretlotto/
├── contracts/              # Solidity smart contracts
│   └── SecretLottery.sol  # Main lottery contract
├── scripts/               # Deployment scripts
│   └── deploy.js         # Deployment script for Sepolia
├── test/                  # Contract tests
├── frontend/              # Frontend application
│   ├── index.html        # Main HTML file
│   ├── app.js           # Application logic
│   ├── contract-config.js # Contract configuration
│   └── styles.css        # Styling
├── hardhat.config.js      # Hardhat configuration
├── package.json          # Project dependencies
└── .env                  # Environment variables
```

## Smart Contract Details

### SecretLottery Contract

The main contract includes:

- **Lottery Creation**: Create new lottery rounds with custom parameters
  - Ticket price (in ETH)
  - Duration (in seconds)
  - Maximum participants

- **Lottery Participation**: Join active lotteries
  - Purchase tickets with lucky numbers
  - Each address can participate once per round

- **Random Drawing**: Automated winner selection
  - Uses block data for randomness
  - Automatically triggered when round is full or expired

- **Prize Distribution**: Secure prize management
  - 95% to winner
  - 5% platform fee
  - Safe withdrawal mechanism

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MetaMask wallet
- Sepolia testnet ETH (from [Sepolia Faucet](https://sepoliafaucet.com/))

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd secretlotto
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
Create a `.env` file in the root directory:
```env
PRIVATE_KEY=your_private_key_here
SEPOLIA_RPC_URL=your_rpc_url_here
ETHERSCAN_API_KEY=your_etherscan_api_key (optional)
```

### Compile Contracts

```bash
npx hardhat compile
```

### Deploy to Sepolia

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

The deployment script will:
- Deploy the SecretLottery contract
- Verify the deployment
- Update frontend configuration files automatically

### Contract Address

**Deployed on Sepolia:**
```
Contract Address: 0x6b038095905149791eAE605EAb0Ed69F4461bD24
Deployment Transaction: 0x53b65c2b14eadabf6dd46c517bce02944557a23cd661dd2e314856662d3961a7
View on Etherscan: https://sepolia.etherscan.io/address/0x6b038095905149791eAE605EAb0Ed69F4461bD24
```

## Using the Frontend

1. Open `frontend/index.html` in your browser, or serve it locally:
```bash
cd frontend
python -m http.server 8888
```

2. Connect MetaMask:
   - Click "Connect Wallet"
   - Ensure you're on Sepolia testnet
   - Approve the connection

3. Interact with the lottery:
   - **Home**: View active lotteries and statistics
   - **Create Lottery**: Set up new lottery rounds (owner only)
   - **Join Lottery**: Purchase tickets with lucky numbers
   - **History**: View completed rounds and your winnings

## Testing

Run contract tests:
```bash
npx hardhat test
```

Run tests with gas reporting:
```bash
REPORT_GAS=true npx hardhat test
```

## Security Considerations

⚠️ **Important Notes:**

1. This is a demonstration project for educational purposes
2. The random number generation uses block data (not production-grade)
3. For production use, implement Chainlink VRF or similar oracle solutions
4. Always audit smart contracts before deploying to mainnet
5. Never commit `.env` files or private keys to version control

## Contract Functions

### Public Functions

- `createLottery(uint256 _ticketPrice, uint256 _duration, uint256 _maxParticipants)`: Create a new lottery round
- `joinLottery(uint256 _roundId, uint256 _ticketNumber)`: Join a lottery with a lucky number
- `drawLottery(uint256 _roundId)`: Trigger lottery drawing
- `withdrawWinnings()`: Withdraw your winnings
- `getLotteryRound(uint256 _roundId)`: Get lottery round information
- `getParticipantCount(uint256 _roundId)`: Get number of participants
- `getPlayerWinnings(address _player)`: Check player's available winnings

### Events

- `LotteryCreated(uint256 indexed roundId, uint256 ticketPrice, uint256 maxParticipants, uint256 endTime)`
- `PlayerJoined(uint256 indexed roundId, address indexed player, uint256 timestamp)`
- `LotteryDrawn(uint256 indexed roundId, address indexed winner, uint256 prizeAmount)`
- `WinningsWithdrawn(address indexed player, uint256 amount)`

## Future Enhancements

- Integrate Zama FHE for true privacy-preserving lottery
- Implement Chainlink VRF for provably fair randomness
- Add multi-winner support
- Create admin dashboard
- Implement lottery categories
- Add NFT prizes

## License

MIT License

## Support

For issues, questions, or contributions, please open an issue in the repository.

---

**Enjoy the Secret Lottery Game! 🎰🎲**
