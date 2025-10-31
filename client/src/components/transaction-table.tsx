import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AddressDisplay } from "./address-display";
import { formatDistanceToNow } from "date-fns";
import type { Transaction } from "@shared/schema";
import { ArrowRight } from "lucide-react";

interface TransactionTableProps {
  transactions: Transaction[];
  onTransactionClick?: (txid: string) => void;
  loading?: boolean;
}

export function TransactionTable({ 
  transactions, 
  onTransactionClick,
  loading 
}: TransactionTableProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-16 bg-muted animate-pulse rounded-md" />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No transactions found
      </div>
    );
  }

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="font-medium">Transaction ID</TableHead>
            <TableHead className="font-medium">From/To</TableHead>
            <TableHead className="font-medium text-right">Amount</TableHead>
            <TableHead className="font-medium">Time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((tx) => {
            const totalOutput = tx.outputs.reduce((sum, out) => sum + out.amount, 0);
            const isCoinbase = tx.inputs.length === 0 || tx.inputs[0].txid === "0".repeat(64);
            
            return (
              <TableRow 
                key={tx.txid}
                className="cursor-pointer hover-elevate"
                onClick={() => onTransactionClick?.(tx.txid)}
                data-testid={`row-transaction-${tx.txid.slice(0, 8)}`}
              >
                <TableCell className="font-mono text-sm">
                  {tx.txid.slice(0, 12)}...{tx.txid.slice(-8)}
                </TableCell>
                <TableCell>
                  {isCoinbase ? (
                    <Badge variant="secondary" className="font-mono text-xs">
                      Coinbase
                    </Badge>
                  ) : (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-muted-foreground">
                        {tx.inputs[0]?.pubKey?.slice(0, 8)}...
                      </span>
                      <ArrowRight className="w-3 h-3 text-muted-foreground" />
                      <span className="font-mono">
                        {tx.outputs[0]?.address?.slice(0, 8)}...
                      </span>
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono font-semibold">
                  {totalOutput.toFixed(8)} WBC
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDistanceToNow(new Date(tx.timestamp), { addSuffix: true })}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
