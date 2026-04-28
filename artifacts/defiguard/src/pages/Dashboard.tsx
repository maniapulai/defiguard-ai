import { useSearch } from "wouter";
import { 
  useGetWalletOverview, 
  useGetWalletTokens, 
  useGetWalletTransactions,
  useGetWalletContractInteractions 
} from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Wallet, Coins, Link2, ArrowUpRight, ArrowDownRight, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Dashboard() {
  const searchString = useSearch();
  const address = new URLSearchParams(searchString).get("address");

  const isValidAddress = address && /^0x[a-fA-F0-9]{40}$/.test(address);

  const { data: overview, isLoading: overviewLoading, error: overviewError } = useGetWalletOverview(address || "", {
    query: { 
      queryKey: ["walletOverview", address],
      enabled: !!isValidAddress 
    }
  });

  const { data: tokens, isLoading: tokensLoading } = useGetWalletTokens(address || "", {
    query: { 
      queryKey: ["walletTokens", address],
      enabled: !!isValidAddress 
    }
  });

  const { data: transactions, isLoading: txLoading } = useGetWalletTransactions(address || "", {
    query: { 
      queryKey: ["walletTransactions", address],
      enabled: !!isValidAddress 
    }
  });

  const { data: contracts, isLoading: contractsLoading } = useGetWalletContractInteractions(address || "", {
    query: { 
      queryKey: ["walletContracts", address],
      enabled: !!isValidAddress 
    }
  });

  if (!address) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-4">
        <Wallet className="w-16 h-16 opacity-20" />
        <h2 className="text-xl font-semibold text-foreground">No Wallet Selected</h2>
        <p>Enter an Ethereum address in the search bar to begin analysis.</p>
      </div>
    );
  }

  if (!isValidAddress) {
    return (
      <div className="p-6 rounded-xl bg-destructive/10 border border-destructive text-destructive">
        <h3 className="font-semibold text-lg">Invalid Address</h3>
        <p>Please enter a valid Ethereum address (e.g. 0x...).</p>
      </div>
    );
  }

  if (overviewLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  if (overviewError) {
    return (
      <div className="p-6 rounded-xl bg-destructive/10 border border-destructive text-destructive">
        <h3 className="font-semibold text-lg">Error Loading Data</h3>
        <p>Could not fetch wallet overview. Ensure the address has activity.</p>
      </div>
    );
  }

  if (!overview) return null;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <div className="flex items-center gap-2 text-sm text-muted-foreground px-4 py-2 rounded-full bg-card border border-border">
          <span>{overview.address.slice(0, 6)}...{overview.address.slice(-4)}</span>
          <a 
            href={`https://etherscan.io/address/${overview.address}`} 
            target="_blank" 
            rel="noreferrer"
            className="hover:text-primary transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 flex flex-col gap-2 hover:border-primary/50 transition-colors">
          <div className="flex items-center text-muted-foreground gap-2">
            <Wallet className="w-4 h-4" />
            <span className="text-sm font-medium uppercase tracking-wider">Net Worth</span>
          </div>
          <div className="text-3xl font-bold text-foreground">
            ${overview.totalValueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </Card>
        
        <Card className="p-6 flex flex-col gap-2 hover:border-primary/50 transition-colors">
          <div className="flex items-center text-muted-foreground gap-2">
            <Coins className="w-4 h-4" />
            <span className="text-sm font-medium uppercase tracking-wider">ETH Balance</span>
          </div>
          <div className="text-3xl font-bold text-foreground">
            {Number(overview.ethBalance).toFixed(4)} <span className="text-lg text-muted-foreground font-normal">ETH</span>
          </div>
          <div className="text-xs text-muted-foreground">
            ${overview.ethBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </Card>

        <Card className="p-6 flex flex-col gap-2 hover:border-primary/50 transition-colors">
          <div className="flex items-center text-muted-foreground gap-2">
            <Activity className="w-4 h-4" />
            <span className="text-sm font-medium uppercase tracking-wider">Transactions</span>
          </div>
          <div className="text-3xl font-bold text-foreground">
            {overview.transactionCount.toLocaleString()}
          </div>
        </Card>

        <Card className="p-6 flex flex-col gap-2 hover:border-primary/50 transition-colors">
          <div className="flex items-center text-muted-foreground gap-2">
            <Link2 className="w-4 h-4" />
            <span className="text-sm font-medium uppercase tracking-wider">Contracts</span>
          </div>
          <div className="text-3xl font-bold text-foreground">
            {overview.contractInteractionCount.toLocaleString()}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
            <Coins className="w-5 h-5 text-primary" /> Token Holdings
          </h3>
          <div className="space-y-4">
            {tokensLoading ? (
              [1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)
            ) : tokens?.length ? (
              <div className="divide-y divide-border">
                {tokens.slice(0, 5).map((token) => (
                  <div key={token.contractAddress} className="py-3 flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground">
                        {token.symbol.slice(0, 2)}
                      </div>
                      <div>
                        <div className="font-medium flex items-center gap-2">
                          {token.symbol}
                          {token.riskLevel === 'high' && <Badge variant="destructive" className="text-[10px] h-4">High Risk</Badge>}
                          {token.riskLevel === 'caution' && <Badge variant="outline" className="text-[10px] h-4 border-yellow-500/50 text-yellow-500">Caution</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground">{token.name}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{Number(token.balance).toLocaleString(undefined, { maximumFractionDigits: 4 })}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No significant token holdings found.</div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" /> Recent Activity
          </h3>
          <div className="space-y-4">
            {txLoading ? (
              [1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)
            ) : transactions?.length ? (
              <div className="divide-y divide-border">
                {transactions.slice(0, 5).map((tx) => (
                  <div key={tx.hash} className="py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${
                        tx.direction === 'in' ? 'bg-green-500/10 text-green-500' : 
                        tx.direction === 'out' ? 'bg-destructive/10 text-destructive' : 
                        'bg-muted text-muted-foreground'
                      }`}>
                        {tx.direction === 'in' ? <ArrowDownRight className="w-4 h-4" /> : 
                         tx.direction === 'out' ? <ArrowUpRight className="w-4 h-4" /> : 
                         <Activity className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="font-medium flex items-center gap-2">
                          {tx.method || 'Transfer'}
                          <a href={`https://etherscan.io/tx/${tx.hash}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary">
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(tx.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-medium ${tx.direction === 'in' ? 'text-green-500' : tx.direction === 'out' ? 'text-destructive' : ''}`}>
                        {tx.direction === 'in' ? '+' : tx.direction === 'out' ? '-' : ''}
                        {Number(tx.value).toFixed(4)} ETH
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {tx.status === 'success' ? 'Success' : 'Failed'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No recent transactions found.</div>
            )}
          </div>
        </Card>
      </div>

    </div>
  );
}