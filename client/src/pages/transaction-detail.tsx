import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Transaction } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { AddressDisplay } from "@/components/address-display";

export default function TransactionDetail() {
  const [, params] = useRoute("/explorer/tx/:txid");
  const txid = params?.txid;

  const { data: tx, isLoading } = useQuery<Transaction>({
    queryKey: ['/api/tx', txid],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading transaction...</p>
        </div>
      </div>
    );
  }

  if (!tx) {
    return (
      <div className="text-center py-16">
        <h2 className="text-2xl font-bold mb-2">Transaction Not Found</h2>
        <p className="text-muted-foreground mb-6">The transaction you're looking for doesn't exist</p>
        <Link href="/explorer">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Explorer
          </Button>
        </Link>
      </div>
    );
  }

  const isCoinbase = tx.inputs.length === 0 || tx.inputs[0].txid === "0".repeat(64);
  const totalInput = tx.inputs.reduce((sum, input) => sum, 0);
  const totalOutput = tx.outputs.reduce((sum, output) => sum + output.amount, 0);
  const fee = isCoinbase ? 0 : totalInput - totalOutput;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/explorer">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Transaction</h1>
          <p className="text-muted-foreground">
            {formatDistanceToNow(new Date(tx.timestamp), { addSuffix: true })}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Transaction Details</CardTitle>
            {isCoinbase && (
              <Badge variant="secondary" className="font-mono">
                Coinbase Transaction
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 rounded-lg bg-muted space-y-1">
            <span className="text-sm text-muted-foreground">Transaction ID</span>
            <div className="font-mono text-sm break-all" data-testid="text-txid">
              {tx.txid}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <span className="text-sm text-muted-foreground">Version</span>
              <span className="font-mono">{tx.version}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <span className="text-sm text-muted-foreground">Lock Time</span>
              <span className="font-mono">{tx.lockTime}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <span className="text-sm text-muted-foreground">Fee</span>
              <span className="font-mono font-semibold">{fee.toFixed(8)} WBC</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Inputs ({tx.inputs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {isCoinbase ? (
              <div className="p-4 rounded-lg bg-muted text-center">
                <p className="text-sm text-muted-foreground">
                  Coinbase (Newly Generated Coins)
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {tx.inputs.map((input, idx) => (
                  <div key={idx} className="p-4 rounded-lg border space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">From:</span>
                      <code className="flex-1 font-mono text-xs">
                        {input.txid.slice(0, 16)}...:{input.vout}
                      </code>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Key:</span>
                      <code className="flex-1 font-mono text-xs truncate">
                        {input.pubKey.slice(0, 32)}...
                      </code>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Outputs ({tx.outputs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {tx.outputs.map((output, idx) => (
                <div key={idx} className="p-4 rounded-lg border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Output #{idx}</span>
                    <span className="font-mono font-semibold">
                      {output.amount.toFixed(8)} WBC
                    </span>
                  </div>
                  <AddressDisplay address={output.address} truncate />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-muted text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Input</p>
              <p className="text-lg font-mono font-semibold">
                {isCoinbase ? 'N/A' : `${totalInput.toFixed(8)} WBC`}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Output</p>
              <p className="text-lg font-mono font-semibold">{totalOutput.toFixed(8)} WBC</p>
            </div>
            <div className="p-4 rounded-lg bg-muted text-center">
              <p className="text-sm text-muted-foreground mb-1">Transaction Fee</p>
              <p className="text-lg font-mono font-semibold">{fee.toFixed(8)} WBC</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
