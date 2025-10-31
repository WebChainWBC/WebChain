import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddressDisplay } from "@/components/address-display";
import { QRCodeSVG } from "qrcode.react";
import type { Wallet } from "@shared/schema";

interface WalletReceiveProps {
  wallet: Wallet;
}

export function WalletReceive({ wallet }: WalletReceiveProps) {
  const address = wallet.addresses[0]?.address || "";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Receive WebCoin</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col items-center py-6">
          <div className="p-4 bg-white rounded-lg">
            <QRCodeSVG
              value={address}
              size={192}
              level="H"
              data-testid="qr-code"
            />
          </div>
          <p className="text-sm text-muted-foreground mt-4 text-center max-w-md">
            Scan this QR code to get your wallet address
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground">
            Your Address
          </label>
          <AddressDisplay address={address} />
        </div>

        <div className="p-4 rounded-lg bg-muted">
          <p className="text-sm text-muted-foreground">
            <strong>Note:</strong> Share this address to receive WBC. Make sure the sender is using the correct network.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}