import { z } from "zod";

// ============================================================================
// BLOCKCHAIN CORE SCHEMAS
// ============================================================================

// Transaction Input (references a previous UTXO)
export const txInputSchema = z.object({
  txid: z.string(), // Transaction ID being spent
  vout: z.number(), // Output index in that transaction
  scriptSig: z.string(), // Signature proving ownership
  pubKey: z.string(), // Public key for verification
});

// Transaction Output (creates a new UTXO)
export const txOutputSchema = z.object({
  address: z.string(), // Recipient address (WBC1q...)
  amount: z.number().positive(), // Amount in WBC
  scriptPubKey: z.string(), // Locking script
});

// Transaction
export const transactionSchema = z.object({
  txid: z.string(), // Unique transaction ID (hash of tx data)
  version: z.number().default(1),
  inputs: z.array(txInputSchema),
  outputs: z.array(txOutputSchema),
  timestamp: z.number(),
  lockTime: z.number().default(0),
});

// Block Header
export const blockHeaderSchema = z.object({
  version: z.number().default(1),
  previousHash: z.string(), // Hash of previous block
  merkleRoot: z.string(), // Root of merkle tree of transactions
  timestamp: z.number(), // Unix timestamp
  difficulty: z.number(), // Current difficulty target
  nonce: z.number(), // Proof-of-work nonce
});

// Block
export const blockSchema = z.object({
  height: z.number(), // Block number in chain
  hash: z.string(), // Block hash (double SHA256 of header)
  header: blockHeaderSchema,
  transactions: z.array(transactionSchema),
  size: z.number(), // Block size in bytes
  txCount: z.number(), // Number of transactions
  reward: z.number(), // Mining reward for this block
});

// UTXO (Unspent Transaction Output)
export const utxoSchema = z.object({
  txid: z.string(),
  vout: z.number(),
  address: z.string(),
  amount: z.number(),
  scriptPubKey: z.string(),
  blockHeight: z.number(),
  confirmations: z.number(),
});

// ============================================================================
// WALLET SCHEMAS
// ============================================================================

// Wallet Address
export const walletAddressSchema = z.object({
  address: z.string(), // WBC1q... address
  publicKey: z.string(), // Public key (hex)
  path: z.string(), // BIP44 derivation path (m/44'/0'/0'/0/0)
  index: z.number(), // Address index
  balance: z.number().default(0),
  used: z.boolean().default(false), // Has been used in a transaction
});

// Encrypted Keystore
export const keystoreSchema = z.object({
  version: z.number().default(1),
  id: z.string(), // UUID
  crypto: z.object({
    cipher: z.string(), // aes-256-ctr
    ciphertext: z.string(), // Encrypted data (hex)
    cipherparams: z.object({
      iv: z.string(), // Initialization vector (hex)
    }),
    kdf: z.string(), // pbkdf2
    kdfparams: z.object({
      iterations: z.number(),
      salt: z.string(), // Salt (hex)
      keylen: z.number(),
      digest: z.string(), // sha256
    }),
    mac: z.string(), // Message authentication code (hex)
  }),
});

// Wallet
export const walletSchema = z.object({
  id: z.string(), // UUID
  name: z.string(),
  mnemonic: z.string().optional(), // Only present when exporting (encrypted in storage)
  encryptedSeed: z.string(), // Encrypted seed (hex)
  addresses: z.array(walletAddressSchema),
  balance: z.number().default(0),
  createdAt: z.number(),
});

// Wallet creation/import
export const createWalletSchema = z.object({
  name: z.string().min(1),
  password: z.string().min(8),
  mnemonic: z.string().optional(), // For import
  mnemonicLength: z.enum(["12", "24"]).default("12"), // For creation
});

export const importWalletSchema = z.object({
  name: z.string().min(1),
  password: z.string().min(8),
  mnemonic: z.string(),
});

// ============================================================================
// P2P NETWORKING SCHEMAS
// ============================================================================

// Peer Capabilities
export const peerCapabilitiesSchema = z.object({
  mining: z.boolean().default(false),
  wallet: z.boolean().default(false),
  node: z.boolean().default(true),
});

// Peer Information
export const peerSchema = z.object({
  peerId: z.string(), // base58(pubkey)@ip:port
  address: z.string(), // ws://ip:port
  publicKey: z.string(), // Public key (hex)
  version: z.string(), // Node version
  chainName: z.string(), // Must match "WebChain"
  bestHeight: z.number(), // Current chain height
  capabilities: peerCapabilitiesSchema,
  latency: z.number().optional(), // Ping latency in ms
  score: z.number().default(0), // Peer quality score
  connected: z.boolean().default(false),
  lastSeen: z.number(), // Unix timestamp
  banned: z.boolean().default(false),
  banReason: z.string().optional(),
});

// Handshake Message
export const handshakeMessageSchema = z.object({
  type: z.literal("handshake"),
  peerId: z.string(),
  version: z.string(),
  chainName: z.string(),
  bestHeight: z.number(),
  capabilities: peerCapabilitiesSchema,
  timestamp: z.number(),
});

// Inventory Message (announce blocks/txs)
export const invMessageSchema = z.object({
  type: z.literal("inv"),
  items: z.array(z.object({
    type: z.enum(["block", "tx"]),
    hash: z.string(),
  })),
});

// GetData Message (request blocks/txs)
export const getDataMessageSchema = z.object({
  type: z.literal("getdata"),
  items: z.array(z.object({
    type: z.enum(["block", "tx"]),
    hash: z.string(),
  })),
});

// P2P Message Union
export const p2pMessageSchema = z.discriminatedUnion("type", [
  handshakeMessageSchema,
  invMessageSchema,
  getDataMessageSchema,
]);

// ============================================================================
// MINING SCHEMAS
// ============================================================================

export const miningStatsSchema = z.object({
  isRunning: z.boolean(),
  threads: z.number(),
  hashrate: z.number(), // Hashes per second
  totalHashes: z.number(),
  blocksFound: z.number(),
  lastBlockReward: z.number().optional(),
  lastBlockHash: z.string().optional(),
  lastBlockHeight: z.number().optional(),
  sharesSubmitted: z.number(),
  targetDifficulty: z.number(),
  coinbaseAddress: z.string(),
});

export const startMiningSchema = z.object({
  threads: z.number().min(1).max(16).default(1),
  coinbaseAddress: z.string(),
});

// ============================================================================
// CONFIGURATION SCHEMAS
// ============================================================================

export const genesisConfigSchema = z.object({
  chainName: z.string().default("WebChain"),
  coin: z.string().default("WebCoin"),
  ticker: z.string().default("WBC"),
  totalSupply: z.number().default(99999999),
  initialAlloc: z.array(z.object({
    address: z.string(),
    amount: z.number(),
  })).default([]),
  block: z.object({
    reward: z.number().default(99),
    halvingInterval: z.number().default(210000),
    targetBlockTimeSeconds: z.number().default(600),
    difficultyAdjustmentInterval: z.number().default(2016),
  }),
  bootnodes: z.array(z.string()).default([]),
  genesisTimestamp: z.number(),
  nonce: z.number().default(0),
});

export const nodeConfigSchema = z.object({
  network: z.enum(["mainnet", "testnet", "devnet", "regtest"]).default("devnet"),
  dataDir: z.string().optional(), // Override default OS path
  bootnodes: z.array(z.string()).default([]),
  dnsSeeds: z.array(z.string()).default([]),
  maxPeers: z.number().default(8),
  autoPeer: z.boolean().default(true),
  rpcPort: z.number().default(8332),
  wsPort: z.number().default(8333),
  p2pPort: z.number().default(30303),
  targetBlockTime: z.number().default(600),
  halvingInterval: z.number().default(210000),
  difficultyAdjustmentInterval: z.number().default(2016),
  rewardPerBlock: z.number().default(99),
});

// ============================================================================
// API REQUEST/RESPONSE SCHEMAS
// ============================================================================

// Node Status
export const nodeStatusSchema = z.object({
  chainName: z.string(),
  network: z.string(),
  version: z.string(),
  blockHeight: z.number(),
  bestBlockHash: z.string(),
  difficulty: z.number(),
  hashrate: z.number(), // Network hashrate estimate
  peers: z.number(),
  circulatingSupply: z.number(),
  totalSupply: z.number(),
  isMining: z.boolean(),
  syncProgress: z.number(), // 0-100%
});

// Address Balance
export const addressBalanceSchema = z.object({
  address: z.string(),
  balance: z.number(),
  received: z.number(), // Total received
  spent: z.number(), // Total spent
  utxos: z.array(utxoSchema),
  txCount: z.number(),
});

// Send Transaction Request
export const sendTransactionSchema = z.object({
  from: z.string(), // Sender address
  to: z.string(), // Recipient address
  amount: z.number().positive(),
  fee: z.number().positive(),
  changeAddress: z.string().optional(),
  utxos: z.array(z.string()).optional(), // Specific UTXOs to use
});

// Search Query
export const searchQuerySchema = z.object({
  query: z.string(), // Can be: block height, block hash, txid, or address
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type TxInput = z.infer<typeof txInputSchema>;
export type TxOutput = z.infer<typeof txOutputSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type BlockHeader = z.infer<typeof blockHeaderSchema>;
export type Block = z.infer<typeof blockSchema>;
export type UTXO = z.infer<typeof utxoSchema>;

export type WalletAddress = z.infer<typeof walletAddressSchema>;
export type Keystore = z.infer<typeof keystoreSchema>;
export type Wallet = z.infer<typeof walletSchema>;
export type CreateWallet = z.infer<typeof createWalletSchema>;
export type ImportWallet = z.infer<typeof importWalletSchema>;

export type Peer = z.infer<typeof peerSchema>;
export type PeerCapabilities = z.infer<typeof peerCapabilitiesSchema>;
export type HandshakeMessage = z.infer<typeof handshakeMessageSchema>;
export type InvMessage = z.infer<typeof invMessageSchema>;
export type GetDataMessage = z.infer<typeof getDataMessageSchema>;
export type P2PMessage = z.infer<typeof p2pMessageSchema>;

export type MiningStats = z.infer<typeof miningStatsSchema>;
export type StartMining = z.infer<typeof startMiningSchema>;

export type GenesisConfig = z.infer<typeof genesisConfigSchema>;
export type NodeConfig = z.infer<typeof nodeConfigSchema>;

export type NodeStatus = z.infer<typeof nodeStatusSchema>;
export type AddressBalance = z.infer<typeof addressBalanceSchema>;
export type SendTransaction = z.infer<typeof sendTransactionSchema>;
export type SearchQuery = z.infer<typeof searchQuerySchema>;
