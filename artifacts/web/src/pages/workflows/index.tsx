import { useListWorkflows, useCreateWorkflow } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Workflow, Play, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

export default function WorkflowsList() {
  const { data: workflows, isLoading } = useListWorkflows();

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-mono text-primary">Workflows</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage and monitor all automation workflows.</p>
        </div>
        <Link href="/workflows/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Workflow
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-4">Loading workflows...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workflows?.map((workflow) => (
            <Link key={workflow.id} href={`/workflows/${workflow.id}`}>
              <Card className="hover-elevate cursor-pointer transition-all border-border hover:border-primary/50 bg-card group">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="p-2 rounded-md bg-primary/10 text-primary">
                        <Workflow className="w-4 h-4" />
                      </div>
                      <CardTitle className="text-base">{workflow.name}</CardTitle>
                    </div>
                    <Badge variant={workflow.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                      {workflow.status}
                    </Badge>
                  </div>
                  {workflow.description && (
                    <CardDescription className="line-clamp-2 text-xs mt-2">
                      {workflow.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mt-4">
                    <div className="flex items-center space-x-4">
                      <span className="flex items-center">
                        <Play className="w-3 h-3 mr-1" />
                        {workflow.runCount}
                      </span>
                      <span className="text-green-500">{workflow.successCount} ok</span>
                      {workflow.failureCount > 0 && <span className="text-red-500">{workflow.failureCount} err</span>}
                    </div>
                    <span>{formatDistanceToNow(new Date(workflow.updatedAt), { addSuffix: true })}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
          {workflows?.length === 0 && (
            <div className="col-span-full py-12 text-center text-muted-foreground bg-card/50 border border-dashed rounded-lg">
              <Workflow className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="mb-4">No workflows found.</p>
              <Link href="/workflows/new">
                <Button variant="outline">Create your first workflow</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
