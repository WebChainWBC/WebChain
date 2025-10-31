import { randomUUID } from "crypto";
import type { Wallet, CreateWallet, ImportWallet, WalletAddress } from "@shared/schema";
import { storage } from "./storage";
import { 
  generateMnemonic, 
  validateMnemonic, 
  mnemonicToSeed,
  deriveChildKey,
  getPublicKey,
  publicKeyToAddress
} from "./crypto/keys";
import { encrypt, decrypt } from "./crypto/keystore";

export class WalletService {
  /**
   * Create a new wallet
   */
  async createWallet(data: CreateWallet): Promise<{ wallet: Wallet; mnemonic: string }> {
    // Generate or use provided mnemonic
    const mnemonic = generateMnemonic(parseInt(data.mnemonicLength) as 12 | 24);
    
    // Convert mnemonic to seed
    const seed = await mnemonicToSeed(mnemonic);
    
    // Encrypt seed - store the entire keystore object as JSON
    const keystore = encrypt(seed, data.password);
    
    // Derive first address
    const addresses: WalletAddress[] = [];
    const privateKey = deriveChildKey(seed, 0);
    const publicKey = getPublicKey(privateKey);
    const address = publicKeyToAddress(publicKey);
    
    addresses.push({
      address,
      publicKey: publicKey.toString('hex'),
      path: "m/44'/0'/0'/0/0",
      index: 0,
      balance: 0,
      used: false,
    });
    
    const wallet: Wallet = {
      id: randomUUID(),
      name: data.name,
      encryptedSeed: JSON.stringify(keystore),
      addresses,
      balance: 0,
      createdAt: Date.now(),
    };
    
    await storage.saveWallet(wallet);
    
    return { wallet, mnemonic };
  }

  /**
   * Import existing wallet from mnemonic
   */
  async importWallet(data: ImportWallet): Promise<Wallet> {
    // Validate mnemonic
    if (!validateMnemonic(data.mnemonic)) {
      throw new Error('Invalid mnemonic phrase');
    }
    
    // Convert mnemonic to seed
    const seed = await mnemonicToSeed(data.mnemonic);
    
    // Encrypt seed - store the entire keystore object as JSON
    const keystore = encrypt(seed, data.password);
    
    // Derive first address
    const addresses: WalletAddress[] = [];
    const privateKey = deriveChildKey(seed, 0);
    const publicKey = getPublicKey(privateKey);
    const address = publicKeyToAddress(publicKey);
    
    addresses.push({
      address,
      publicKey: publicKey.toString('hex'),
      path: "m/44'/0'/0'/0/0",
      index: 0,
      balance: 0,
      used: false,
    });
    
    const wallet: Wallet = {
      id: randomUUID(),
      name: data.name,
      encryptedSeed: JSON.stringify(keystore),
      addresses,
      balance: 0,
      createdAt: Date.now(),
    };
    
    await storage.saveWallet(wallet);
    
    return wallet;
  }

  /**
   * Get wallet by ID
   */
  async getWallet(id: string): Promise<Wallet | undefined> {
    return storage.getWallet(id);
  }

  /**
   * Get all wallets
   */
  async getWallets(): Promise<Wallet[]> {
    return storage.getWallets();
  }

  /**
   * Get first wallet (for single-wallet mode)
   */
  async getDefaultWallet(): Promise<Wallet | undefined> {
    const wallets = await storage.getWallets();
    return wallets[0];
  }

  /**
   * Update wallet balance
   */
  async updateWalletBalance(id: string): Promise<void> {
    const wallet = await storage.getWallet(id);
    if (!wallet) return;
    
    let totalBalance = 0;
    
    for (const addr of wallet.addresses) {
      const utxos = await storage.getUTXOsByAddress(addr.address);
      const balance = utxos.reduce((sum, utxo) => sum + utxo.amount, 0);
      totalBalance += balance;
    }
    
    await storage.updateWalletBalance(id, totalBalance);
  }
}

export const walletService = new WalletService();
