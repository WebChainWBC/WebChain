import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, Download, AlertTriangle } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface WalletCreateProps {
  onComplete: () => void;
}

export function WalletCreate({ onComplete }: WalletCreateProps) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mnemonicLength, setMnemonicLength] = useState<"12" | "24">("12");
  const [mnemonic, setMnemonic] = useState("");
  const [importMnemonic, setImportMnemonic] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const { toast } = useToast();

  const createWallet = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/wallet/create', {
        name,
        password,
        mnemonicLength,
      });
    },
    onSuccess: (data: any) => {
      setMnemonic(data.mnemonic);
      setStep(2);
      queryClient.invalidateQueries({ queryKey: ['/api/wallet'] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create wallet",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const importWallet = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/wallet/import', {
        name,
        password,
        mnemonic: importMnemonic,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wallet'] });
      toast({
        title: "Wallet imported",
        description: "Your wallet has been imported successfully",
      });
      onComplete();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to import wallet",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreate = () => {
    if (!name || !password) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    if (password !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure passwords match",
        variant: "destructive",
      });
      return;
    }
    createWallet.mutate();
  };

  const handleImport = () => {
    if (!name || !password || !importMnemonic) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    importWallet.mutate();
  };

  const handleConfirm = () => {
    if (!confirmed) {
      toast({
        title: "Please confirm",
        description: "You must confirm you've saved your seed phrase",
        variant: "destructive",
      });
      return;
    }
    onComplete();
  };

  if (step === 2) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Backup Your Seed Phrase</CardTitle>
            <CardDescription>
              Write down these words in order and store them safely
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Never share your seed phrase!</strong> Anyone with these words can access your funds.
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-3 md:grid-cols-4 gap-3 p-4 bg-muted rounded-lg">
              {mnemonic?.split(' ').map((word, index) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-background rounded-md">
                  <span className="text-xs text-muted-foreground font-medium">{index + 1}.</span>
                  <span className="font-mono font-medium">{word}</span>
                </div>
              )) || []}
            </div>

            <div className="flex items-start gap-3 p-4 border rounded-lg">
              <input
                type="checkbox"
                id="confirmed"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-1"
                data-testid="checkbox-confirm"
              />
              <Label htmlFor="confirmed" className="text-sm cursor-pointer">
                I have written down my seed phrase and stored it in a safe place. I understand that I cannot recover my wallet without it.
              </Label>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep(1)}
                className="flex-1"
                data-testid="button-back"
              >
                Back
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={!confirmed}
                className="flex-1"
                data-testid="button-complete"
              >
                Complete
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Create Wallet</h1>
        <p className="text-muted-foreground">
          Set up your WebChain wallet
        </p>
      </div>

      <Tabs defaultValue="create">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="create" data-testid="tab-create">
            <Wallet className="w-4 h-4 mr-2" />
            Create New
          </TabsTrigger>
          <TabsTrigger value="import" data-testid="tab-import">
            <Download className="w-4 h-4 mr-2" />
            Import Existing
          </TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Create New Wallet</CardTitle>
              <CardDescription>
                Generate a new wallet with a secure seed phrase
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Wallet Name</Label>
                <Input
                  id="name"
                  placeholder="My Wallet"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  data-testid="input-wallet-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-password"
                />
                <p className="text-xs text-muted-foreground">
                  Minimum 8 characters
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  data-testid="input-confirm-password"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mnemonicLength">Seed Phrase Length</Label>
                <Select
                  value={mnemonicLength}
                  onValueChange={(value: "12" | "24") => setMnemonicLength(value)}
                >
                  <SelectTrigger id="mnemonicLength" data-testid="select-mnemonic-length">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12 words (Standard)</SelectItem>
                    <SelectItem value="24">24 words (Extra Secure)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={handleCreate}
                disabled={createWallet.isPending}
                className="w-full"
                data-testid="button-create-wallet"
              >
                Create Wallet
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="import" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Import Wallet</CardTitle>
              <CardDescription>
                Restore a wallet from an existing seed phrase
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="import-name">Wallet Name</Label>
                <Input
                  id="import-name"
                  placeholder="My Wallet"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  data-testid="input-import-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="import-password">Password</Label>
                <Input
                  id="import-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-import-password"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mnemonic">Seed Phrase</Label>
                <textarea
                  id="mnemonic"
                  placeholder="Enter your 12 or 24 word seed phrase..."
                  value={importMnemonic}
                  onChange={(e) => setImportMnemonic(e.target.value)}
                  className="w-full min-h-[120px] p-3 rounded-md border bg-background font-mono text-sm resize-none"
                  data-testid="textarea-mnemonic"
                />
                <p className="text-xs text-muted-foreground">
                  Separate words with spaces
                </p>
              </div>

              <Button
                onClick={handleImport}
                disabled={importWallet.isPending}
                className="w-full"
                data-testid="button-import-wallet"
              >
                Import Wallet
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
