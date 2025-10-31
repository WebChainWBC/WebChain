import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Send } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Wallet } from "@shared/schema";

interface WalletSendProps {
  wallet: Wallet;
}

export function WalletSend({ wallet }: WalletSendProps) {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [feeLevel, setFeeLevel] = useState<"low" | "medium" | "high">("medium");
  const [password, setPassword] = useState("");
  const { toast } = useToast();

  const sendTransaction = useMutation({
    mutationFn: async () => {
      const fees = { low: 0.0001, medium: 0.0005, high: 0.001 };
      return apiRequest('POST', '/api/tx/send', {
        from: wallet.addresses[0].address,
        to: recipient,
        amount: parseFloat(amount),
        fee: fees[feeLevel],
        password: password || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wallet'] });
      toast({
        title: "Transaction sent",
        description: "Your transaction has been broadcast to the network",
      });
      setRecipient("");
      setAmount("");
      setPassword("");
    },
    onError: (error: any) => {
      toast({
        title: "Transaction failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSend = () => {
    if (!recipient || !amount) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    const fees = { low: 0.0001, medium: 0.0005, high: 0.001 };
    const totalNeeded = amountNum + fees[feeLevel];
    
    if (totalNeeded > wallet.balance) {
      toast({
        title: "Insufficient balance",
        description: `You need ${totalNeeded.toFixed(8)} WBC (including fee), but only have ${wallet.balance.toFixed(8)} WBC`,
        variant: "destructive",
      });
      return;
    }

    sendTransaction.mutate();
  };

  const fees = { low: 0.0001, medium: 0.0005, high: 0.001 };
  const estimatedTimes = { low: "~30 min", medium: "~10 min", high: "~5 min" };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send WebCoin</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="recipient">Recipient Address</Label>
          <Input
            id="recipient"
            placeholder="WBC1q..."
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            className="font-mono"
            data-testid="input-recipient"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="amount">Amount (WBC)</Label>
          <div className="relative">
            <Input
              id="amount"
              type="number"
              step="0.00000001"
              placeholder="0.00000000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="font-mono"
              data-testid="input-amount"
            />
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 transform -translate-y-1/2 h-7"
              onClick={() => setAmount(wallet.balance.toString())}
              data-testid="button-max"
            >
              Max
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Available: {wallet.balance.toFixed(8)} WBC
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Wallet Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Enter wallet password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="font-mono"
            data-testid="input-password"
          />
          <p className="text-xs text-muted-foreground">
            Required to sign the transaction
          </p>
        </div>

        <div className="space-y-3">
          <Label>Transaction Fee</Label>
          <RadioGroup value={feeLevel} onValueChange={(v: any) => setFeeLevel(v)}>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-lg border hover-elevate cursor-pointer">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="low" id="low" data-testid="radio-fee-low" />
                  <Label htmlFor="low" className="cursor-pointer">
                    <div className="font-medium">Low</div>
                    <div className="text-xs text-muted-foreground">{estimatedTimes.low}</div>
                  </Label>
                </div>
                <span className="font-mono text-sm">{fees.low} WBC</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border hover-elevate cursor-pointer">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="medium" id="medium" data-testid="radio-fee-medium" />
                  <Label htmlFor="medium" className="cursor-pointer">
                    <div className="font-medium">Medium</div>
                    <div className="text-xs text-muted-foreground">{estimatedTimes.medium}</div>
                  </Label>
                </div>
                <span className="font-mono text-sm">{fees.medium} WBC</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border hover-elevate cursor-pointer">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="high" id="high" data-testid="radio-fee-high" />
                  <Label htmlFor="high" className="cursor-pointer">
                    <div className="font-medium">High</div>
                    <div className="text-xs text-muted-foreground">{estimatedTimes.high}</div>
                  </Label>
                </div>
                <span className="font-mono text-sm">{fees.high} WBC</span>
              </div>
            </div>
          </RadioGroup>
        </div>

        <div className="p-4 rounded-lg bg-muted space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-mono">{amount || '0.00000000'} WBC</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Fee</span>
            <span className="font-mono">{fees[feeLevel]} WBC</span>
          </div>
          <div className="pt-2 border-t flex items-center justify-between font-semibold">
            <span>Total</span>
            <span className="font-mono">
              {(parseFloat(amount || '0') + fees[feeLevel]).toFixed(8)} WBC
            </span>
          </div>
        </div>

        <Button
          onClick={handleSend}
          disabled={sendTransaction.isPending || !recipient || !amount || !password}
          className="w-full"
          size="lg"
          data-testid="button-send-transaction"
        >
          <Send className="w-4 h-4 mr-2" />
          Send Transaction
        </Button>
      </CardContent>
    </Card>
  );
}
