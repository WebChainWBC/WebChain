import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Wallet } from "lucide-react";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { AddressBalance } from "@shared/schema";
import { TransactionTable } from "@/components/transaction-table";
import { AddressDisplay } from "@/components/address-display";

export default function AddressDetail() {
  const [, params] = useRoute("/explorer/address/:address");
  const address = params?.address;

  const { data: addressData, isLoading } = useQuery<AddressBalance>({
    queryKey: ['/api/address', address, 'balance'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading address...</p>
        </div>
      </div>
    );
  }

  if (!addressData) {
    return (
      <div className="text-center py-16">
        <h2 className="text-2xl font-bold mb-2">Address Not Found</h2>
        <p className="text-muted-foreground mb-6">The address you're looking for doesn't exist</p>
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
        <div className="flex-1">
          <h1 className="text-3xl font-bold mb-2">Address Details</h1>
          <AddressDisplay address={addressData.address} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-2">
                  Balance
                </p>
                <p className="text-2xl font-bold font-mono" data-testid="text-balance">
                  {addressData.balance.toFixed(8)} WBC
                </p>
              </div>
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                <Wallet className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-2">
                Total Received
              </p>
              <p className="text-2xl font-bold font-mono" data-testid="text-received">
                {addressData.received.toFixed(8)} WBC
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-2">
                Total Spent
              </p>
              <p className="text-2xl font-bold font-mono" data-testid="text-spent">
                {addressData.spent.toFixed(8)} WBC
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Unspent Outputs (UTXO)</CardTitle>
        </CardHeader>
        <CardContent>
          {addressData.utxos.length > 0 ? (
            <div className="space-y-2">
              {addressData.utxos.map((utxo, idx) => (
                <div key={`${utxo.txid}-${utxo.vout}`} className="flex items-center justify-between p-4 rounded-lg border" data-testid={`utxo-${idx}`}>
                  <div className="flex-1 space-y-1">
                    <code className="font-mono text-sm">
                      {utxo.txid.slice(0, 16)}...:{utxo.vout}
                    </code>
                    <p className="text-xs text-muted-foreground">
                      {utxo.confirmations} confirmations
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold">{utxo.amount.toFixed(8)} WBC</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No unspent outputs
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
