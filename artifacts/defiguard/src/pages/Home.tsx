import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Shield, ArrowRight, Zap, Lock, Brain } from "lucide-react";
import { motion } from "framer-motion";

export function Home() {
  const [, setLocation] = useLocation();

  const handleDemo = () => {
    setLocation("/app?address=0x28C6c06298d514Db089934071355E5743bf21d60");
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden">
      {/* Header */}
      <header className="absolute top-0 w-full p-6 flex justify-between items-center z-20">
        <div className="flex items-center gap-2 text-primary">
          <Shield className="w-8 h-8" />
          <span className="text-xl font-bold tracking-tight">DeFiGuard AI</span>
        </div>
        <Button variant="outline" onClick={handleDemo} className="border-primary/20 hover:bg-primary/10">
          Launch App
        </Button>
      </header>

      {/* Hero */}
      <main className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-6 max-w-4xl"
        >
          <h1 className="text-5xl lg:text-7xl font-bold tracking-tighter leading-tight">
            Institutional-Grade <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-cyan-400">
              Web3 Risk Intelligence
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Scan Ethereum wallets in real-time. Uncover hidden risks, suspicious contracts, and vulnerability exposures before you interact.
          </p>
          <div className="pt-8 flex items-center justify-center gap-4">
            <Button size="lg" onClick={handleDemo} className="bg-primary text-primary-foreground hover:bg-primary/90 h-14 px-8 text-lg rounded-xl">
              Try the Demo <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </motion.div>

        {/* Feature Grid */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full mt-32"
        >
          <div className="p-6 rounded-2xl bg-card border border-border flex flex-col items-start text-left space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold">Real-Time Scanning</h3>
            <p className="text-muted-foreground leading-relaxed">
              Instant analysis of wallet balances, transaction history, and contract interactions using live node data.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-card border border-border flex flex-col items-start text-left space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold">Vulnerability Detection</h3>
            <p className="text-muted-foreground leading-relaxed">
              Identify honeypots, unverified contracts, and high-risk token holdings instantly with our proprietary scoring engine.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-card border border-border flex flex-col items-start text-left space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Brain className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold">AI-Powered Insights</h3>
            <p className="text-muted-foreground leading-relaxed">
              Understand complex on-chain behaviors with human-readable risk explanations and proactive safety suggestions.
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
