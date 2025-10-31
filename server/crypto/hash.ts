import { createHash } from "crypto";

/**
 * Single SHA256 hash
 */
export function sha256(data: Buffer | string): Buffer {
  return createHash('sha256')
    .update(data)
    .digest();
}

/**
 * Double SHA256 hash (used for block and transaction hashing)
 */
export function doubleSha256(data: Buffer | string): Buffer {
  return sha256(sha256(data));
}

/**
 * Hash to hex string
 */
export function hashToHex(hash: Buffer): string {
  return hash.toString('hex');
}

/**
 * RIPEMD160 hash (used in address generation)
 */
export function ripemd160(data: Buffer): Buffer {
  return createHash('ripemd160')
    .update(data)
    .digest();
}

/**
 * Hash160: SHA256 then RIPEMD160 (used for Bitcoin-style addresses)
 */
export function hash160(data: Buffer): Buffer {
  return ripemd160(sha256(data));
}
