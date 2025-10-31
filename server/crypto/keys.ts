import * as secp256k1 from "@noble/secp256k1";
import { randomBytes, createHash, createHmac } from "crypto";
import * as bip39 from "bip39";
import { sha256, hash160 } from "./hash";

// Configure @noble/secp256k1 to use Node.js crypto for SHA256
// This must be set before using any secp256k1 functions
secp256k1.hashes.sha256 = (...m: Uint8Array[]) => {
  const hash = createHash('sha256');
  for (const message of m) {
    hash.update(Buffer.from(message));
  }
  return new Uint8Array(hash.digest());
};

// Also set HMAC-SHA256 for signing (required for RFC6979 deterministic signatures)
secp256k1.hashes.hmacSha256 = (key: Uint8Array, ...ms: Uint8Array[]) => {
  const hmac = createHmac('sha256', Buffer.from(key));
  for (const message of ms) {
    hmac.update(Buffer.from(message));
  }
  return new Uint8Array(hmac.digest());
};

/**
 * Generate a new random private key
 */
export function generatePrivateKey(): Buffer {
  return randomBytes(32);
}

/**
 * Derive public key from private key
 */
export function getPublicKey(privateKey: Buffer): Buffer {
  const pubKey = secp256k1.getPublicKey(privateKey, true); // compressed
  return Buffer.from(pubKey);
}

/**
 * Generate BIP39 mnemonic
 */
export function generateMnemonic(wordCount: 12 | 24 = 12): string {
  const strength = wordCount === 12 ? 128 : 256;
  return bip39.generateMnemonic(strength);
}

/**
 * Validate BIP39 mnemonic
 */
export function validateMnemonic(mnemonic: string): boolean {
  return bip39.validateMnemonic(mnemonic);
}

/**
 * Convert mnemonic to seed
 */
export async function mnemonicToSeed(mnemonic: string, passphrase = ""): Promise<Buffer> {
  return Buffer.from(await bip39.mnemonicToSeed(mnemonic, passphrase));
}

/**
 * Derive child key from seed using simple HD derivation
 * Simplified BIP32-style derivation for demo purposes
 */
export function deriveChildKey(seed: Buffer, index: number): Buffer {
  // Simple derivation: hash(seed + index)
  const indexBuffer = Buffer.allocUnsafe(4);
  indexBuffer.writeUInt32BE(index, 0);
  const combined = Buffer.concat([seed, indexBuffer]);
  return Buffer.from(sha256(combined)).subarray(0, 32);
}

/**
 * Sign message with private key
 */
export async function sign(message: Buffer, privateKey: Buffer): Promise<Buffer> {
  const messageHash = sha256(message);
  const signature = await secp256k1.sign(messageHash, privateKey);
  return Buffer.from(signature);
}

/**
 * Verify signature
 */
export async function verify(
  message: Buffer,
  signature: Buffer,
  publicKey: Buffer
): Promise<boolean> {
  try {
    const messageHash = sha256(message);
    return secp256k1.verify(signature, messageHash, publicKey);
  } catch {
    return false;
  }
}

/**
 * Generate WebChain address from public key
 * Format: WBC1q + base58(hash160(publicKey))
 */
export function publicKeyToAddress(publicKey: Buffer): string {
  const hash = hash160(publicKey);
  const base58 = hash.toString('base64')
    .replace(/\+/g, '')
    .replace(/\//g, '')
    .replace(/=/g, '')
    .toLowerCase()
    .substring(0, 32);
  return `WBC1q${base58}`;
}

/**
 * Generate peer ID from public key
 */
export function generatePeerId(publicKey: Buffer): string {
  return publicKey.toString('base64')
    .replace(/\+/g, '')
    .replace(/\//g, '')
    .replace(/=/g, '')
    .substring(0, 20);
}
