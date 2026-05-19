import { useListRuns } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { PlayCircle, Clock, AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function RunsList() {
  const { data: runs, isLoading } = useListRuns({ limit: 50 });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold font-mono text-primary">Run History</h1>
        <p className="text-muted-foreground text-sm mt-1">Global execution logs across all workflows.</p>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/50 text-muted-foreground font-mono text-xs uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Run ID</th>
              <th className="px-4 py-3 font-medium">Workflow</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Started</th>
              <th className="px-4 py-3 font-medium">Duration</th>
              <th className="px-4 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading runs...</td></tr>
            ) : runs?.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No execution history found.</td></tr>
            ) : runs?.map((run) => (
              <tr key={run.id} className="hover:bg-accent/50 transition-colors group">
                <td className="px-4 py-3 font-mono text-muted-foreground">#{run.id}</td>
                <td className="px-4 py-3 font-medium">
                  <Link href={`/workflows/${run.workflowId}`} className="hover:underline hover:text-primary transition-colors">
                    {/* Note: In a real app we'd fetch workflow names or include them in list runs response */}
                    Workflow {run.workflowId}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="outline" className={
                    run.status === 'completed' ? 'text-green-500 border-green-500/30' :
                    run.status === 'failed' ? 'text-red-500 border-red-500/30' :
                    run.status === 'running' ? 'text-blue-500 border-blue-500/30 animate-pulse' : 
                    run.status === 'repaired' ? 'text-orange-500 border-orange-500/30' : ''
                  }>
                    {run.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {format(new Date(run.startedAt), "MMM d, HH:mm:ss")}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {run.durationMs ? `${run.durationMs}ms` : '-'}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/runs/${run.id}`}>
                    <button className="text-muted-foreground hover:text-primary transition-colors">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
