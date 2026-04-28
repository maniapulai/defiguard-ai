import { useEffect } from "react";
import { useSearch } from "wouter";
import { useGenerateWalletInsights } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, RefreshCw, AlertCircle, Shield } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function AIInsights() {
  const searchString = useSearch();
  const address = new URLSearchParams(searchString).get("address");

  const { mutate, data: insights, isPending, error } = useGenerateWalletInsights();

  useEffect(() => {
    if (address && !insights && !isPending) {
      mutate({ address });
    }
  }, [address]);

  if (!address) return null;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg text-primary">
            <Brain className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">AI Insights</h1>
        </div>
        <Button 
          variant="outline" 
          onClick={() => mutate({ address })}
          disabled={isPending}
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isPending ? 'animate-spin' : ''}`} />
          {isPending ? 'Analyzing...' : 'Regenerate'}
        </Button>
      </div>

      {isPending && !insights ? (
        <div className="space-y-6">
          <Skeleton className="h-32 w-full rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      ) : insights ? (
        <div className="space-y-6 animate-in fade-in duration-500">
          <Card className="p-6 bg-primary/5 border-primary/20">
            <h3 className="text-lg font-semibold text-primary mb-3">Executive Summary</h3>
            <p className="text-foreground leading-relaxed">{insights.summary}</p>
          </Card>
          
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-3">Risk Explanation</h3>
            <p className="text-muted-foreground leading-relaxed">{insights.riskExplanation}</p>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4 text-destructive">
                <AlertCircle className="w-5 h-5" />
                <h3 className="text-lg font-semibold">Behavior Patterns</h3>
              </div>
              <ul className="space-y-3">
                {insights.behaviorPatterns.map((pattern, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                    {pattern}
                  </li>
                ))}
              </ul>
            </Card>
            
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4 text-green-500">
                <Shield className="w-5 h-5" />
                <h3 className="text-lg font-semibold">Safety Suggestions</h3>
              </div>
              <ul className="space-y-3">
                {insights.safetySuggestions.map((suggestion, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                    {suggestion}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          
          <div className="text-xs text-muted-foreground text-right">
            Generated at: {new Date(insights.generatedAt).toLocaleString()}
          </div>
        </div>
      ) : null}
    </div>
  );
}
