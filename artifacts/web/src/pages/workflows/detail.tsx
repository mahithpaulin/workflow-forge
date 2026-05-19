import { useGetWorkflow, useRunWorkflow, useRepairWorkflow } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play, Settings, AlertTriangle, CheckCircle2, Clock, Wrench } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function WorkflowDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: workflow, isLoading } = useGetWorkflow(Number(id));
  const { toast } = useToast();

  const runWorkflow = useRunWorkflow({
    mutation: {
      onSuccess: () => toast({ title: "Run started", description: "Workflow execution triggered." }),
      onError: () => toast({ variant: "destructive", title: "Error", description: "Failed to start run." })
    }
  });

  if (isLoading) return <div className="animate-pulse">Loading workflow details...</div>;
  if (!workflow) return <div>Workflow not found.</div>;

  return (
    <div className="space-y-6 flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-start justify-between shrink-0">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <h1 className="text-2xl font-bold font-mono text-primary">{workflow.name}</h1>
            <Badge variant={workflow.status === 'active' ? 'default' : 'secondary'}>{workflow.status}</Badge>
          </div>
          {workflow.description && <p className="text-muted-foreground">{workflow.description}</p>}
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm">
            <Settings className="w-4 h-4 mr-2" /> Configure
          </Button>
          <Button onClick={() => runWorkflow.mutate({ id: workflow.id })} disabled={runWorkflow.isPending}>
            <Play className="w-4 h-4 mr-2" /> Run Now
          </Button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-3 gap-6 min-h-0">
        <div className="col-span-2 bg-card border border-border rounded-lg relative overflow-hidden flex flex-col">
          <div className="p-3 border-b border-border bg-muted/50 flex justify-between items-center">
            <span className="text-sm font-mono font-medium">DAG Visualization</span>
          </div>
          <div className="flex-1 relative p-4 overflow-auto">
             {/* SVG visualization stub - in full version we would draw nodes and edges here based on workflow.graph */}
             <div className="absolute inset-0 flex items-center justify-center text-muted-foreground font-mono text-sm opacity-50">
               Graph Visualization
             </div>
          </div>
        </div>

        <div className="col-span-1 bg-card border border-border rounded-lg flex flex-col">
          <div className="p-3 border-b border-border bg-muted/50">
            <span className="text-sm font-mono font-medium">Run History</span>
          </div>
          <div className="flex-1 overflow-auto p-4 space-y-3">
            {workflow.runs?.map((run) => (
              <div key={run.id} className="p-3 bg-background border border-border rounded-md space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
                  </span>
                  <Badge variant="outline" className={
                    run.status === 'completed' ? 'text-green-500 border-green-500/30' :
                    run.status === 'failed' ? 'text-red-500 border-red-500/30' :
                    run.status === 'running' ? 'text-blue-500 border-blue-500/30' : ''
                  }>
                    {run.status}
                  </Badge>
                </div>
                {run.durationMs && (
                  <div className="flex items-center text-xs text-muted-foreground">
                    <Clock className="w-3 h-3 mr-1" /> {run.durationMs}ms
                  </div>
                )}
                {run.status === 'failed' && (
                  <div className="mt-2 pt-2 border-t border-border flex justify-between items-center">
                    <span className="text-xs text-red-400 line-clamp-1 flex-1 pr-2">{run.error || "Unknown error"}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-orange-500 hover:text-orange-400 hover:bg-orange-500/10 shrink-0" title="AI Repair">
                      <Wrench className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
            {(!workflow.runs || workflow.runs.length === 0) && (
              <div className="text-center text-muted-foreground text-sm py-8">
                No runs yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
