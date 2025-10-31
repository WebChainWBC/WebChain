import { 
  createCipheriv, 
  createDecipheriv, 
  randomBytes, 
  pbkdf2Sync,
  createHmac
} from "crypto";
import { randomUUID } from "crypto";
import type { Keystore } from "@shared/schema";

const CIPHER = 'aes-256-ctr';
const KDF = 'pbkdf2';
const ITERATIONS = 100000;
const KEY_LENGTH = 32;
const DIGEST = 'sha256';

/**
 * Encrypt data with password
 */
export function encrypt(data: Buffer, password: string): Keystore {
  const salt = randomBytes(32);
  const iv = randomBytes(16);
  
  // Derive key from password
  const key = pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, DIGEST);
  
  // Encrypt data
  const cipher = createCipheriv(CIPHER, key, iv);
  const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
  
  // Generate MAC
  const mac = createHmac('sha256', key)
    .update(Buffer.concat([iv, ciphertext]))
    .digest();
  
  return {
    version: 1,
    id: randomUUID(),
    crypto: {
      cipher: CIPHER,
      ciphertext: ciphertext.toString('hex'),
      cipherparams: {
        iv: iv.toString('hex'),
      },
      kdf: KDF,
      kdfparams: {
        iterations: ITERATIONS,
        salt: salt.toString('hex'),
        keylen: KEY_LENGTH,
        digest: DIGEST,
      },
      mac: mac.toString('hex'),
    },
  };
}

/**
 * Decrypt keystore with password
 */
export function decrypt(keystore: Keystore, password: string): Buffer {
  const { crypto } = keystore;
  
  // Derive key from password
  const salt = Buffer.from(crypto.kdfparams.salt, 'hex');
  const key = pbkdf2Sync(
    password,
    salt,
    crypto.kdfparams.iterations,
    crypto.kdfparams.keylen,
    crypto.kdfparams.digest
  );
  
  // Verify MAC
  const iv = Buffer.from(crypto.cipherparams.iv, 'hex');
  const ciphertext = Buffer.from(crypto.ciphertext, 'hex');
  const mac = createHmac('sha256', key)
    .update(Buffer.concat([iv, ciphertext]))
    .digest();
  
  if (mac.toString('hex') !== crypto.mac) {
    throw new Error('Invalid password or corrupted keystore');
  }
  
  // Decrypt data
  const decipher = createDecipheriv(crypto.cipher, key, iv);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}
