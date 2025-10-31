# WebChain

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-blue.svg)](https://react.dev/)

**WebChain** is a full-featured, decentralized blockchain platform built from scratch with a modern web interface. It implements a complete blockchain protocol including proof-of-work consensus, UTXO transaction model, P2P networking, wallet functionality, and mining capabilities.

## 🌟 Features

### Core Blockchain
- **Complete Blockchain Implementation**: Fully functional blockchain with blocks, transactions, and UTXO model
- **Proof-of-Work Consensus**: Secure mining mechanism with difficulty adjustment
- **Genesis Block**: Automatic genesis block creation on first run
- **Merkle Trees**: Efficient transaction verification using Merkle roots
- **Block Validation**: Comprehensive block and transaction validation

### Wallet System
- **Wallet Creation**: Generate new wallets with BIP39 mnemonic phrases
- **Wallet Import**: Import existing wallets using seed phrases
- **Secure Storage**: Encrypted wallet data with keystore protection
- **Send Transactions**: Create and broadcast transactions with configurable fees
- **Receive Payments**: QR code generation and address management
- **Transaction History**: Complete transaction tracking and balance management

### Mining
- **Interactive Mining Interface**: Real-time mining controls and statistics
- **Configurable Threading**: Adjustable CPU thread count for mining
- **Hashrate Monitoring**: Live hashrate and mining performance metrics
- **Block Rewards**: Automatic reward calculation with halving support
- **Mining History**: Track mining activity and earned rewards

### Network & P2P
- **Peer-to-Peer Networking**: Decentralized peer discovery and connection
- **WebSocket Communication**: Real-time blockchain updates via WebSocket
- **Peer Management**: Add, remove, and monitor network peers
- **Network Status**: Live network metrics and synchronization status

### Web Interface
- **Modern Dashboard**: Comprehensive overview of network and wallet status
- **Blockchain Explorer**: Search and browse blocks, transactions, and addresses
- **Responsive Design**: Beautiful, mobile-friendly interface built with Tailwind CSS
- **Real-time Updates**: Live synchronization of blockchain data
- **Dark Mode Support**: Theme switching with next-themes

### Developer Experience
- **Type-Safe**: Full TypeScript implementation for both client and server
- **Hot Module Replacement**: Fast development with Vite HMR
- **RESTful API**: Clean API endpoints for all blockchain operations
- **SQLite Storage**: Lightweight, file-based database storage

## 🏗️ Architecture

### Technology Stack

**Frontend:**
- React 18.3 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- Radix UI for accessible components
- Wouter for routing
- TanStack Query for data fetching
- Framer Motion for animations

**Backend:**
- Node.js with Express
- TypeScript for type safety
- SQLite (better-sqlite3) for storage
- WebSocket (ws) for P2P networking
- @noble/secp256k1 for cryptographic operations
- BIP39 for mnemonic phrase generation

**Development:**
- TypeScript 5.6
- ESLint for code quality
- Drizzle ORM for database management

### Project Structure

```
WebChainForge/
├── client/                 # React frontend application
│   ├── src/
│   │   ├── components/    # React components
│   │   │   ├── ui/        # UI component library
│   │   │   └── wallet/    # Wallet-specific components
│   │   ├── pages/         # Route pages
│   │   ├── hooks/         # Custom React hooks
│   │   └── lib/           # Utilities and configurations
│   └── public/            # Static assets
├── server/                # Express backend
│   ├── blockchain/        # Core blockchain logic
│   │   ├── block.ts       # Block creation and validation
│   │   ├── transaction.ts # Transaction handling
│   │   ├── merkle.ts      # Merkle tree implementation
│   │   └── difficulty.ts  # Difficulty adjustment
│   ├── crypto/            # Cryptography utilities
│   │   ├── hash.ts        # Hashing functions
│   │   ├── keys.ts        # Key generation
│   │   └── keystore.ts    # Wallet encryption
│   ├── mining/            # Mining implementation
│   │   └── miner.ts       # Proof-of-work miner
│   ├── p2p/               # P2P networking
│   │   └── p2p-server.ts  # Peer server implementation
│   ├── routes.ts          # API route handlers
│   ├── storage.ts         # Database abstraction
│   └── index.ts           # Server entry point
├── shared/                # Shared TypeScript types
│   └── schema.ts          # Zod schemas and types
└── package.json           # Dependencies and scripts
```

## 📋 Prerequisites

- **Node.js** 18.x or higher
- **npm** 9.x or higher (or **yarn** / **pnpm**)
- **TypeScript** (installed as dev dependency)

## 🚀 Getting Started

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/WebChainWBC/WebChain.git
   cd WebChain
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up the database** (optional)
   ```bash
   npm run db:push
   ```
   > Note: The database will be automatically created on first run if it doesn't exist.

### Development

Start the development server:
```bash
npm run dev
```

The application will be available at:
- **Frontend**: `http://localhost:5000`
- **API**: `http://localhost:5000/api`
- **WebSocket**: `ws://localhost:5000/ws`

> **Note**: The application uses port 5000 by default. You can change this by setting the `PORT` environment variable.

### Production Build

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Start the production server**
   ```bash
   npm start
   ```

### Type Checking

Run TypeScript type checking:
```bash
npm run check
```

## 📖 Usage Guide

### Creating a Wallet

1. Navigate to **Wallet** in the sidebar
2. Click **Create Wallet** (if no wallet exists)
3. Follow the wallet creation wizard:
   - **Step 1**: Choose to create a new wallet or import an existing one
   - **Step 2**: Securely save your mnemonic seed phrase (12-24 words)
   - **Step 3**: Confirm your seed phrase
4. Your wallet is now ready to use!

> ⚠️ **Important**: Never share your seed phrase with anyone. Store it securely offline.

### Sending Transactions

1. Go to **Wallet** → **Send** tab
2. Enter the recipient's address
3. Enter the amount (in WBC)
4. Select a transaction fee (Low/Medium/High)
5. Review and confirm the transaction
6. The transaction will be broadcast to the network

### Mining

1. Navigate to **Mining** in the sidebar
2. Configure your mining settings:
   - Set the number of CPU threads
   - Enter your reward address (wallet address)
3. Click **Start Mining**
4. Monitor your hashrate and mining statistics in real-time

> **Note**: Mining requires significant CPU resources. Adjust thread count based on your system capabilities.

### Exploring the Blockchain

1. Go to **Explorer** in the sidebar
2. Search for:
   - **Block height**: Enter a block number (e.g., `1234`)
   - **Block hash**: Enter a full block hash
   - **Transaction ID**: Enter a transaction hash
   - **Address**: Enter a wallet address (WBC1q...)
3. View detailed information about blocks, transactions, and addresses

### Managing Peers

1. Navigate to **Peers** in the sidebar
2. View connected peers with their status, height, and latency
3. Add new peers manually by entering their IP address and port
4. Monitor peer connections and network health

## 🔧 Configuration

### Network Settings

The application supports three network modes:
- **devnet**: Development network (default)
- **testnet**: Test network
- **mainnet**: Production network

Configure in **Settings** → **Network**.

### Storage Location

By default, blockchain data is stored in:
- **Linux/Mac**: `~/.webchain/`
- **Windows**: `%USERPROFILE%\.webchain\`

This can be changed in **Settings** → **Storage**.

### Mining Configuration

- **Target Block Time**: Average time between blocks (default: 600 seconds)
- **Difficulty Adjustment Interval**: Blocks between difficulty adjustments (default: 2016)
- **Block Reward**: Initial reward per block (default: 99 WBC)
- **Halving Interval**: Blocks between reward halvings (default: 210000)

## 🔌 API Reference

### Status Endpoints

- `GET /api/status` - Get node status and network information

### Block Endpoints

- `GET /api/blocks` - List blocks (with pagination)
- `GET /api/blocks/recent` - Get recent blocks
- `GET /api/block/:height` - Get block by height
- `GET /api/block/hash/:hash` - Get block by hash

### Transaction Endpoints

- `GET /api/transactions` - List transactions (with pagination)
- `GET /api/transaction/:txid` - Get transaction by ID
- `POST /api/transaction` - Broadcast a new transaction

### Address Endpoints

- `GET /api/address/:address` - Get address balance and UTXOs
- `GET /api/address/:address/transactions` - Get address transaction history

### Wallet Endpoints

- `POST /api/wallet` - Create or import wallet
- `GET /api/wallet` - Get wallet information
- `GET /api/wallet/balance` - Get wallet balance

### Mining Endpoints

- `POST /api/mining/start` - Start mining
- `POST /api/mining/stop` - Stop mining
- `GET /api/mining/status` - Get mining status

### Peer Endpoints

- `GET /api/peers` - List connected peers
- `POST /api/peers` - Add a peer
- `DELETE /api/peers/:peerId` - Remove a peer

### WebSocket Events

Connect to `ws://localhost:5000/ws` for real-time updates:

```javascript
const ws = new WebSocket('ws://localhost:5000/ws');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'block') {
    console.log('New block:', data.data);
  } else if (data.type === 'transaction') {
    console.log('New transaction:', data.data);
  }
};
```

## 🧪 Testing

> **Note**: Comprehensive testing suite coming soon. Contributions welcome!

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Maintain code consistency with existing patterns
- Add appropriate error handling
- Update documentation for new features
- Ensure type safety throughout

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🗺️ Roadmap

- [ ] Transaction fee estimation improvements
- [ ] Enhanced P2P network discovery
- [ ] Mobile app support
- [ ] Multi-signature wallet support
- [ ] Smart contract support
- [ ] Comprehensive test coverage
- [ ] Performance optimizations
- [ ] Additional wallet export formats
- [ ] Hardware wallet integration

## 📧 Contact & Support

- **Repository**: [https://github.com/WebChainWBC/WebChain](https://github.com/WebChainWBC/WebChain)
- **Email**: webchainwbc@gmail.com
- **Issues**: [GitHub Issues](https://github.com/WebChainWBC/WebChain/issues)

## 🙏 Acknowledgments

- Built with modern web technologies and blockchain principles
- Inspired by Bitcoin's architecture and design
- UI components powered by [Radix UI](https://www.radix-ui.com/)
- Cryptography provided by [noble-secp256k1](https://github.com/paulmillr/noble-secp256k1)

## ⚠️ Security Notice

This software is provided for educational and development purposes. While it implements core blockchain security principles, it should not be used for production financial applications without thorough security audits and additional hardening.

**Always:**
- Keep your seed phrases secure and offline
- Verify transaction details before confirming
- Use strong encryption for wallet storage
- Regularly back up your wallet data
- Be cautious when connecting to untrusted peers

---

**Built with ❤️ by the WebChain team**

