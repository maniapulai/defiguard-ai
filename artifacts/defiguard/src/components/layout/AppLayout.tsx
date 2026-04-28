import { useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { Shield, Activity, Search, LayoutDashboard, Brain, BookOpen } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const address = searchParams.get("address") || "";

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newAddress = formData.get("address") as string;
    if (newAddress) {
      setLocation(`${location}?address=${newAddress}`);
    }
  };

  const navItems = [
    { name: "Dashboard", href: "/app", icon: LayoutDashboard },
    { name: "Risk Analyzer", href: "/app/risk", icon: Shield },
    { name: "AI Insights", href: "/app/insights", icon: Brain },
    { name: "Protocols", href: "/app/protocols", icon: BookOpen },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card hidden md:flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-2 text-primary">
            <Shield className="w-8 h-8" />
            <span className="text-xl font-bold tracking-tight">DeFiGuard AI</span>
          </div>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <button
                key={item.name}
                onClick={() => setLocation(`${item.href}${address ? `?address=${address}` : ''}`)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-10 flex items-center px-6">
          <form onSubmit={handleSearch} className="flex-1 max-w-2xl relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              name="address"
              defaultValue={address}
              placeholder="Enter Ethereum Address (0x...)" 
              className="w-full pl-10 bg-background border-border focus-visible:ring-primary h-10"
              pattern="^0x[a-fA-F0-9]{40}$"
              title="Must be a valid Ethereum address"
            />
          </form>
        </header>

        <div className="flex-1 overflow-auto p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
