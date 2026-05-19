import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateWorkflow } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bot, ArrowRight, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function NewWorkflow() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [intent, setIntent] = useState("");
  const [name, setName] = useState("");
  
  const createWorkflow = useCreateWorkflow({
    mutation: {
      onSuccess: (data) => {
        toast({ title: "Workflow created", description: "AI has generated the workflow plan." });
        setLocation(`/workflows/${data.id}`);
      },
      onError: () => {
        toast({ variant: "destructive", title: "Error", description: "Failed to create workflow." });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !intent.trim()) return;
    createWorkflow.mutate({ data: { name, intent } });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-mono text-primary flex items-center">
          <Bot className="mr-2" /> AI Builder
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Describe your goal in plain language and the AI will build the workflow DAG.</p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Describe Workflow</CardTitle>
          <CardDescription>Be as specific as possible about triggers, conditions, and actions.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Workflow Name</label>
              <Input 
                value={name} 
                onChange={e => setName(e.target.value)} 
                placeholder="e.g., Daily Sales Report" 
                className="font-mono"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Intent</label>
              <Textarea 
                value={intent}
                onChange={e => setIntent(e.target.value)}
                placeholder="Every morning at 9AM, fetch yesterday's sales from Stripe, aggregate by product, and post a summary to the #sales Slack channel..."
                className="min-h-[150px] font-mono text-sm resize-none"
                required
              />
            </div>

            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={createWorkflow.isPending || !name.trim() || !intent.trim()}>
                {createWorkflow.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating Plan...
                  </>
                ) : (
                  <>
                    Build Workflow <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
