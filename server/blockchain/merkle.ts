import { doubleSha256, hashToHex } from "../crypto/hash";

/**
 * Calculate merkle root from transaction hashes
 */
export function calculateMerkleRoot(txHashes: string[]): string {
  if (txHashes.length === 0) {
    return "0".repeat(64);
  }
  
  if (txHashes.length === 1) {
    return txHashes[0];
  }
  
  let hashes = txHashes.map(h => Buffer.from(h, 'hex'));
  
  while (hashes.length > 1) {
    const newHashes: Buffer[] = [];
    
    for (let i = 0; i < hashes.length; i += 2) {
      const left = hashes[i];
      const right = i + 1 < hashes.length ? hashes[i + 1] : left;
      
      const combined = Buffer.concat([left, right]);
      const hash = doubleSha256(combined);
      newHashes.push(hash);
    }
    
    hashes = newHashes;
  }
  
  return hashToHex(hashes[0]);
}
