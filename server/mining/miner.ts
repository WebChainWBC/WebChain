import type { Block, BlockHeader, MiningStats } from "@shared/schema";
import { calculateBlockHash } from "../blockchain/block";
import { meetsTarget } from "../blockchain/difficulty";
import { EventEmitter } from "events";

export class Miner extends EventEmitter {
  private isRunning = false;
  private threads = 1;
  private totalHashes = 0;
  private blocksFound = 0;
  private sharesSubmitted = 0;
  private lastBlockReward?: number;
  private lastBlockHash?: string;
  private lastBlockHeight?: number;
  private coinbaseAddress = "";
  private targetDifficulty = 0;

  constructor() {
    super();
  }

  async start(threads: number, coinbaseAddress: string, targetDifficulty: number) {
    if (this.isRunning) {
      throw new Error('Mining already running');
    }

    this.isRunning = true;
    this.threads = threads;
    this.coinbaseAddress = coinbaseAddress;
    this.targetDifficulty = targetDifficulty;

    console.log(`Starting mining with ${threads} thread(s)`);
  }

  stop() {
    this.isRunning = false;
    console.log('Mining stopped');
  }

  /**
   * Attempt to mine a block
   */
  async mineBlock(blockTemplate: Block): Promise<{ hash: string; nonce: number } | null> {
    const header = blockTemplate.header;
    let nonce = 0;
    const maxAttempts = 100000;

    for (let i = 0; i < maxAttempts; i++) {
      const testHeader: BlockHeader = { ...header, nonce };
      const hash = calculateBlockHash(testHeader);
      
      this.totalHashes++;
      
      if (meetsTarget(hash, header.difficulty)) {
        this.blocksFound++;
        this.sharesSubmitted++;
        this.lastBlockReward = blockTemplate.reward;
        this.lastBlockHash = hash;
        this.lastBlockHeight = blockTemplate.height;
        
        this.emit('blockFound', { hash, nonce, block: blockTemplate });
        
        return { hash, nonce };
      }
      
      nonce++;
    }

    return null;
  }

  getStats(): MiningStats {
    const hashrate = this.isRunning ? (this.totalHashes / 10) : 0; // Approximate
    
    return {
      isRunning: this.isRunning,
      threads: this.threads,
      hashrate,
      totalHashes: this.totalHashes,
      blocksFound: this.blocksFound,
      lastBlockReward: this.lastBlockReward,
      lastBlockHash: this.lastBlockHash,
      lastBlockHeight: this.lastBlockHeight,
      sharesSubmitted: this.sharesSubmitted,
      targetDifficulty: this.targetDifficulty,
      coinbaseAddress: this.coinbaseAddress,
    };
  }

  isActive(): boolean {
    return this.isRunning;
  }
}

export const miner = new Miner();
