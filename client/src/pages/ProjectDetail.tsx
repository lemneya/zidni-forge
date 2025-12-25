import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, useLocation, useParams } from "wouter";
import { 
  Sparkles, 
  FolderKanban, 
  Boxes, 
  Zap, 
  ArrowLeft,
  LogOut,
  Shield,
  History,
  Settings,
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  FileCode,
  AlertTriangle,
  Dna,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";

export default function ProjectDetail() {
  const { user, loading: authLoading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id || "0");

  const { data: project, isLoading: projectLoading } = trpc.projects.get.useQuery(
    { id: projectId },
    { enabled: !!user && projectId > 0 }
  );

  const { data: rules } = trpc.rules.list.useQuery(
    { projectId },
    { enabled: !!user && projectId > 0 }
  );

  const { data: generations } = trpc.generation.list.useQuery(
    { projectId },
    { enabled: !!user && projectId > 0 }
  );

  const { data: installedDna } = trpc.dnaBank.getProjectDna.useQuery(
    { projectId },
    { enabled: !!user && projectId > 0 }
  );

  const handleLogout = async () => {
    await logout();
    setLocation("/");
  };

  if (authLoading || projectLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    setLocation("/");
    return null;
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Project Not Found</h2>
          <Link href="/projects">
            <Button variant="outline">Back to Projects</Button>
          </Link>
        </div>
      </div>
    );
  }

  const locklistRules = rules?.filter(r => r.ruleType === "locklist") || [];
  const allowlistRules = rules?.filter(r => r.ruleType === "allowlist") || [];
  const otherRules = rules?.filter(r => !["locklist", "allowlist"].includes(r.ruleType)) || [];

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-64 border-r border-border/50 bg-sidebar p-4 flex flex-col">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <span className="text-xl font-bold gradient-text">Zidni Forge</span>
        </div>

        <nav className="flex-1 space-y-1">
          <Link href="/dashboard">
            <div className="nav-item">
              <Zap className="w-5 h-5" />
              <span>Dashboard</span>
            </div>
          </Link>
          <Link href="/projects">
            <div className="nav-item active">
              <FolderKanban className="w-5 h-5" />
              <span>Projects</span>
            </div>
          </Link>
          <Link href="/blocks">
            <div className="nav-item">
              <Boxes className="w-5 h-5" />
              <span>Solution Blocks</span>
            </div>
          </Link>
          <Link href="/generate">
            <div className="nav-item">
              <Sparkles className="w-5 h-5" />
              <span>Generate</span>
            </div>
          </Link>
        </nav>

        <div className="border-t border-border/50 pt-4">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="text-sm font-medium">{user.name?.[0] || "U"}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.name || "User"}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          {/* Back Button */}
          <Link href="/projects">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Projects
            </Button>
          </Link>

          {/* Project Header */}
          <div className="glass-card p-6 mb-8">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-xl bg-primary/20 flex items-center justify-center">
                  <FolderKanban className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold mb-1">{project.name}</h1>
                  <p className="text-muted-foreground mb-3">
                    {project.description || "No description"}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="badge-info">{project.stack}</span>
                    <span className={`badge-${project.status === 'active' ? 'success' : 'warning'}`}>
                      {project.status}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/rules/${project.id}`}>
                  <Button variant="outline">
                    <Shield className="w-4 h-4 mr-2" />
                    Manage Rules
                  </Button>
                </Link>
                <Link href={`/generate/${project.id}`}>
                  <Button className="glow-primary">
                    <Play className="w-4 h-4 mr-2" />
                    Generate Code
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="glass-card p-1">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="rules">Rules ({rules?.length || 0})</TabsTrigger>
              <TabsTrigger value="history">Generation History</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="stats-card">
                  <Shield className="w-5 h-5 text-primary mb-2" />
                  <div className="stats-value">{rules?.length || 0}</div>
                  <div className="stats-label">Constitutional Rules</div>
                </div>
                <div className="stats-card">
                  <History className="w-5 h-5 text-accent mb-2" />
                  <div className="stats-value">{generations?.length || 0}</div>
                  <div className="stats-label">Generations</div>
                </div>
                <div className="stats-card">
                  <AlertTriangle className="w-5 h-5 text-chart-3 mb-2" />
                  <div className="stats-value">
                    {generations?.filter(g => g.status === "blocked").length || 0}
                  </div>
                  <div className="stats-label">Violations Blocked</div>
                </div>
              </div>

              {/* Quick Rules Summary */}
              <div className="glass-card p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />
                  Rules Summary
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                    <div className="flex items-center gap-2 mb-2">
                      <XCircle className="w-4 h-4 text-destructive" />
                      <span className="font-medium">Locked Files</span>
                    </div>
                    <p className="text-2xl font-bold text-destructive">{locklistRules.length}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="font-medium">Allowed Files</span>
                    </div>
                    <p className="text-2xl font-bold text-green-500">{allowlistRules.length}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-chart-3/10 border border-chart-3/20">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-4 h-4 text-chart-3" />
                      <span className="font-medium">Other Rules</span>
                    </div>
                    <p className="text-2xl font-bold text-chart-3">{otherRules.length}</p>
                  </div>
                </div>
              </div>

              {/* Installed DNA */}
              <div className="glass-card p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Dna className="w-5 h-5 text-primary" />
                  Installed DNA Templates
                </h2>
                {installedDna && installedDna.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {installedDna.map((dna) => (
                      <div key={dna.id} className="p-4 rounded-lg bg-primary/5 border border-primary/20 flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center text-xl">
                          {dna.icon}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{dna.name}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary">#{dna.rank}</span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">{dna.category}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Dna className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-muted-foreground mb-4">No DNA templates installed yet</p>
                    <Link href="/dna-bank">
                      <Button variant="outline">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Browse DNA Bank
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="rules" className="space-y-4">
              {rules && rules.length > 0 ? (
                <div className="space-y-3">
                  {rules.map((rule) => (
                    <div key={rule.id} className="rule-card">
                      <div className={`rule-icon ${rule.ruleType === 'locklist' ? 'locklist' : rule.ruleType === 'allowlist' ? 'allowlist' : 'warning'}`}>
                        {rule.ruleType === 'locklist' ? (
                          <XCircle className="w-5 h-5" />
                        ) : rule.ruleType === 'allowlist' ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <AlertTriangle className="w-5 h-5" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{rule.ruleType}</span>
                          <span className={`badge-${rule.isActive ? 'success' : 'warning'}`}>
                            {rule.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="text-sm font-mono text-muted-foreground">{rule.ruleValue}</p>
                        {rule.reason && (
                          <p className="text-xs text-muted-foreground mt-1">{rule.reason}</p>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {rule.violationsCount} violations
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass-card p-12 text-center">
                  <Shield className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-xl font-semibold mb-2">No rules defined</h3>
                  <p className="text-muted-foreground mb-6">
                    Add constitutional rules to protect your project from unwanted changes.
                  </p>
                  <Link href={`/rules/${project.id}`}>
                    <Button className="glow-primary">
                      <Shield className="w-4 h-4 mr-2" />
                      Add Rules
                    </Button>
                  </Link>
                </div>
              )}
            </TabsContent>

            <TabsContent value="history" className="space-y-4">
              {generations && generations.length > 0 ? (
                <div className="space-y-3">
                  {generations.map((gen) => (
                    <div key={gen.id} className="glass-card p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            gen.status === 'completed' ? 'bg-green-500/20' :
                            gen.status === 'blocked' ? 'bg-destructive/20' :
                            gen.status === 'failed' ? 'bg-chart-3/20' :
                            'bg-muted'
                          }`}>
                            {gen.status === 'completed' ? (
                              <CheckCircle2 className="w-5 h-5 text-green-500" />
                            ) : gen.status === 'blocked' ? (
                              <XCircle className="w-5 h-5 text-destructive" />
                            ) : gen.status === 'failed' ? (
                              <AlertTriangle className="w-5 h-5 text-chart-3" />
                            ) : (
                              <Clock className="w-5 h-5 text-muted-foreground" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium truncate max-w-md">{gen.prompt}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`badge-${
                                gen.status === 'completed' ? 'success' :
                                gen.status === 'blocked' ? 'error' :
                                gen.status === 'failed' ? 'warning' :
                                'info'
                              }`}>
                                {gen.status}
                              </span>
                              {gen.generationTimeMs && (
                                <span className="text-xs text-muted-foreground">
                                  {(gen.generationTimeMs / 1000).toFixed(1)}s
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(gen.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      {gen.errorMessage && (
                        <div className="mt-3 p-3 rounded-lg bg-destructive/10 text-sm text-destructive">
                          {gen.errorMessage}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass-card p-12 text-center">
                  <History className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-xl font-semibold mb-2">No generations yet</h3>
                  <p className="text-muted-foreground mb-6">
                    Start generating code to see your history here.
                  </p>
                  <Link href={`/generate/${project.id}`}>
                    <Button className="glow-primary">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Code
                    </Button>
                  </Link>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
