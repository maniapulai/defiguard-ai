import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { Home } from "@/pages/Home";
import { Dashboard } from "@/pages/Dashboard";
import { RiskAnalyzer } from "@/pages/RiskAnalyzer";
import { AIInsights } from "@/pages/AIInsights";
import { Protocols } from "@/pages/Protocols";
import { AppLayout } from "@/components/layout/AppLayout";

const queryClient = new QueryClient();

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/app" component={() => <AppLayout><Dashboard /></AppLayout>} />
      <Route path="/app/risk" component={() => <AppLayout><RiskAnalyzer /></AppLayout>} />
      <Route path="/app/insights" component={() => <AppLayout><AIInsights /></AppLayout>} />
      <Route path="/app/protocols" component={() => <AppLayout><Protocols /></AppLayout>} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRoutes />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
