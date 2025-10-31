import type { Block, Transaction, UTXO, NodeConfig } from "@shared/schema";
import { storage } from "./storage";
import { createGenesisBlock, validateBlock } from "./blockchain/block";
import { calculateBlockReward, calculateNextDifficulty } from "./blockchain/difficulty";
import { createCoinbaseTransaction } from "./blockchain/transaction";
import { calculateMerkleRoot } from "./blockchain/merkle";
import { calculateBlockHash } from "./blockchain/block";
import { EventEmitter } from "events";

const DEFAULT_CONFIG: NodeConfig = {
  network: "devnet",
  bootnodes: [],
  dnsSeeds: [],
  maxPeers: 8,
  autoPeer: true,
  rpcPort: 8332,
  wsPort: 8333,
  p2pPort: 30303,
  targetBlockTime: 600,
  halvingInterval: 210000,
  difficultyAdjustmentInterval: 2016,
  rewardPerBlock: 99,
};

export class BlockchainState extends EventEmitter {
  private config: NodeConfig = DEFAULT_CONFIG;
  private mempool: Transaction[] = [];

  constructor() {
    super();
  }

  async initialize() {
    // Load or create config
    const savedConfig = await storage.getConfig();
    if (savedConfig) {
      this.config = savedConfig;
    } else {
      await storage.saveConfig(this.config);
    }

    // Initialize blockchain with genesis if needed
    const height = await storage.getBlockHeight();
    if (height < 0) {
      await this.createGenesisBlock();
    }
  }

  private async createGenesisBlock() {
    const genesisTimestamp = Math.floor(Date.now() / 1000);
    const initialAlloc = [
      { address: "WBC1qdevaddress1xxxxxxxxxxxxxxxxxxxxxx", amount: 1000000 },
      { address: "WBC1qdevaddress2xxxxxxxxxxxxxxxxxxxxxx", amount: 1000000 },
    ];

    const genesis = createGenesisBlock(genesisTimestamp, initialAlloc);
    await storage.saveBlock(genesis);

    // Create UTXOs for genesis allocations
    for (const tx of genesis.transactions) {
      for (let i = 0; i < tx.outputs.length; i++) {
        const output = tx.outputs[i];
        const utxo: UTXO = {
          txid: tx.txid,
          vout: i,
          address: output.address,
          amount: output.amount,
          scriptPubKey: output.scriptPubKey,
          blockHeight: 0,
          confirmations: 1,
        };
        await storage.saveUTXO(utxo);
      }
    }

    console.log('Genesis block created:', genesis.hash);
  }

  async getConfig(): Promise<NodeConfig> {
    return this.config;
  }

  async updateConfig(newConfig: Partial<NodeConfig>): Promise<void> {
    this.config = { ...this.config, ...newConfig };
    await storage.saveConfig(this.config);
  }

  async getBestBlock(): Promise<Block | undefined> {
    return storage.getBestBlock();
  }

  async getBlockHeight(): Promise<number> {
    return storage.getBlockHeight();
  }

  async getBlock(height: number): Promise<Block | undefined> {
    return storage.getBlock(height);
  }

  async getBlocks(limit = 10, offset = 0): Promise<Block[]> {
    return storage.getBlocks(limit, offset);
  }

  async getTransaction(txid: string): Promise<Transaction | undefined> {
    return storage.getTransaction(txid);
  }

  async addToMempool(tx: Transaction) {
    this.mempool.push(tx);
    this.emit('transaction', tx);
  }

  async createBlockTemplate(minerAddress: string): Promise<Block> {
    const bestBlock = await this.getBestBlock();
    const height = bestBlock ? bestBlock.height + 1 : 0;
    
    // Calculate block reward with halving
    const reward = calculateBlockReward(height, this.config.rewardPerBlock, this.config.halvingInterval);
    
    // Create coinbase transaction
    const coinbaseTx = createCoinbaseTransaction(minerAddress, reward, height);
    
    // Get transactions from mempool (limit to prevent large blocks)
    const transactions = [coinbaseTx, ...this.mempool.slice(0, 99)];
    
    // Calculate merkle root
    const merkleRoot = calculateMerkleRoot(transactions.map(tx => tx.txid));
    
    // Calculate difficulty
    let difficulty = 0.001; // Low default for devnet
    
    if (height > 0 && height % this.config.difficultyAdjustmentInterval === 0 && bestBlock) {
      // Get block from previous adjustment
      const prevAdjustmentHeight = height - this.config.difficultyAdjustmentInterval;
      const prevAdjustmentBlock = await storage.getBlock(prevAdjustmentHeight);
      
      if (prevAdjustmentBlock) {
        const expectedTime = this.config.difficultyAdjustmentInterval * this.config.targetBlockTime;
        const actualTime = bestBlock.header.timestamp - prevAdjustmentBlock.header.timestamp;
        difficulty = calculateNextDifficulty(bestBlock.header.difficulty, expectedTime, actualTime, this.config.difficultyAdjustmentInterval);
      } else {
        difficulty = bestBlock.header.difficulty;
      }
    } else if (bestBlock) {
      difficulty = bestBlock.header.difficulty;
    }
    
    const header = {
      version: 1,
      previousHash: bestBlock ? bestBlock.hash : "0".repeat(64),
      merkleRoot,
      timestamp: Math.floor(Date.now() / 1000),
      difficulty,
      nonce: 0,
    };
    
    const block: Block = {
      height,
      hash: calculateBlockHash(header),
      header,
      transactions,
      size: JSON.stringify({ header, transactions }).length,
      txCount: transactions.length,
      reward,
    };
    
    return block;
  }

  async addBlock(block: Block): Promise<boolean> {
    const bestBlock = await this.getBestBlock();
    
    // Validate block
    const validation = validateBlock(block, bestBlock, block.header.difficulty);
    if (!validation.valid) {
      console.error('Block validation failed:', validation.error);
      return false;
    }
    
    // Save block
    await storage.saveBlock(block);
    
    // Process transactions: update UTXO set
    for (const tx of block.transactions) {
      // Remove spent UTXOs
      for (const input of tx.inputs) {
        if (input.txid !== "0".repeat(64)) {
          await storage.deleteUTXO(input.txid, input.vout);
        }
      }
      
      // Add new UTXOs
      for (let i = 0; i < tx.outputs.length; i++) {
        const output = tx.outputs[i];
        const utxo: UTXO = {
          txid: tx.txid,
          vout: i,
          address: output.address,
          amount: output.amount,
          scriptPubKey: output.scriptPubKey,
          blockHeight: block.height,
          confirmations: 1,
        };
        await storage.saveUTXO(utxo);
      }
      
      // Remove from mempool
      this.mempool = this.mempool.filter(t => t.txid !== tx.txid);
    }
    
    this.emit('block', block);
    return true;
  }

  async getAddressBalance(address: string): Promise<{ balance: number; utxos: UTXO[] }> {
    const utxos = await storage.getUTXOsByAddress(address);
    const balance = utxos.reduce((sum, utxo) => sum + utxo.amount, 0);
    
    return { balance, utxos };
  }

  async calculateCirculatingSupply(): Promise<number> {
    // Sum all UTXOs
    let supply = 0;
    const height = await this.getBlockHeight();
    
    for (let i = 0; i <= height; i++) {
      const block = await this.getBlock(i);
      if (block) {
        supply += block.reward;
      }
    }
    
    return supply;
  }
}

export const blockchainState = new BlockchainState();
