import type { Block, BlockHeader, Transaction } from "@shared/schema";
import { doubleSha256, hashToHex } from "../crypto/hash";
import { calculateMerkleRoot } from "./merkle";
import { meetsTarget } from "./difficulty";

/**
 * Calculate block hash from header
 */
export function calculateBlockHash(header: BlockHeader): string {
  const data = JSON.stringify({
    version: header.version,
    previousHash: header.previousHash,
    merkleRoot: header.merkleRoot,
    timestamp: header.timestamp,
    difficulty: header.difficulty,
    nonce: header.nonce,
  });
  
  return hashToHex(doubleSha256(Buffer.from(data)));
}

/**
 * Create genesis block
 */
export function createGenesisBlock(
  genesisTimestamp: number,
  initialAlloc: Array<{ address: string; amount: number }>
): Block {
  const transactions: Transaction[] = initialAlloc.map((alloc, idx) => ({
    txid: hashToHex(doubleSha256(Buffer.from(`genesis-${idx}`))),
    version: 1,
    inputs: [],
    outputs: [{
      address: alloc.address,
      amount: alloc.amount,
      scriptPubKey: `OP_DUP OP_HASH160 ${alloc.address} OP_EQUALVERIFY OP_CHECKSIG`,
    }],
    timestamp: genesisTimestamp,
    lockTime: 0,
  }));
  
  const merkleRoot = calculateMerkleRoot(transactions.map(tx => tx.txid));
  
  const header: BlockHeader = {
    version: 1,
    previousHash: "0".repeat(64),
    merkleRoot,
    timestamp: genesisTimestamp,
    difficulty: 0.001, // Low difficulty for genesis
    nonce: 0,
  };
  
  const hash = calculateBlockHash(header);
  
  return {
    height: 0,
    hash,
    header,
    transactions,
    size: JSON.stringify({ header, transactions }).length,
    txCount: transactions.length,
    reward: 0,
  };
}

/**
 * Validate block
 */
export function validateBlock(
  block: Block,
  previousBlock: Block | null,
  expectedDifficulty: number
): { valid: boolean; error?: string } {
  // Validate block hash
  const calculatedHash = calculateBlockHash(block.header);
  if (calculatedHash !== block.hash) {
    return { valid: false, error: 'Invalid block hash' };
  }
  
  // Validate proof of work
  if (!meetsTarget(block.hash, block.header.difficulty)) {
    return { valid: false, error: 'Hash does not meet difficulty target' };
  }
  
  // Validate previous hash (except for genesis)
  if (previousBlock && block.header.previousHash !== previousBlock.hash) {
    return { valid: false, error: 'Invalid previous block hash' };
  }
  
  // Validate merkle root
  const calculatedMerkleRoot = calculateMerkleRoot(block.transactions.map(tx => tx.txid));
  if (calculatedMerkleRoot !== block.header.merkleRoot) {
    return { valid: false, error: 'Invalid merkle root' };
  }
  
  // Validate height
  const expectedHeight = previousBlock ? previousBlock.height + 1 : 0;
  if (block.height !== expectedHeight) {
    return { valid: false, error: 'Invalid block height' };
  }
  
  // Validate timestamp (not too far in the future)
  const maxFutureTime = Date.now() + 2 * 60 * 60 * 1000; // 2 hours
  if (block.header.timestamp > maxFutureTime) {
    return { valid: false, error: 'Block timestamp too far in the future' };
  }
  
  return { valid: true };
}

/**
 * Mine block (find valid nonce)
 */
export function mineBlock(
  header: BlockHeader,
  maxAttempts = 1000000
): { hash: string; nonce: number } | null {
  let nonce = header.nonce;
  
  for (let i = 0; i < maxAttempts; i++) {
    const testHeader = { ...header, nonce };
    const hash = calculateBlockHash(testHeader);
    
    if (meetsTarget(hash, header.difficulty)) {
      return { hash, nonce };
    }
    
    nonce++;
  }
  
  return null;
}
