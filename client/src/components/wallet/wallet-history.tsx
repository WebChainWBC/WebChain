import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import type { Wallet, Transaction } from "@shared/schema";
import { TransactionTable } from "@/components/transaction-table";
import { EmptyState } from "@/components/empty-state";
import { History } from "lucide-react";

interface WalletHistoryProps {
  wallet: Wallet;
}

export function WalletHistory({ wallet }: WalletHistoryProps) {
  const { data: transactions, isLoading } = useQuery<Transaction[]>({
    queryKey: ['/api/wallet', wallet.id, 'transactions'],
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded-md" />
            ))}
          </div>
        ) : transactions && transactions.length > 0 ? (
          <TransactionTable
            transactions={transactions}
            onTransactionClick={(txid) => window.location.href = `/explorer/tx/${txid}`}
          />
        ) : (
          <EmptyState
            icon={History}
            title="No Transactions Yet"
            description="Your transaction history will appear here once you send or receive WBC"
          />
        )}
      </CardContent>
    </Card>
  );
}
