import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet as WalletIcon, Send, Download, History } from "lucide-react";
import { WalletCreate } from "@/components/wallet/wallet-create";
import { WalletSend } from "@/components/wallet/wallet-send";
import { WalletReceive } from "@/components/wallet/wallet-receive";
import { WalletHistory } from "@/components/wallet/wallet-history";
import { useQuery } from "@tanstack/react-query";
import type { Wallet } from "@shared/schema";
import { EmptyState } from "@/components/empty-state";

export default function WalletPage() {
  const [showCreateWallet, setShowCreateWallet] = useState(false);
  
  const { data: wallet, isLoading } = useQuery<Wallet>({
    queryKey: ['/api/wallet'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading wallet...</p>
        </div>
      </div>
    );
  }

  if (!wallet && !showCreateWallet) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Wallet</h1>
          <p className="text-muted-foreground">
            Manage your WebCoin wallet and transactions
          </p>
        </div>

        <EmptyState
          icon={WalletIcon}
          title="No Wallet Found"
          description="Create a new wallet or import an existing one to get started with WebChain"
          action={{
            label: "Create Wallet",
            onClick: () => setShowCreateWallet(true),
          }}
        />
      </div>
    );
  }

  if (showCreateWallet) {
    return <WalletCreate onComplete={() => setShowCreateWallet(false)} />;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Wallet</h1>
          <p className="text-muted-foreground">
            {wallet?.name || 'My Wallet'}
          </p>
        </div>
        <Card className="px-6 py-4">
          <div className="text-sm text-muted-foreground mb-1">Total Balance</div>
          <div className="text-2xl font-bold font-mono">
            {wallet?.balance.toFixed(8) || '0.00000000'} WBC
          </div>
        </Card>
      </div>

      <Tabs defaultValue="send" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 max-w-lg">
          <TabsTrigger value="send" data-testid="tab-send">
            <Send className="w-4 h-4 mr-2" />
            Send
          </TabsTrigger>
          <TabsTrigger value="receive" data-testid="tab-receive">
            <Download className="w-4 h-4 mr-2" />
            Receive
          </TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">
            <History className="w-4 h-4 mr-2" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="send">
          <WalletSend wallet={wallet!} />
        </TabsContent>

        <TabsContent value="receive">
          <WalletReceive wallet={wallet!} />
        </TabsContent>

        <TabsContent value="history">
          <WalletHistory wallet={wallet!} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
