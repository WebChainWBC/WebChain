import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings as SettingsIcon, Network, HardDrive, Shield } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { NodeConfig } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { toast } = useToast();
  const [config, setConfig] = useState<Partial<NodeConfig>>({});

  const { data: currentConfig, isLoading } = useQuery<NodeConfig>({
    queryKey: ['/api/config'],
    onSuccess: (data) => setConfig(data),
  });

  const saveConfig = useMutation({
    mutationFn: async (newConfig: Partial<NodeConfig>) => {
      return apiRequest('POST', '/api/config', newConfig);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/config'] });
      toast({
        title: "Settings saved",
        description: "Configuration has been updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Save failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    saveConfig.mutate(config);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Configure your WebChain node
        </p>
      </div>

      <Tabs defaultValue="network" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 max-w-lg">
          <TabsTrigger value="network" data-testid="tab-network">
            <Network className="w-4 h-4 mr-2" />
            Network
          </TabsTrigger>
          <TabsTrigger value="storage" data-testid="tab-storage">
            <HardDrive className="w-4 h-4 mr-2" />
            Storage
          </TabsTrigger>
          <TabsTrigger value="security" data-testid="tab-security">
            <Shield className="w-4 h-4 mr-2" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="network">
          <Card>
            <CardHeader>
              <CardTitle>Network Configuration</CardTitle>
              <CardDescription>
                Configure network and P2P settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="network">Network</Label>
                <Select
                  value={config.network}
                  onValueChange={(value: any) => setConfig({ ...config, network: value })}
                >
                  <SelectTrigger id="network" data-testid="select-network">
                    <SelectValue placeholder="Select network" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mainnet">Mainnet</SelectItem>
                    <SelectItem value="testnet">Testnet</SelectItem>
                    <SelectItem value="devnet">Devnet</SelectItem>
                    <SelectItem value="regtest">Regtest</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Choose which network to connect to
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxPeers">Max Peers</Label>
                <Input
                  id="maxPeers"
                  type="number"
                  value={config.maxPeers}
                  onChange={(e) => setConfig({ ...config, maxPeers: Number(e.target.value) })}
                  data-testid="input-max-peers"
                />
                <p className="text-xs text-muted-foreground">
                  Maximum number of peer connections
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="p2pPort">P2P Port</Label>
                <Input
                  id="p2pPort"
                  type="number"
                  value={config.p2pPort}
                  onChange={(e) => setConfig({ ...config, p2pPort: Number(e.target.value) })}
                  className="font-mono"
                  data-testid="input-p2p-port"
                />
                <p className="text-xs text-muted-foreground">
                  Port for P2P connections
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rpcPort">RPC Port</Label>
                <Input
                  id="rpcPort"
                  type="number"
                  value={config.rpcPort}
                  onChange={(e) => setConfig({ ...config, rpcPort: Number(e.target.value) })}
                  className="font-mono"
                  data-testid="input-rpc-port"
                />
                <p className="text-xs text-muted-foreground">
                  Port for RPC API
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="storage">
          <Card>
            <CardHeader>
              <CardTitle>Storage Configuration</CardTitle>
              <CardDescription>
                Manage data storage locations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="dataDir">Data Directory</Label>
                <Input
                  id="dataDir"
                  value={config.dataDir || "~/.webchain"}
                  onChange={(e) => setConfig({ ...config, dataDir: e.target.value })}
                  className="font-mono"
                  data-testid="input-data-dir"
                />
                <p className="text-xs text-muted-foreground">
                  Location where blockchain data is stored
                </p>
              </div>

              <div className="p-4 rounded-lg bg-muted space-y-2">
                <p className="text-sm font-medium">Default Paths by OS:</p>
                <ul className="text-xs text-muted-foreground space-y-1 font-mono">
                  <li>• Linux: ~/.webchain</li>
                  <li>• macOS: ~/.webchain or ~/Library/Application Support/WebChain</li>
                  <li>• Windows: %USERPROFILE%\.webchain</li>
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-chart-4 bg-chart-4/5">
                <p className="text-sm font-medium text-chart-4 mb-2">⚠️ Warning</p>
                <p className="text-xs text-muted-foreground">
                  Changing the data directory requires restarting the node and may require re-syncing the blockchain.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>
                Configure security and privacy options
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 rounded-lg bg-muted space-y-2">
                <p className="text-sm font-medium">Security Best Practices:</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• Always encrypt wallet backups with a strong password</li>
                  <li>• Never share your mnemonic seed phrase</li>
                  <li>• Use different passwords for different wallets</li>
                  <li>• Keep your software up to date</li>
                  <li>• Only connect to trusted peers</li>
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-destructive bg-destructive/5">
                <p className="text-sm font-medium text-destructive mb-2">🔐 Important</p>
                <p className="text-xs text-muted-foreground">
                  Your private keys are stored encrypted on disk. Make sure to backup your wallet files and remember your passwords.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={() => setConfig(currentConfig || {})}
          data-testid="button-reset"
        >
          Reset
        </Button>
        <Button
          onClick={handleSave}
          disabled={saveConfig.isPending}
          data-testid="button-save"
        >
          Save Changes
        </Button>
      </div>
    </div>
  );
}
