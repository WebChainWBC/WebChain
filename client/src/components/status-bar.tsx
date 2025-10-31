import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Menu, Wifi, WifiOff } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";

interface StatusBarProps {
  network?: string;
  blockHeight?: number;
  totalBlocks?: number;
  peerCount?: number;
  balance?: number;
  syncProgress?: number;
}

export function StatusBar({
  network = "devnet",
  blockHeight = 0,
  totalBlocks = 0,
  peerCount = 0,
  balance = 0,
  syncProgress = 100,
}: StatusBarProps) {
  const isSynced = syncProgress >= 100;
  const networkColor = network === "mainnet" ? "bg-primary" : 
                       network === "testnet" ? "bg-chart-4" : 
                       "bg-chart-2";

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between h-14 px-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-4">
        <SidebarTrigger data-testid="button-sidebar-toggle" />
        
        <Badge 
          variant="outline" 
          className={`${networkColor} text-white border-transparent capitalize`}
          data-testid="text-network"
        >
          {network}
        </Badge>
      </div>

      <div className="flex items-center gap-6">
        {!isSynced && (
          <div className="flex items-center gap-2 text-sm" data-testid="text-sync-progress">
            <div className="w-32 h-1.5 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${syncProgress}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground font-medium">
              {syncProgress.toFixed(1)}%
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 text-sm" data-testid="text-block-height">
          <span className="text-muted-foreground">Block</span>
          <span className="font-mono font-semibold">
            {blockHeight.toLocaleString()}
            {!isSynced && <span className="text-muted-foreground"> / {totalBlocks.toLocaleString()}</span>}
          </span>
        </div>

        <div className="flex items-center gap-2" data-testid="text-peer-count">
          {peerCount > 0 ? (
            <Wifi className="w-4 h-4 text-chart-2" />
          ) : (
            <WifiOff className="w-4 h-4 text-muted-foreground" />
          )}
          <span className="text-sm font-medium">{peerCount} {peerCount === 1 ? 'Peer' : 'Peers'}</span>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-card border" data-testid="text-balance">
          <span className="text-xs text-muted-foreground">Balance</span>
          <span className="text-sm font-mono font-semibold">
            {balance.toFixed(8)} WBC
          </span>
        </div>
      </div>
    </header>
  );
}
