import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { StatCard } from "@/components/stat-card";
import { 
  Pickaxe, 
  TrendingUp, 
  Award, 
  Zap,
  Play,
  Square
} from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { MiningStats } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function Mining() {
  const [threads, setThreads] = useState(1);
  const [coinbaseAddress, setCoinbaseAddress] = useState("");
  const { toast } = useToast();

  const { data: stats } = useQuery<MiningStats>({
    queryKey: ['/api/mining/stats'],
    refetchInterval: 1000, // Update every second
  });

  const startMining = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/mining/start', {
        threads,
        coinbaseAddress: coinbaseAddress || stats?.coinbaseAddress,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/mining/stats'] });
      toast({
        title: "Mining started",
        description: `Mining with ${threads} thread(s)`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to start mining",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const stopMining = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/mining/stop', {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/mining/stats'] });
      toast({
        title: "Mining stopped",
        description: "Mining has been stopped",
      });
    },
  });

  const isMining = stats?.isRunning || false;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Mining</h1>
        <p className="text-muted-foreground">
          Mine WebCoin and earn block rewards
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Hashrate"
          value={stats ? `${(stats.hashrate / 1000).toFixed(2)} KH/s` : '0 H/s'}
          icon={TrendingUp}
          testId="stat-mining-hashrate"
        />
        <StatCard
          label="Blocks Found"
          value={stats?.blocksFound || 0}
          icon={Award}
          testId="stat-blocks-found"
        />
        <StatCard
          label="Last Block Reward"
          value={stats?.lastBlockReward ? `${stats.lastBlockReward} WBC` : 'N/A'}
          icon={Pickaxe}
          mono
          testId="stat-last-reward"
        />
        <StatCard
          label="Shares Submitted"
          value={stats?.sharesSubmitted || 0}
          icon={Zap}
          testId="stat-shares"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Mining Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="threads">Thread Count: {threads}</Label>
              <Slider
                id="threads"
                min={1}
                max={8}
                step={1}
                value={[threads]}
                onValueChange={([value]) => setThreads(value)}
                disabled={isMining}
                data-testid="slider-threads"
              />
              <p className="text-xs text-muted-foreground">
                More threads = higher hashrate (uses more CPU)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="coinbase">Coinbase Address</Label>
              <Input
                id="coinbase"
                placeholder="WBC1q..."
                value={coinbaseAddress}
                onChange={(e) => setCoinbaseAddress(e.target.value)}
                disabled={isMining}
                className="font-mono"
                data-testid="input-coinbase-address"
              />
              <p className="text-xs text-muted-foreground">
                Mining rewards will be sent to this address
              </p>
            </div>

            <div className="pt-4">
              {isMining ? (
                <Button
                  onClick={() => stopMining.mutate()}
                  disabled={stopMining.isPending}
                  variant="destructive"
                  className="w-full"
                  size="lg"
                  data-testid="button-stop-mining"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Stop Mining
                </Button>
              ) : (
                <Button
                  onClick={() => startMining.mutate()}
                  disabled={startMining.isPending || !coinbaseAddress}
                  className="w-full"
                  size="lg"
                  data-testid="button-start-mining"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Mining
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mining Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
              <span className="text-sm text-muted-foreground">Status</span>
              <span className={`font-semibold ${isMining ? 'text-chart-2' : 'text-muted-foreground'}`}>
                {isMining ? 'Mining' : 'Stopped'}
              </span>
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
              <span className="text-sm text-muted-foreground">Active Threads</span>
              <span className="font-semibold font-mono">{stats?.threads || 0}</span>
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
              <span className="text-sm text-muted-foreground">Total Hashes</span>
              <span className="font-semibold font-mono">
                {(stats?.totalHashes || 0).toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
              <span className="text-sm text-muted-foreground">Target Difficulty</span>
              <span className="font-semibold font-mono">
                {stats?.targetDifficulty.toFixed(8) || 'N/A'}
              </span>
            </div>

            {stats?.lastBlockHash && (
              <div className="p-4 rounded-lg bg-muted space-y-2">
                <span className="text-sm text-muted-foreground">Last Block</span>
                <div className="font-mono text-xs break-all">
                  {stats.lastBlockHash}
                </div>
                <div className="text-sm font-semibold">
                  Height: #{stats.lastBlockHeight?.toLocaleString()}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
