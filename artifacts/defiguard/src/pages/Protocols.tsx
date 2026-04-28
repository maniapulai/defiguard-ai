import { useListProtocols } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function Protocols() {
  const { data: protocols, isLoading } = useListProtocols({
    query: {
      queryKey: ["protocols"]
    }
  });
  const [search, setSearch] = useState("");

  const filtered = protocols?.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Protocol Safety Registry</h1>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search protocols..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-card border-border"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered?.map(protocol => (
            <Card key={protocol.slug} className="p-6 flex flex-col hover:border-primary/50 transition-colors">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold">{protocol.name}</h3>
                  <div className="text-sm text-muted-foreground">{protocol.category} • {protocol.chain}</div>
                </div>
                <Badge variant={
                  protocol.safetyLabel === 'audited' ? 'default' :
                  protocol.safetyLabel === 'established' ? 'secondary' :
                  protocol.safetyLabel === 'emerging' ? 'outline' : 'destructive'
                }>
                  {protocol.safetyLabel}
                </Badge>
              </div>
              
              <p className="text-sm text-muted-foreground mb-6 flex-1 line-clamp-3">
                {protocol.description}
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-border mt-auto">
                <div className="text-sm">
                  <span className="text-muted-foreground">TVL: </span>
                  <span className="font-semibold">
                    {protocol.tvlUsd ? `$${(protocol.tvlUsd / 1e6).toFixed(2)}M` : 'N/A'}
                  </span>
                </div>
                <a 
                  href={protocol.website} 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-primary hover:text-primary/80 transition-colors"
                >
                  <ExternalLink className="w-5 h-5" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}