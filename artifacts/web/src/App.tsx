import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import WorkflowsList from "@/pages/workflows/index";
import NewWorkflow from "@/pages/workflows/new";
import WorkflowDetail from "@/pages/workflows/detail";
import RunsList from "@/pages/runs/index";
import RunDetail from "@/pages/runs/detail";
import Connectors from "@/pages/connectors/index";
import AgentChat from "@/pages/agent/index";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/workflows" component={WorkflowsList} />
        <Route path="/workflows/new" component={NewWorkflow} />
        <Route path="/workflows/:id" component={WorkflowDetail} />
        <Route path="/runs" component={RunsList} />
        <Route path="/runs/:id" component={RunDetail} />
        <Route path="/connectors" component={Connectors} />
        <Route path="/agent" component={AgentChat} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
