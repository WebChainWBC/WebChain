import Database from "better-sqlite3";
import { join } from "path";
import { homedir } from "os";
import { mkdirSync, existsSync } from "fs";
import type { Block, Transaction, Wallet, Peer, UTXO, NodeConfig, WalletAddress } from "@shared/schema";

// Determine data directory based on OS
function getDefaultDataDir(): string {
  const platform = process.platform;
  
  if (platform === 'win32') {
    return join(homedir(), '.webchain');
  } else if (platform === 'darwin') {
    return join(homedir(), '.webchain');
  } else {
    return join(homedir(), '.webchain');
  }
}

export interface IStorage {
  // Blockchain
  saveBlock(block: Block): Promise<void>;
  getBlock(height: number): Promise<Block | undefined>;
  getBlockByHash(hash: string): Promise<Block | undefined>;
  getBlocks(limit: number, offset: number): Promise<Block[]>;
  getBlockHeight(): Promise<number>;
  getBestBlock(): Promise<Block | undefined>;
  
  // Transactions
  saveTransaction(tx: Transaction, blockHeight: number): Promise<void>;
  getTransaction(txid: string): Promise<Transaction | undefined>;
  getTransactions(limit: number, offset: number): Promise<Transaction[]>;
  
  // UTXO
  saveUTXO(utxo: UTXO): Promise<void>;
  getUTXO(txid: string, vout: number): Promise<UTXO | undefined>;
  getUTXOsByAddress(address: string): Promise<UTXO[]>;
  deleteUTXO(txid: string, vout: number): Promise<void>;
  
  // Wallet
  saveWallet(wallet: Wallet): Promise<void>;
  getWallet(id: string): Promise<Wallet | undefined>;
  getWallets(): Promise<Wallet[]>;
  updateWalletBalance(id: string, balance: number): Promise<void>;
  
  // Peers
  savePeer(peer: Peer): Promise<void>;
  getPeer(peerId: string): Promise<Peer | undefined>;
  getPeers(): Promise<Peer[]>;
  deletePeer(peerId: string): Promise<void>;
  
  // Config
  saveConfig(config: NodeConfig): Promise<void>;
  getConfig(): Promise<NodeConfig | undefined>;
}

export class SQLiteStorage implements IStorage {
  private db: Database.Database;
  private dataDir: string;

  constructor(dataDir?: string) {
    this.dataDir = dataDir || process.env.WEBCHAIN_DATADIR || getDefaultDataDir();
    
    // Ensure data directory exists
    if (!existsSync(this.dataDir)) {
      mkdirSync(this.dataDir, { recursive: true });
    }
    
    const dbPath = join(this.dataDir, 'chain', 'blockchain.db');
    const chainDir = join(this.dataDir, 'chain');
    
    if (!existsSync(chainDir)) {
      mkdirSync(chainDir, { recursive: true });
    }
    
    this.db = new Database(dbPath);
    this.initializeTables();
  }

  private initializeTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS blocks (
        height INTEGER PRIMARY KEY,
        hash TEXT NOT NULL UNIQUE,
        header TEXT NOT NULL,
        transactions TEXT NOT NULL,
        size INTEGER NOT NULL,
        txCount INTEGER NOT NULL,
        reward REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS transactions (
        txid TEXT PRIMARY KEY,
        blockHeight INTEGER NOT NULL,
        data TEXT NOT NULL,
        timestamp INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS utxos (
        txid TEXT NOT NULL,
        vout INTEGER NOT NULL,
        address TEXT NOT NULL,
        amount REAL NOT NULL,
        scriptPubKey TEXT NOT NULL,
        blockHeight INTEGER NOT NULL,
        confirmations INTEGER NOT NULL,
        PRIMARY KEY (txid, vout)
      );

      CREATE TABLE IF NOT EXISTS wallets (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        encryptedSeed TEXT NOT NULL,
        addresses TEXT NOT NULL,
        balance REAL NOT NULL DEFAULT 0,
        createdAt INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS peers (
        peerId TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        lastSeen INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS config (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        data TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_transactions_blockHeight ON transactions(blockHeight);
      CREATE INDEX IF NOT EXISTS idx_utxos_address ON utxos(address);
    `);
  }

  // Blockchain methods
  async saveBlock(block: Block): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO blocks (height, hash, header, transactions, size, txCount, reward)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      block.height,
      block.hash,
      JSON.stringify(block.header),
      JSON.stringify(block.transactions),
      block.size,
      block.txCount,
      block.reward
    );
    
    // Save transactions
    for (const tx of block.transactions) {
      await this.saveTransaction(tx, block.height);
    }
  }

  async getBlock(height: number): Promise<Block | undefined> {
    const row = this.db.prepare('SELECT * FROM blocks WHERE height = ?').get(height) as any;
    if (!row) return undefined;
    
    return {
      height: row.height,
      hash: row.hash,
      header: JSON.parse(row.header),
      transactions: JSON.parse(row.transactions),
      size: row.size,
      txCount: row.txCount,
      reward: row.reward,
    };
  }

  async getBlockByHash(hash: string): Promise<Block | undefined> {
    const row = this.db.prepare('SELECT * FROM blocks WHERE hash = ?').get(hash) as any;
    if (!row) return undefined;
    
    return {
      height: row.height,
      hash: row.hash,
      header: JSON.parse(row.header),
      transactions: JSON.parse(row.transactions),
      size: row.size,
      txCount: row.txCount,
      reward: row.reward,
    };
  }

  async getBlocks(limit: number, offset: number): Promise<Block[]> {
    const rows = this.db.prepare('SELECT * FROM blocks ORDER BY height DESC LIMIT ? OFFSET ?').all(limit, offset) as any[];
    
    return rows.map(row => ({
      height: row.height,
      hash: row.hash,
      header: JSON.parse(row.header),
      transactions: JSON.parse(row.transactions),
      size: row.size,
      txCount: row.txCount,
      reward: row.reward,
    }));
  }

  async getBlockHeight(): Promise<number> {
    const row = this.db.prepare('SELECT MAX(height) as height FROM blocks').get() as any;
    return row?.height ?? -1;
  }

  async getBestBlock(): Promise<Block | undefined> {
    const height = await this.getBlockHeight();
    if (height < 0) return undefined;
    return this.getBlock(height);
  }

  // Transaction methods
  async saveTransaction(tx: Transaction, blockHeight: number): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO transactions (txid, blockHeight, data, timestamp)
      VALUES (?, ?, ?, ?)
    `);
    
    stmt.run(tx.txid, blockHeight, JSON.stringify(tx), tx.timestamp);
  }

  async getTransaction(txid: string): Promise<Transaction | undefined> {
    const row = this.db.prepare('SELECT data FROM transactions WHERE txid = ?').get(txid) as any;
    if (!row) return undefined;
    return JSON.parse(row.data);
  }

  async getTransactions(limit: number, offset: number): Promise<Transaction[]> {
    const rows = this.db.prepare('SELECT data FROM transactions ORDER BY timestamp DESC LIMIT ? OFFSET ?').all(limit, offset) as any[];
    return rows.map(row => JSON.parse(row.data));
  }

  // UTXO methods
  async saveUTXO(utxo: UTXO): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO utxos (txid, vout, address, amount, scriptPubKey, blockHeight, confirmations)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(utxo.txid, utxo.vout, utxo.address, utxo.amount, utxo.scriptPubKey, utxo.blockHeight, utxo.confirmations);
  }

  async getUTXO(txid: string, vout: number): Promise<UTXO | undefined> {
    const row = this.db.prepare('SELECT * FROM utxos WHERE txid = ? AND vout = ?').get(txid, vout) as any;
    if (!row) return undefined;
    
    return {
      txid: row.txid,
      vout: row.vout,
      address: row.address,
      amount: row.amount,
      scriptPubKey: row.scriptPubKey,
      blockHeight: row.blockHeight,
      confirmations: row.confirmations,
    };
  }

  async getUTXOsByAddress(address: string): Promise<UTXO[]> {
    const rows = this.db.prepare('SELECT * FROM utxos WHERE address = ?').all(address) as any[];
    
    return rows.map(row => ({
      txid: row.txid,
      vout: row.vout,
      address: row.address,
      amount: row.amount,
      scriptPubKey: row.scriptPubKey,
      blockHeight: row.blockHeight,
      confirmations: row.confirmations,
    }));
  }

  async deleteUTXO(txid: string, vout: number): Promise<void> {
    this.db.prepare('DELETE FROM utxos WHERE txid = ? AND vout = ?').run(txid, vout);
  }

  // Wallet methods
  async saveWallet(wallet: Wallet): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO wallets (id, name, encryptedSeed, addresses, balance, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      wallet.id,
      wallet.name,
      wallet.encryptedSeed,
      JSON.stringify(wallet.addresses),
      wallet.balance,
      wallet.createdAt
    );
  }

  async getWallet(id: string): Promise<Wallet | undefined> {
    const row = this.db.prepare('SELECT * FROM wallets WHERE id = ?').get(id) as any;
    if (!row) return undefined;
    
    return {
      id: row.id,
      name: row.name,
      encryptedSeed: row.encryptedSeed,
      addresses: JSON.parse(row.addresses),
      balance: row.balance,
      createdAt: row.createdAt,
    };
  }

  async getWallets(): Promise<Wallet[]> {
    const rows = this.db.prepare('SELECT * FROM wallets').all() as any[];
    
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      encryptedSeed: row.encryptedSeed,
      addresses: JSON.parse(row.addresses),
      balance: row.balance,
      createdAt: row.createdAt,
    }));
  }

  async updateWalletBalance(id: string, balance: number): Promise<void> {
    this.db.prepare('UPDATE wallets SET balance = ? WHERE id = ?').run(balance, id);
  }

  // Peer methods
  async savePeer(peer: Peer): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO peers (peerId, data, lastSeen)
      VALUES (?, ?, ?)
    `);
    
    stmt.run(peer.peerId, JSON.stringify(peer), peer.lastSeen);
  }

  async getPeer(peerId: string): Promise<Peer | undefined> {
    const row = this.db.prepare('SELECT data FROM peers WHERE peerId = ?').get(peerId) as any;
    if (!row) return undefined;
    return JSON.parse(row.data);
  }

  async getPeers(): Promise<Peer[]> {
    const rows = this.db.prepare('SELECT data FROM peers').all() as any[];
    return rows.map(row => JSON.parse(row.data));
  }

  async deletePeer(peerId: string): Promise<void> {
    this.db.prepare('DELETE FROM peers WHERE peerId = ?').run(peerId);
  }

  // Config methods
  async saveConfig(config: NodeConfig): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO config (id, data)
      VALUES (1, ?)
    `);
    
    stmt.run(JSON.stringify(config));
  }

  async getConfig(): Promise<NodeConfig | undefined> {
    const row = this.db.prepare('SELECT data FROM config WHERE id = 1').get() as any;
    if (!row) return undefined;
    return JSON.parse(row.data);
  }

  close() {
    this.db.close();
  }
}

export const storage = new SQLiteStorage();
