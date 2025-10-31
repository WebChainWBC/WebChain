import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { blockchainState } from "./blockchain-state";
import { miner } from "./mining/miner";
import { p2pServer } from "./p2p/p2p-server";
import { walletService } from "./wallet-service";
import type { NodeStatus, Transaction, UTXO } from "@shared/schema";
import { WebSocketServer } from "ws";
import { decrypt } from "./crypto/keystore";
import { deriveChildKey, getPublicKey } from "./crypto/keys";
import { calculateTxId, signTransaction } from "./blockchain/transaction";
import { validateTransaction } from "./blockchain/transaction";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Initialize systems
  await blockchainState.initialize();
  await p2pServer.initialize(httpServer);

  // WebSocket for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    
    // Listen to blockchain events
    const blockHandler = (block: any) => {
      ws.send(JSON.stringify({ type: 'block', data: block }));
    };
    
    const txHandler = (tx: any) => {
      ws.send(JSON.stringify({ type: 'transaction', data: tx }));
    };
    
    blockchainState.on('block', blockHandler);
    blockchainState.on('transaction', txHandler);
    
    ws.on('close', () => {
      blockchainState.off('block', blockHandler);
      blockchainState.off('transaction', txHandler);
    });
  });

  // ============================================================================
  // NODE STATUS
  // ============================================================================

  app.get('/api/status', async (req, res) => {
    try {
      const config = await blockchainState.getConfig();
      const bestBlock = await blockchainState.getBestBlock();
      const height = await blockchainState.getBlockHeight();
      const peers = await p2pServer.getPeers();
      const circulatingSupply = await blockchainState.calculateCirculatingSupply();

      const status: NodeStatus = {
        chainName: 'WebChain',
        network: config.network,
        version: '1.0.0',
        blockHeight: height,
        bestBlockHash: bestBlock?.hash || '',
        difficulty: bestBlock?.header.difficulty || 0.001,
        hashrate: 0,
        peers: peers.length,
        circulatingSupply,
        totalSupply: 99999999,
        isMining: miner.isActive(),
        syncProgress: 100,
      };

      res.json(status);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get node status' });
    }
  });

  // ============================================================================
  // BLOCKS
  // ============================================================================

  app.get('/api/blocks', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = parseInt(req.query.offset as string) || 0;
      const blocks = await blockchainState.getBlocks(limit, offset);
      res.json(blocks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get blocks' });
    }
  });

  app.get('/api/blocks/recent', async (req, res) => {
    try {
      const blocks = await blockchainState.getBlocks(10, 0);
      res.json(blocks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get recent blocks' });
    }
  });

  app.get('/api/block/:height', async (req, res) => {
    try {
      const height = parseInt(req.params.height);
      const block = await blockchainState.getBlock(height);
      
      if (!block) {
        return res.status(404).json({ error: 'Block not found' });
      }
      
      res.json(block);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get block' });
    }
  });

  // ============================================================================
  // TRANSACTIONS
  // ============================================================================

  app.get('/api/transactions', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      const transactions = await storage.getTransactions(limit, offset);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get transactions' });
    }
  });

  app.get('/api/tx/:txid', async (req, res) => {
    try {
      const tx = await blockchainState.getTransaction(req.params.txid);
      
      if (!tx) {
        return res.status(404).json({ error: 'Transaction not found' });
      }
      
      res.json(tx);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get transaction' });
    }
  });

  app.post('/api/tx/send', async (req, res) => {
    try {
      const { from, to, amount, fee, password } = req.body;
      
      // Validate input
      if (!from || !to || !amount || !fee) {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      
      if (amount <= 0 || fee <= 0) {
        return res.status(400).json({ error: 'Amount and fee must be positive' });
      }
      
      // Find wallet by address
      const wallets = await walletService.getWallets();
      const wallet = wallets.find(w => 
        w.addresses.some(addr => addr.address === from)
      );
      
      if (!wallet) {
        return res.status(404).json({ error: 'Wallet not found for sender address' });
      }
      
      // Get sender address info
      const senderAddress = wallet.addresses.find(addr => addr.address === from);
      if (!senderAddress) {
        return res.status(404).json({ error: 'Sender address not found in wallet' });
      }
      
      // Decrypt wallet to get seed
      let seed: Buffer;
      try {
        const keystore = JSON.parse(wallet.encryptedSeed);
        // Try password if provided, otherwise try empty string for dev
        const walletPassword = password || '';
        seed = decrypt(keystore, walletPassword);
      } catch (error: any) {
        if (error.message.includes('password')) {
          return res.status(401).json({ error: 'Invalid password. Please provide the wallet password.' });
        }
        throw error;
      }
      
      // Derive private key for the address
      const privateKey = deriveChildKey(seed, senderAddress.index);
      const publicKey = getPublicKey(privateKey);
      
      // Verify public key matches
      if (publicKey.toString('hex') !== senderAddress.publicKey) {
        return res.status(400).json({ error: 'Address key mismatch' });
      }
      
      // Get UTXOs for sender address
      const utxos = await storage.getUTXOsByAddress(from);
      
      if (utxos.length === 0) {
        return res.status(400).json({ error: 'No UTXOs available for sender address' });
      }
      
      // Calculate total needed (amount + fee)
      const totalNeeded = amount + fee;
      
      // Select UTXOs (simple greedy algorithm - select until we have enough)
      const selectedUTXOs: UTXO[] = [];
      let selectedAmount = 0;
      
      for (const utxo of utxos) {
        selectedUTXOs.push(utxo);
        selectedAmount += utxo.amount;
        if (selectedAmount >= totalNeeded) {
          break;
        }
      }
      
      if (selectedAmount < totalNeeded) {
        return res.status(400).json({ 
          error: `Insufficient balance. Need ${totalNeeded.toFixed(8)} WBC, have ${selectedAmount.toFixed(8)} WBC` 
        });
      }
      
      // Calculate change
      const change = selectedAmount - totalNeeded;
      
      // Create transaction inputs from selected UTXOs
      const txInputs = selectedUTXOs.map(utxo => ({
        txid: utxo.txid,
        vout: utxo.vout,
        scriptSig: '', // Will be filled after signing
        pubKey: senderAddress.publicKey,
      }));
      
      // Create transaction outputs
      const txOutputs = [
        {
          address: to,
          amount: amount,
          scriptPubKey: `OP_DUP OP_HASH160 ${to} OP_EQUALVERIFY OP_CHECKSIG`,
        }
      ];
      
      // Add change output if needed
      if (change > 0) {
        txOutputs.push({
          address: from, // Change goes back to sender
          amount: change,
          scriptPubKey: `OP_DUP OP_HASH160 ${from} OP_EQUALVERIFY OP_CHECKSIG`,
        });
      }
      
      // Create transaction
      const tx: Omit<Transaction, 'txid'> = {
        version: 1,
        inputs: txInputs,
        outputs: txOutputs,
        timestamp: Date.now(),
        lockTime: 0,
      };
      
      // Calculate transaction ID
      const txid = calculateTxId(tx);
      const transaction: Transaction = { ...tx, txid };
      
      // Sign transaction
      const privateKeys = new Map<string, Buffer>();
      privateKeys.set(senderAddress.publicKey, privateKey);
      
      const signedTx = await signTransaction(transaction, privateKeys);
      
      // Validate transaction
      const isValid = await validateTransaction(signedTx);
      if (!isValid) {
        return res.status(400).json({ error: 'Transaction validation failed' });
      }
      
      // Check if UTXOs are still unspent (basic double-spend check)
      for (const utxo of selectedUTXOs) {
        const existingUtxo = await storage.getUTXO(utxo.txid, utxo.vout);
        if (!existingUtxo) {
          return res.status(400).json({ error: 'UTXO already spent' });
        }
      }
      
      // Add to mempool
      await blockchainState.addToMempool(signedTx);
      
      res.json({ 
        success: true, 
        message: 'Transaction broadcast',
        txid: signedTx.txid 
      });
    } catch (error: any) {
      console.error('Transaction send error:', error);
      res.status(500).json({ error: error.message || 'Failed to send transaction' });
    }
  });

  // ============================================================================
  // ADDRESS
  // ============================================================================

  app.get('/api/address/:address/balance', async (req, res) => {
    try {
      const { balance, utxos } = await blockchainState.getAddressBalance(req.params.address);
      
      res.json({
        address: req.params.address,
        balance,
        received: balance,
        spent: 0,
        utxos,
        txCount: utxos.length,
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get address balance' });
    }
  });

  // ============================================================================
  // MINING
  // ============================================================================

  app.get('/api/mining/stats', async (req, res) => {
    try {
      const stats = miner.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get mining stats' });
    }
  });

  app.post('/api/mining/start', async (req, res) => {
    try {
      const { threads, coinbaseAddress } = req.body;
      
      if (!coinbaseAddress) {
        return res.status(400).json({ error: 'Coinbase address required' });
      }
      
      const bestBlock = await blockchainState.getBestBlock();
      const difficulty = bestBlock?.header.difficulty || 0.001;
      
      await miner.start(threads || 1, coinbaseAddress, difficulty);
      
      // Start background mining loop
      const mineLoop = async () => {
        if (!miner.isActive()) {
          return;
        }
        
        try {
          const blockTemplate = await blockchainState.createBlockTemplate(coinbaseAddress);
          const result = await miner.mineBlock(blockTemplate);
          
          if (result) {
            blockTemplate.hash = result.hash;
            blockTemplate.header.nonce = result.nonce;
            await blockchainState.addBlock(blockTemplate);
            console.log(`Block mined! Height: ${blockTemplate.height}, Hash: ${result.hash}`);
          }
          
          // Continue mining immediately
          setImmediate(mineLoop);
        } catch (error) {
          console.error('Mining error:', error);
          // Continue mining even on error
          setTimeout(mineLoop, 1000);
        }
      };
      
      // Start mining loop
      setImmediate(mineLoop);
      
      res.json({ success: true, message: 'Mining started' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/mining/stop', async (req, res) => {
    try {
      miner.stop();
      res.json({ success: true, message: 'Mining stopped' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to stop mining' });
    }
  });

  // ============================================================================
  // PEERS
  // ============================================================================

  app.get('/api/peers', async (req, res) => {
    try {
      const peers = await p2pServer.getPeers();
      res.json(peers);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get peers' });
    }
  });

  app.post('/api/peer/connect', async (req, res) => {
    try {
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({ error: 'Peer URL required' });
      }
      
      await p2pServer.connectToPeer(url);
      res.json({ success: true, message: 'Connected to peer' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/peer/disconnect', async (req, res) => {
    try {
      const { peerId } = req.body;
      await p2pServer.disconnectPeer(peerId);
      res.json({ success: true, message: 'Disconnected from peer' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to disconnect peer' });
    }
  });

  // ============================================================================
  // WALLET
  // ============================================================================

  app.get('/api/wallet', async (req, res) => {
    try {
      const wallet = await walletService.getDefaultWallet();
      
      if (!wallet) {
        return res.status(404).json({ error: 'No wallet found' });
      }
      
      // Update balance
      await walletService.updateWalletBalance(wallet.id);
      const updatedWallet = await walletService.getWallet(wallet.id);
      
      res.json(updatedWallet);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get wallet' });
    }
  });

  app.post('/api/wallet/create', async (req, res) => {
    try {
      const { wallet, mnemonic } = await walletService.createWallet(req.body);
      res.json({ wallet, mnemonic });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/wallet/import', async (req, res) => {
    try {
      const wallet = await walletService.importWallet(req.body);
      res.json(wallet);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/wallet/:id/transactions', async (req, res) => {
    try {
      const wallet = await walletService.getWallet(req.params.id);
      
      if (!wallet) {
        return res.status(404).json({ error: 'Wallet not found' });
      }
      
      // Get transactions for all wallet addresses
      const allTxs: any[] = [];
      
      for (const addr of wallet.addresses) {
        const utxos = await storage.getUTXOsByAddress(addr.address);
        for (const utxo of utxos) {
          const tx = await storage.getTransaction(utxo.txid);
          if (tx && !allTxs.find(t => t.txid === tx.txid)) {
            allTxs.push(tx);
          }
        }
      }
      
      res.json(allTxs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get wallet transactions' });
    }
  });

  // ============================================================================
  // CONFIG
  // ============================================================================

  app.get('/api/config', async (req, res) => {
    try {
      const config = await blockchainState.getConfig();
      res.json(config);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get config' });
    }
  });

  app.post('/api/config', async (req, res) => {
    try {
      await blockchainState.updateConfig(req.body);
      const config = await blockchainState.getConfig();
      res.json(config);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update config' });
    }
  });

  return httpServer;
}
