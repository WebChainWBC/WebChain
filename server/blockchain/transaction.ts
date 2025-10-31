import type { Transaction, TxInput, TxOutput } from "@shared/schema";
import { doubleSha256, hashToHex } from "../crypto/hash";
import { sign, verify } from "../crypto/keys";

/**
 * Calculate transaction ID
 */
export function calculateTxId(tx: Omit<Transaction, 'txid'>): string {
  const data = JSON.stringify({
    version: tx.version,
    inputs: tx.inputs.map(i => ({ txid: i.txid, vout: i.vout })),
    outputs: tx.outputs,
    timestamp: tx.timestamp,
    lockTime: tx.lockTime,
  });
  
  return hashToHex(doubleSha256(Buffer.from(data)));
}

/**
 * Create coinbase transaction (mining reward)
 */
export function createCoinbaseTransaction(
  minerAddress: string,
  reward: number,
  blockHeight: number
): Transaction {
  const timestamp = Date.now();
  
  const coinbaseTx: Omit<Transaction, 'txid'> = {
    version: 1,
    inputs: [{
      txid: "0".repeat(64),
      vout: 0xFFFFFFFF,
      scriptSig: `Coinbase block #${blockHeight}`,
      pubKey: "",
    }],
    outputs: [{
      address: minerAddress,
      amount: reward,
      scriptPubKey: `OP_DUP OP_HASH160 ${minerAddress} OP_EQUALVERIFY OP_CHECKSIG`,
    }],
    timestamp,
    lockTime: 0,
  };
  
  const txid = calculateTxId(coinbaseTx);
  
  return { ...coinbaseTx, txid };
}

/**
 * Sign transaction inputs
 */
export async function signTransaction(
  tx: Transaction,
  privateKeys: Map<string, Buffer>
): Promise<Transaction> {
  const signedInputs: TxInput[] = [];
  
  for (const input of tx.inputs) {
    const privateKey = privateKeys.get(input.pubKey);
    if (!privateKey) {
      throw new Error(`No private key found for input ${input.txid}:${input.vout}`);
    }
    
    const message = Buffer.from(`${input.txid}:${input.vout}`);
    const signature = await sign(message, privateKey);
    
    signedInputs.push({
      ...input,
      scriptSig: signature.toString('hex'),
    });
  }
  
  return {
    ...tx,
    inputs: signedInputs,
  };
}

/**
 * Verify transaction signature
 */
export async function verifyTransactionSignature(tx: Transaction): Promise<boolean> {
  // Coinbase transactions don't need signature verification
  if (tx.inputs.length === 0 || tx.inputs[0].txid === "0".repeat(64)) {
    return true;
  }
  
  for (const input of tx.inputs) {
    try {
      const message = Buffer.from(`${input.txid}:${input.vout}`);
      const signature = Buffer.from(input.scriptSig, 'hex');
      const publicKey = Buffer.from(input.pubKey, 'hex');
      
      const isValid = await verify(message, signature, publicKey);
      if (!isValid) {
        return false;
      }
    } catch {
      return false;
    }
  }
  
  return true;
}

/**
 * Validate transaction
 */
export async function validateTransaction(tx: Transaction): Promise<boolean> {
  // Check basic structure
  if (!tx.txid || !tx.inputs || !tx.outputs) {
    return false;
  }
  
  // Verify outputs are positive
  for (const output of tx.outputs) {
    if (output.amount <= 0) {
      return false;
    }
  }
  
  // Verify signatures
  return await verifyTransactionSignature(tx);
}
