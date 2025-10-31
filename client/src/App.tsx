import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { StatusBar } from "@/components/status-bar";
import Dashboard from "@/pages/dashboard";
import Explorer from "@/pages/explorer";
import WalletPage from "@/pages/wallet";
import Mining from "@/pages/mining";
import Peers from "@/pages/peers";
import Settings from "@/pages/settings";
import BlockDetail from "@/pages/block-detail";
import TransactionDetail from "@/pages/transaction-detail";
import AddressDetail from "@/pages/address-detail";
import NotFound from "@/pages/not-found";
import { useQuery } from "@tanstack/react-query";
import type { NodeStatus } from "@shared/schema";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/explorer" component={Explorer} />
      <Route path="/explorer/block/:height" component={BlockDetail} />
      <Route path="/explorer/tx/:txid" component={TransactionDetail} />
      <Route path="/explorer/address/:address" component={AddressDetail} />
      <Route path="/wallet/:tab?" component={WalletPage} />
      <Route path="/mining" component={Mining} />
      <Route path="/peers" component={Peers} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { data: status } = useQuery<NodeStatus>({
    queryKey: ['/api/status'],
    refetchInterval: 5000,
  });

  return (
    <div className="flex h-screen w-full">
      <AppSidebar />
      <div className="flex flex-col flex-1">
        <StatusBar
          network={status?.network}
          blockHeight={status?.blockHeight}
          peerCount={status?.peers}
          syncProgress={status?.syncProgress}
        />
        <main className="flex-1 overflow-auto">
          <div className="max-w-7xl mx-auto px-8 py-8">
            <Router />
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const style = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <AppContent />
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
