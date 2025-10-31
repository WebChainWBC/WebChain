import { StatCard } from "@/components/stat-card";
import { TransactionTable } from "@/components/transaction-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Blocks, 
  TrendingUp, 
  Wallet, 
  Users,
  Send,
  Download,
  Pickaxe
} from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { NodeStatus, Block } from "@shared/schema";

export default function Dashboard() {
  const { data: status, isLoading: statusLoading } = useQuery<NodeStatus>({
    queryKey: ['/api/status'],
  });

  const { data: recentBlocks, isLoading: blocksLoading } = useQuery<Block[]>({
    queryKey: ['/api/blocks/recent'],
  });

  const recentTransactions = recentBlocks?.flatMap(b => b.transactions).slice(0, 10) || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">
          Monitor your WebChain node and network activity
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Block Height"
          value={status?.blockHeight.toLocaleString() || '0'}
          icon={Blocks}
          mono
          testId="stat-block-height"
        />
        <StatCard
          label="Network Hashrate"
          value={status ? `${(status.hashrate / 1000000).toFixed(2)} MH/s` : '0 H/s'}
          icon={TrendingUp}
          testId="stat-hashrate"
        />
        <StatCard
          label="Your Balance"
          value={status ? `${status.circulatingSupply.toFixed(2)} WBC` : '0 WBC'}
          icon={Wallet}
          mono
          testId="stat-balance"
        />
        <StatCard
          label="Connected Peers"
          value={status?.peers || 0}
          icon={Users}
          testId="stat-peers"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="hover-elevate">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
                <Send className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Send</h3>
                <p className="text-sm text-muted-foreground">Transfer WBC</p>
              </div>
            </div>
            <Link href="/wallet/send">
              <Button className="w-full" data-testid="button-quick-send">
                Send Coins
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-chart-2/10">
                <Download className="w-6 h-6 text-chart-2" />
              </div>
              <div>
                <h3 className="font-semibold">Receive</h3>
                <p className="text-sm text-muted-foreground">Get WBC address</p>
              </div>
            </div>
            <Link href="/wallet/receive">
              <Button variant="outline" className="w-full" data-testid="button-quick-receive">
                Receive Coins
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-chart-4/10">
                <Pickaxe className="w-6 h-6 text-chart-4" />
              </div>
              <div>
                <h3 className="font-semibold">Mine</h3>
                <p className="text-sm text-muted-foreground">Start mining WBC</p>
              </div>
            </div>
            <Link href="/mining">
              <Button variant="outline" className="w-full" data-testid="button-quick-mine">
                Start Mining
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Blocks</CardTitle>
            <Link href="/explorer">
              <Button variant="ghost" size="sm" data-testid="button-view-all-blocks">
                View All
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {blocksLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded-md" />
              ))}
            </div>
          ) : recentBlocks && recentBlocks.length > 0 ? (
            <div className="space-y-2">
              {recentBlocks.slice(0, 5).map((block) => (
                <Link key={block.hash} href={`/explorer/block/${block.height}`}>
                  <div className="flex items-center justify-between p-4 rounded-lg border hover-elevate cursor-pointer" data-testid={`block-${block.height}`}>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                        <Blocks className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold font-mono">#{block.height.toLocaleString()}</p>
                        <p className="text-sm text-muted-foreground font-mono">
                          {block.hash.slice(0, 16)}...
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{block.txCount} txs</p>
                      <p className="text-sm text-muted-foreground">{block.reward} WBC</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No blocks yet
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionTable
            transactions={recentTransactions}
            loading={blocksLoading}
            onTransactionClick={(txid) => window.location.href = `/explorer/tx/${txid}`}
          />
        </CardContent>
      </Card>
    </div>
  );
}
