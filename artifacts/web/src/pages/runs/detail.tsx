import { useGetRun } from "@workspace/api-client-react";
import { useParams } from "wouter";

export default function RunDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: run, isLoading } = useGetRun(Number(id));

  if (isLoading) return <div className="animate-pulse">Loading run details...</div>;
  if (!run) return <div>Run not found.</div>;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
       <h1 className="text-2xl font-bold font-mono text-primary">Run #{run.id} Details</h1>
       <div className="bg-card border border-border p-6 rounded-lg font-mono text-sm space-y-4">
         <div><span className="text-muted-foreground">Status:</span> {run.status}</div>
         <div><span className="text-muted-foreground">Started:</span> {new Date(run.startedAt).toLocaleString()}</div>
         {run.durationMs && <div><span className="text-muted-foreground">Duration:</span> {run.durationMs}ms</div>}
         {run.error && <div className="text-red-400"><span className="text-red-500/50">Error:</span> {run.error}</div>}
         
         <div className="mt-6 pt-6 border-t border-border">
           <h3 className="text-lg mb-4 text-foreground">Node Execution Logs</h3>
           <pre className="p-4 bg-background rounded border border-border overflow-x-auto text-xs text-muted-foreground">
             {JSON.stringify(run.nodeStatuses, null, 2)}
           </pre>
         </div>
       </div>
    </div>
  );
}
