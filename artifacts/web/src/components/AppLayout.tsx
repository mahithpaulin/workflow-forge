import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Workflow, PlayCircle, Plug, MessageSquare, Terminal } from "lucide-react";

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Dashboard", icon: Activity },
    { href: "/workflows", label: "Workflows", icon: Workflow },
    { href: "/runs", label: "Run History", icon: PlayCircle },
    { href: "/connectors", label: "Connectors", icon: Plug },
    { href: "/agent", label: "AI Agent", icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex overflow-hidden dark">
      <div className="w-64 border-r border-border bg-card flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <Terminal className="w-5 h-5 text-primary mr-2" />
          <span className="font-mono font-bold tracking-tight text-lg">WorkflowForge</span>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {links.map((link) => {
            const active = location === link.href || (link.href !== "/" && location.startsWith(link.href));
            const Icon = link.icon;
            return (
              <Link key={link.href} href={link.href} className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors ${active ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-accent"}`}>
                <Icon className="w-4 h-4 mr-3" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <main className="flex-1 overflow-auto bg-background/50 relative">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent pointer-events-none" />
        <div className="p-8 relative z-10">
          {children}
        </div>
      </main>
    </div>
  );
}
