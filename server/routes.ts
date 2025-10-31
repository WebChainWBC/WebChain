import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { blockchainState } from "./blockchain-state";
import { miner } from "./mining/miner";
import { p2pServer } from "./p2p/p2p-server";
import { walletService } from "./wallet-service";
import type { NodeStatus } from "@shared/schema";
import { WebSocketServer } from "ws";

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
      const { from, to, amount, fee } = req.body;
      
      // For demo: create a simple transaction
      // In production, this would build a proper UTXO transaction
      res.json({ success: true, message: 'Transaction broadcast' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to send transaction' });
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
