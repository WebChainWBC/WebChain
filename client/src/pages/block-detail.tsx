import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Blocks } from "lucide-react";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Block } from "@shared/schema";
import { TransactionTable } from "@/components/transaction-table";
import { formatDistanceToNow } from "date-fns";

export default function BlockDetail() {
  const [, params] = useRoute("/explorer/block/:height");
  const height = params?.height;

  const { data: block, isLoading } = useQuery<Block>({
    queryKey: ['/api/block', height],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading block...</p>
        </div>
      </div>
    );
  }

  if (!block) {
    return (
      <div className="text-center py-16">
        <h2 className="text-2xl font-bold mb-2">Block Not Found</h2>
        <p className="text-muted-foreground mb-6">The block you're looking for doesn't exist</p>
        <Link href="/explorer">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Explorer
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/explorer">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Block #{block.height.toLocaleString()}</h1>
          <p className="text-muted-foreground">
            {formatDistanceToNow(new Date(block.header.timestamp * 1000), { addSuffix: true })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Block Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Height</span>
                <span className="font-mono font-semibold" data-testid="text-block-height">
                  #{block.height.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Hash</span>
                <span className="font-mono text-xs" data-testid="text-block-hash">
                  {block.hash.slice(0, 16)}...
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Timestamp</span>
                <span className="font-mono text-sm">
                  {new Date(block.header.timestamp * 1000).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Transactions</span>
                <span className="font-semibold" data-testid="text-tx-count">{block.txCount}</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Block Reward</span>
                <span className="font-mono font-semibold" data-testid="text-block-reward">
                  {block.reward} WBC
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Size</span>
                <span className="font-mono">{block.size.toLocaleString()} bytes</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Technical Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-muted space-y-1">
                <span className="text-sm text-muted-foreground">Previous Hash</span>
                <div className="font-mono text-xs break-all" data-testid="text-prev-hash">
                  {block.header.previousHash}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-muted space-y-1">
                <span className="text-sm text-muted-foreground">Merkle Root</span>
                <div className="font-mono text-xs break-all" data-testid="text-merkle-root">
                  {block.header.merkleRoot}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Nonce</span>
                <span className="font-mono font-semibold">{block.header.nonce.toLocaleString()}</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Difficulty</span>
                <span className="font-mono text-sm">{block.header.difficulty.toFixed(8)}</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm text-muted-foreground">Version</span>
                <span className="font-mono">{block.header.version}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionTable
            transactions={block.transactions}
            onTransactionClick={(txid) => window.location.href = `/explorer/tx/${txid}`}
          />
        </CardContent>
      </Card>
    </div>
  );
}
