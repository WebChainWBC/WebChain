import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Network, 
  Wifi, 
  WifiOff,
  Plus,
  Trash2,
  Activity
} from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Peer } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function Peers() {
  const [peerUrl, setPeerUrl] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: peers, isLoading } = useQuery<Peer[]>({
    queryKey: ['/api/peers'],
    refetchInterval: 5000,
  });

  const connectPeer = useMutation({
    mutationFn: async (url: string) => {
      return apiRequest('POST', '/api/peer/connect', { url });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/peers'] });
      toast({
        title: "Peer connected",
        description: "Successfully connected to peer",
      });
      setPeerUrl("");
      setDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Connection failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const disconnectPeer = useMutation({
    mutationFn: async (peerId: string) => {
      return apiRequest('POST', '/api/peer/disconnect', { peerId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/peers'] });
      toast({
        title: "Peer disconnected",
        description: "Successfully disconnected from peer",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading peers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Peers</h1>
          <p className="text-muted-foreground">
            Manage P2P network connections
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-peer">
              <Plus className="w-4 h-4 mr-2" />
              Add Peer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Connect to Peer</DialogTitle>
              <DialogDescription>
                Enter the WebSocket URL of the peer you want to connect to
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="peer-url">Peer URL</Label>
                <Input
                  id="peer-url"
                  placeholder="ws://192.168.1.100:30303"
                  value={peerUrl}
                  onChange={(e) => setPeerUrl(e.target.value)}
                  className="font-mono"
                  data-testid="input-peer-url"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => connectPeer.mutate(peerUrl)}
                disabled={!peerUrl || connectPeer.isPending}
                data-testid="button-connect-peer"
              >
                Connect
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {peers && peers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {peers.map((peer) => (
            <Card key={peer.peerId} className="hover-elevate" data-testid={`peer-card-${peer.peerId.slice(0, 8)}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {peer.connected ? (
                      <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-chart-2/10">
                        <Wifi className="w-5 h-5 text-chart-2" />
                      </div>
                    ) : (
                      <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted">
                        <WifiOff className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-base font-mono truncate max-w-[200px]">
                        {peer.peerId.split('@')[0].slice(0, 16)}...
                      </CardTitle>
                      <p className="text-xs text-muted-foreground font-mono">
                        {peer.address}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => disconnectPeer.mutate(peer.peerId)}
                    data-testid="button-disconnect-peer"
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <Badge 
                    variant={peer.connected ? "default" : "secondary"}
                    className={peer.connected ? "bg-chart-2 text-white" : ""}
                  >
                    {peer.connected ? 'Connected' : 'Disconnected'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Height</span>
                  <span className="font-mono font-semibold">
                    #{peer.bestHeight.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Latency</span>
                  <span className="font-mono font-semibold">
                    {peer.latency ? `${peer.latency}ms` : 'N/A'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Version</span>
                  <span className="font-mono text-sm">{peer.version}</span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {peer.capabilities.mining && (
                    <Badge variant="outline" className="text-xs">Mining</Badge>
                  )}
                  {peer.capabilities.wallet && (
                    <Badge variant="outline" className="text-xs">Wallet</Badge>
                  )}
                  {peer.capabilities.node && (
                    <Badge variant="outline" className="text-xs">Node</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Network}
          title="No Peers Connected"
          description="Connect to other WebChain nodes to participate in the network"
          action={{
            label: "Add Peer",
            onClick: () => setDialogOpen(true),
          }}
        />
      )}
    </div>
  );
}
