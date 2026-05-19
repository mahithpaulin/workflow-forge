import { useListConnectors } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Globe, CreditCard, MessageSquare, Database, Archive, Mail, Webhook, Puzzle, Plus } from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  http: Globe,
  stripe: CreditCard,
  slack: MessageSquare,
  postgresql: Database,
  s3: Archive,
  email: Mail,
  webhook: Webhook,
  custom: Puzzle,
};

export default function Connectors() {
  const { data: connectors, isLoading } = useListConnectors();

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-mono text-primary">Connectors</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage external integrations and API credentials.</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Connector
        </Button>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-4">Loading connectors...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {connectors?.map((connector) => {
            const Icon = iconMap[connector.type] || Puzzle;
            return (
              <Card key={connector.id} className="bg-card border-border hover-elevate transition-all cursor-pointer">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="p-2 rounded-md bg-accent text-foreground">
                      <Icon className="w-5 h-5" />
                    </div>
                    <Badge variant={connector.status === 'active' ? 'default' : 'secondary'} className="text-[10px]">
                      {connector.status}
                    </Badge>
                  </div>
                  <CardTitle className="text-base mt-4">{connector.name}</CardTitle>
                  {connector.description && (
                    <CardDescription className="line-clamp-2 text-xs">
                      {connector.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-muted-foreground font-mono">
                    Type: {connector.type}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {connectors?.length === 0 && (
             <div className="col-span-full py-12 text-center text-muted-foreground">
               No connectors configured. Add your first integration.
             </div>
          )}
        </div>
      )}
    </div>
  );
}
