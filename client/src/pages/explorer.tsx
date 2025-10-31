import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Blocks, FileText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import type { Block, Transaction } from "@shared/schema";
import { TransactionTable } from "@/components/transaction-table";
import { Link } from "wouter";

export default function Explorer() {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: blocks, isLoading: blocksLoading } = useQuery<Block[]>({
    queryKey: ['/api/blocks'],
  });

  const { data: transactions } = useQuery<Transaction[]>({
    queryKey: ['/api/transactions'],
  });

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    
    // Determine search type and navigate
    if (!isNaN(Number(searchQuery))) {
      // Block height
      window.location.href = `/explorer/block/${searchQuery}`;
    } else if (searchQuery.length === 64) {
      // Could be block hash or txid
      window.location.href = `/explorer/tx/${searchQuery}`;
    } else if (searchQuery.startsWith('WBC')) {
      // Address
      window.location.href = `/explorer/address/${searchQuery}`;
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Explorer</h1>
        <p className="text-muted-foreground">
          Search and explore blocks, transactions, and addresses
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by block height, hash, transaction ID, or address..."
                className="pl-10 h-12"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                data-testid="input-search"
              />
            </div>
            <Button 
              size="lg" 
              onClick={handleSearch}
              data-testid="button-search"
            >
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="blocks">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="blocks" data-testid="tab-blocks">
            <Blocks className="w-4 h-4 mr-2" />
            Blocks
          </TabsTrigger>
          <TabsTrigger value="transactions" data-testid="tab-transactions">
            <FileText className="w-4 h-4 mr-2" />
            Transactions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="blocks" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Blocks</CardTitle>
            </CardHeader>
            <CardContent>
              {blocksLoading ? (
                <div className="space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="h-20 bg-muted animate-pulse rounded-md" />
                  ))}
                </div>
              ) : blocks && blocks.length > 0 ? (
                <div className="space-y-2">
                  {blocks.map((block) => (
                    <Link key={block.hash} href={`/explorer/block/${block.height}`}>
                      <div className="flex items-center justify-between p-4 rounded-lg border hover-elevate cursor-pointer" data-testid={`block-row-${block.height}`}>
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-4">
                            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                              <Blocks className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-semibold font-mono">Block #{block.height.toLocaleString()}</p>
                              <p className="text-sm text-muted-foreground font-mono">
                                {block.hash.slice(0, 32)}...
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="text-sm text-muted-foreground">{block.txCount} transactions</p>
                          <p className="font-mono font-semibold">{block.reward} WBC</p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  No blocks found
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionTable
                transactions={transactions || []}
                loading={blocksLoading}
                onTransactionClick={(txid) => window.location.href = `/explorer/tx/${txid}`}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
