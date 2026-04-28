import { useSearch } from "wouter";
import { useGetWalletRisk } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { ShieldAlert, AlertTriangle, ShieldCheck, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

export function RiskAnalyzer() {
  const searchString = useSearch();
  const address = new URLSearchParams(searchString).get("address");

  const isValidAddress = address && /^0x[a-fA-F0-9]{40}$/.test(address);

  const { data: risk, isLoading, error } = useGetWalletRisk(address || "", {
    query: { 
      queryKey: ["riskReport", address],
      enabled: !!isValidAddress 
    }
  });

  if (!address || !isValidAddress) return null;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-1/4 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 lg:col-span-2 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !risk) {
    return (
      <div className="p-6 rounded-xl bg-destructive/10 border border-destructive text-destructive">
        <h3 className="font-semibold text-lg">Error</h3>
        <p>Could not load risk analysis for this address.</p>
      </div>
    );
  }

  const isHighRisk = risk.score < 50;
  const isMediumRisk = risk.score >= 50 && risk.score < 80;

  const scoreColorClass = isHighRisk ? 'text-destructive' : isMediumRisk ? 'text-yellow-500' : 'text-green-500';
  const scoreBorderClass = isHighRisk ? 'border-destructive' : isMediumRisk ? 'border-yellow-500' : 'border-green-500';
  const ScoreIcon = isHighRisk ? ShieldAlert : isMediumRisk ? AlertTriangle : ShieldCheck;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <ScoreIcon className={`w-8 h-8 ${scoreColorClass}`} />
        <h1 className="text-3xl font-bold tracking-tight">Risk Analysis</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score Card */}
        <Card className="p-8 lg:col-span-1 flex flex-col items-center justify-center text-center space-y-6 relative overflow-hidden">
          <div className={`absolute top-0 w-full h-1 ${isHighRisk ? 'bg-destructive' : isMediumRisk ? 'bg-yellow-500' : 'bg-green-500'}`} />
          
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="absolute inset-0 w-full h-full -rotate-90">
              <circle 
                cx="96" cy="96" r="88" 
                className="stroke-muted fill-none" strokeWidth="12" 
              />
              <motion.circle 
                initial={{ strokeDasharray: '0 1000' }}
                animate={{ strokeDasharray: `${(risk.score / 100) * 553} 1000` }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                cx="96" cy="96" r="88" 
                className={`fill-none stroke-current ${scoreColorClass}`} 
                strokeWidth="12" 
                strokeLinecap="round" 
              />
            </svg>
            <div className="flex flex-col items-center z-10">
              <motion.span 
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className={`text-6xl font-black ${scoreColorClass}`}
              >
                {risk.score}
              </motion.span>
              <span className="text-sm text-muted-foreground font-medium uppercase tracking-widest mt-1">
                Risk Score
              </span>
            </div>
          </div>
          
          <div>
            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="text-sm text-muted-foreground uppercase tracking-wider">Grade</span>
              <span className={`text-2xl font-bold ${scoreColorClass}`}>{risk.grade}</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">{risk.verdict}</p>
          </div>
        </Card>

        {/* Factors Breakdown */}
        <Card className="p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold mb-6">Risk Factors</h3>
          <div className="space-y-6">
            {risk.factors.map(factor => (
              <div key={factor.key} className="space-y-2 group">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-medium text-foreground">{factor.label}</span>
                  <span className={`font-mono font-bold ${factor.score < 50 ? 'text-destructive' : factor.score < 80 ? 'text-yellow-500' : 'text-green-500'}`}>
                    {factor.score}/100
                  </span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${factor.score}%` }}
                    transition={{ duration: 1, delay: 0.2 }}
                    className={`h-full rounded-full ${factor.score < 50 ? 'bg-destructive' : factor.score < 80 ? 'bg-yellow-500' : 'bg-green-500'}`}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{factor.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Asset Breakdown Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 border-t-4 border-t-destructive flex flex-col">
          <h3 className="font-semibold text-destructive flex items-center gap-2 mb-4">
            <AlertCircle className="w-4 h-4" /> High Risk Tokens
          </h3>
          <div className="flex-1 space-y-4">
            {risk.breakdown.highRiskTokens.length > 0 ? (
              risk.breakdown.highRiskTokens.map(token => (
                <div key={token.contractAddress} className="flex flex-col gap-1 p-3 rounded-lg bg-destructive/5 border border-destructive/10">
                  <div className="flex justify-between font-medium">
                    <span>{token.symbol}</span>
                    <span>{Number(token.balance).toLocaleString(undefined, {maximumFractionDigits:2})}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{token.riskReason}</div>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground">No high risk tokens detected.</div>
            )}
          </div>
        </Card>

        <Card className="p-6 border-t-4 border-t-yellow-500 flex flex-col">
          <h3 className="font-semibold text-yellow-500 flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4" /> Suspicious Contracts
          </h3>
          <div className="flex-1 space-y-4">
            {risk.breakdown.suspiciousContracts.length > 0 ? (
              risk.breakdown.suspiciousContracts.map(contract => (
                <div key={contract.address} className="flex flex-col gap-1 p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/10">
                  <div className="flex justify-between font-medium">
                    <span>{contract.name || 'Unknown'}</span>
                    <Badge variant="outline" className="border-yellow-500/30 text-yellow-500 text-[10px]">
                      {contract.interactionCount} txs
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">{contract.riskReason}</div>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground">No suspicious contracts interacted with.</div>
            )}
          </div>
        </Card>

        <Card className="p-6 border-t-4 border-t-green-500 flex flex-col">
          <h3 className="font-semibold text-green-500 flex items-center gap-2 mb-4">
            <ShieldCheck className="w-4 h-4" /> Safe Assets
          </h3>
          <div className="flex-1 space-y-4">
            {risk.breakdown.safeAssets.slice(0,5).map(token => (
              <div key={token.contractAddress} className="flex justify-between items-center p-3 rounded-lg bg-muted/50 border border-border">
                <span className="font-medium">{token.symbol}</span>
                <span className="text-sm text-muted-foreground">{Number(token.balance).toLocaleString(undefined, {maximumFractionDigits:2})}</span>
              </div>
            ))}
            {risk.breakdown.safeAssets.length > 5 && (
              <div className="text-xs text-center text-muted-foreground pt-2">
                + {risk.breakdown.safeAssets.length - 5} more safe assets
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Alerts Feed */}
      {risk.alerts.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Security Alerts</h3>
          <div className="space-y-4">
            {risk.alerts.map(alert => (
              <div key={alert.id} className={`p-4 rounded-lg border flex gap-4 ${
                alert.severity === 'critical' ? 'bg-destructive/10 border-destructive text-destructive-foreground' :
                alert.severity === 'high' ? 'bg-orange-500/10 border-orange-500/50' :
                alert.severity === 'medium' ? 'bg-yellow-500/10 border-yellow-500/50' :
                'bg-muted border-border'
              }`}>
                <AlertCircle className={`w-5 h-5 shrink-0 ${alert.severity === 'critical' ? 'text-destructive' : alert.severity === 'high' ? 'text-orange-500' : 'text-yellow-500'}`} />
                <div>
                  <h4 className="font-semibold">{alert.title}</h4>
                  <p className="text-sm opacity-90 mt-1">{alert.description}</p>
                  <div className="text-xs opacity-70 mt-2 flex items-center gap-2">
                    <span>Source: {alert.source}</span>
                    <span>•</span>
                    <span>{new Date(alert.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}