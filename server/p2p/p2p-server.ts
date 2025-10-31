import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import type { Peer, P2PMessage, HandshakeMessage } from "@shared/schema";
import { storage } from "../storage";
import { generatePrivateKey, getPublicKey, generatePeerId } from "../crypto/keys";
import { EventEmitter } from "events";

export class P2PServer extends EventEmitter {
  private wss: WebSocketServer | null = null;
  private peers: Map<string, { ws: WebSocket; peer: Peer }> = new Map();
  private nodeId = "";
  private publicKey = "";

  constructor() {
    super();
  }

  async initialize(httpServer: Server) {
    // Generate node identity
    const privateKey = generatePrivateKey();
    const pubKey = getPublicKey(privateKey);
    this.publicKey = pubKey.toString('hex');
    this.nodeId = generatePeerId(pubKey);

    // Create WebSocket server
    this.wss = new WebSocketServer({ server: httpServer, path: '/p2p' });

    this.wss.on('connection', (ws: WebSocket) => {
      this.handleConnection(ws);
    });

    // Load saved peers
    const savedPeers = await storage.getPeers();
    for (const peer of savedPeers) {
      if (peer.connected) {
        // Attempt to reconnect
        this.connectToPeer(peer.address).catch(console.error);
      }
    }

    console.log(`P2P server initialized. Node ID: ${this.nodeId}`);
  }

  private handleConnection(ws: WebSocket) {
    console.log('New P2P connection');

    ws.on('message', async (data: Buffer) => {
      try {
        const message: P2PMessage = JSON.parse(data.toString());
        await this.handleMessage(ws, message);
      } catch (error) {
        console.error('Error handling P2P message:', error);
      }
    });

    ws.on('close', () => {
      // Find and remove peer
      for (const [peerId, { ws: peerWs }] of this.peers) {
        if (peerWs === ws) {
          this.peers.delete(peerId);
          console.log(`Peer disconnected: ${peerId}`);
          break;
        }
      }
    });

    ws.on('error', (error) => {
      console.error('P2P WebSocket error:', error);
    });
  }

  private async handleMessage(ws: WebSocket, message: P2PMessage) {
    switch (message.type) {
      case 'handshake':
        await this.handleHandshake(ws, message);
        break;
      
      case 'inv':
        // Handle inventory announcement
        this.emit('inv', message);
        break;
      
      case 'getdata':
        // Handle data request
        this.emit('getdata', message);
        break;
    }
  }

  private async handleHandshake(ws: WebSocket, message: HandshakeMessage) {
    const peer: Peer = {
      peerId: message.peerId,
      address: '', // Will be set when connecting
      publicKey: '',
      version: message.version,
      chainName: message.chainName,
      bestHeight: message.bestHeight,
      capabilities: message.capabilities,
      connected: true,
      lastSeen: Date.now(),
      score: 0,
      banned: false,
    };

    this.peers.set(message.peerId, { ws, peer });
    await storage.savePeer(peer);

    console.log(`Peer handshake completed: ${message.peerId} (height: ${message.bestHeight})`);
    
    // Send handshake response
    const response: HandshakeMessage = {
      type: 'handshake',
      peerId: this.nodeId,
      version: '1.0.0',
      chainName: 'WebChain',
      bestHeight: 0, // Will be updated with actual height
      capabilities: {
        mining: false,
        wallet: false,
        node: true,
      },
      timestamp: Date.now(),
    };

    ws.send(JSON.stringify(response));
    this.emit('peerConnected', peer);
  }

  async connectToPeer(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const ws = new WebSocket(url);

        ws.on('open', () => {
          console.log(`Connected to peer: ${url}`);

          // Send handshake
          const handshake: HandshakeMessage = {
            type: 'handshake',
            peerId: this.nodeId,
            version: '1.0.0',
            chainName: 'WebChain',
            bestHeight: 0,
            capabilities: {
              mining: false,
              wallet: false,
              node: true,
            },
            timestamp: Date.now(),
          };

          ws.send(JSON.stringify(handshake));
          resolve();
        });

        ws.on('message', async (data: Buffer) => {
          try {
            const message: P2PMessage = JSON.parse(data.toString());
            await this.handleMessage(ws, message);
          } catch (error) {
            console.error('Error handling message from peer:', error);
          }
        });

        ws.on('error', (error) => {
          console.error(`Error connecting to peer ${url}:`, error);
          reject(error);
        });

        ws.on('close', () => {
          console.log(`Disconnected from peer: ${url}`);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  async disconnectPeer(peerId: string): Promise<void> {
    const peerData = this.peers.get(peerId);
    if (peerData) {
      peerData.ws.close();
      this.peers.delete(peerId);
      await storage.deletePeer(peerId);
    }
  }

  broadcast(message: P2PMessage) {
    const data = JSON.stringify(message);
    for (const { ws } of this.peers.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    }
  }

  async getPeers(): Promise<Peer[]> {
    return Array.from(this.peers.values()).map(({ peer }) => peer);
  }

  getNodeId(): string {
    return this.nodeId;
  }
}

export const p2pServer = new P2PServer();
