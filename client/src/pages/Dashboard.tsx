import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import {
  Sparkles, 
  FolderKanban, 
  Boxes, 
  Zap, 
  Shield,
  Plus,
  ArrowRight,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  Dna,
  Database,
  Wand2,
  Settings,
  DollarSign,
  Key,
  Terminal,
  LayoutTemplate,
  FolderOpen,
  BarChart3,
  Bot,
  Trophy,
  UsersRound,
  Mic,
  Scale,
  Globe2
} from "lucide-react";
import { toast } from "sonner";

export default function Dashboard() {
  const { user, loading: authLoading, logout } = useAuth();
  const [, setLocation] = useLocation();
  
  const { data: stats, isLoading: statsLoading } = trpc.stats.overview.useQuery(undefined, {
    enabled: !!user
  });
  
  const { data: projects } = trpc.projects.list.useQuery(undefined, {
    enabled: !!user
  });

  const handleLogout = async () => {
    await logout();
    setLocation("/");
    toast.success("Logged out successfully");
  };

  if (authLoading) {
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
            <div className="nav-item active">
              <Zap className="w-5 h-5" />
              <span>Dashboard</span>
            </div>
          </Link>
          <Link href="/projects">
            <div className="nav-item">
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
          <Link href="/council">
            <div className="nav-item">
              <Users className="w-5 h-5" />
              <span>Council of Five</span>
            </div>
          </Link>
          <Link href="/app-dna">
            <div className="nav-item">
              <Dna className="w-5 h-5" />
              <span>App DNA</span>
            </div>
          </Link>
          <Link href="/dna-bank">
            <div className="nav-item">
              <Database className="w-5 h-5" />
              <span>DNA Bank</span>
            </div>
          </Link>
          <Link href="/media">
            <div className="nav-item">
              <Wand2 className="w-5 h-5" />
              <span>Media Generation</span>
            </div>
          </Link>
          <Link href="/pricing">
            <div className="nav-item">
              <DollarSign className="w-5 h-5" />
              <span>Pricing</span>
            </div>
          </Link>
          <Link href="/settings">
            <div className="nav-item">
              <Key className="w-5 h-5" />
              <span>API Keys</span>
            </div>
          </Link>
          <Link href="/sandbox">
            <div className="nav-item">
              <Terminal className="w-5 h-5" />
              <span>Sandbox</span>
            </div>
          </Link>
          <Link href="/templates">
            <div className="nav-item">
              <LayoutTemplate className="w-5 h-5" />
              <span>Templates</span>
            </div>
          </Link>
          <Link href="/my-projects">
            <div className="nav-item">
              <FolderOpen className="w-5 h-5" />
              <span>My Projects</span>
            </div>
          </Link>
          <Link href="/analytics">
            <div className="nav-item">
              <BarChart3 className="w-5 h-5" />
              <span>Analytics</span>
            </div>
          </Link>
          <Link href="/agent">
            <div className="nav-item">
              <Bot className="w-5 h-5" />
              <span>Zidni Agent</span>
            </div>
          </Link>
          <Link href="/multi-agent">
            <div className="nav-item">
              <UsersRound className="w-5 h-5" />
              <span>Multi-Agent</span>
            </div>
          </Link>
          <Link href="/leaderboard">
            <div className="nav-item">
              <Trophy className="w-5 h-5" />
              <span>Leaderboard</span>
            </div>
          </Link>
          <Link href="/voice-cloning">
            <div className="nav-item">
              <Mic className="w-5 h-5" />
              <span>Voice Cloning</span>
            </div>
          </Link>
          <Link href="/compare">
            <div className="nav-item">
              <Scale className="w-5 h-5" />
              <span>Compare Tools</span>
            </div>
          </Link>
          <Link href="/dialect-lab">
            <div className="nav-item">
              <Globe2 className="w-5 h-5" />
              <span>Dialect Lab</span>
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
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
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
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">
              Welcome back, <span className="gradient-text">{user.name?.split(" ")[0] || "Builder"}</span>
            </h1>
            <p className="text-muted-foreground">
              Your AI-powered app generation dashboard
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="stats-card">
              <div className="flex items-center justify-between mb-2">
                <FolderKanban className="w-5 h-5 text-primary" />
                <span className="badge-info">Active</span>
              </div>
              <div className="stats-value">{stats?.activeProjects || 0}</div>
              <div className="stats-label">Active Projects</div>
            </div>

            <div className="stats-card">
              <div className="flex items-center justify-between mb-2">
                <Boxes className="w-5 h-5 text-accent" />
                <span className="badge-success">{stats?.lockedBlocks || 0} locked</span>
              </div>
              <div className="stats-value">{stats?.totalBlocks || 0}</div>
              <div className="stats-label">Solution Blocks</div>
            </div>

            <div className="stats-card">
              <div className="flex items-center justify-between mb-2">
                <Sparkles className="w-5 h-5 text-chart-3" />
                <span className="badge-info">24h</span>
              </div>
              <div className="stats-value">{stats?.recentGenerations || 0}</div>
              <div className="stats-label">Recent Generations</div>
            </div>

            <div className="stats-card">
              <div className="flex items-center justify-between mb-2">
                <Shield className="w-5 h-5 text-chart-4" />
                <span className="badge-warning">Blocked</span>
              </div>
              <div className="stats-value">{stats?.totalMistakes || 0}</div>
              <div className="stats-label">Violations Prevented</div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                Quick Actions
              </h2>
              <div className="space-y-3">
                <Link href="/projects">
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Plus className="w-4 h-4" />
                    Create New Project
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </Button>
                </Link>
                <Link href="/blocks">
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Boxes className="w-4 h-4" />
                    Browse Solution Blocks
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </Button>
                </Link>
                <Link href="/generate">
                  <Button variant="default" className="w-full justify-start gap-2 glow-primary">
                    <Sparkles className="w-4 h-4" />
                    Start Generating
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-accent" />
                Recent Projects
              </h2>
              {projects && projects.length > 0 ? (
                <div className="space-y-3">
                  {projects.slice(0, 3).map((project) => (
                    <Link key={project.id} href={`/projects/${project.id}`}>
                      <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <FolderKanban className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{project.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {project.stack} • {project.status}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FolderKanban className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No projects yet</p>
                  <Link href="/projects">
                    <Button variant="link" className="mt-2">
                      Create your first project
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* System Status */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-chart-4" />
              System Status
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-medium">Constitutional Gatekeeper</p>
                  <p className="text-xs text-muted-foreground">Active & Enforcing</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-medium">Block Assembler</p>
                  <p className="text-xs text-muted-foreground">Ready</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-medium">Generation Pipeline</p>
                  <p className="text-xs text-muted-foreground">Operational</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
