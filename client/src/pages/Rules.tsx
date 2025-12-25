import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Link, useLocation, useParams } from "wouter";
import { useState } from "react";
import { 
  Sparkles, 
  FolderKanban, 
  Boxes, 
  Zap, 
  Plus,
  LogOut,
  ArrowLeft,
  Shield,
  Lock,
  Unlock,
  FileCheck,
  Ban,
  AlertTriangle,
  Trash2,
  Edit,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { toast } from "sonner";

const RULE_TYPES = [
  { value: "locklist", label: "Locked File", icon: Lock, color: "destructive", description: "Files that can NEVER be modified" },
  { value: "allowlist", label: "Allowed File", icon: FileCheck, color: "success", description: "Files that CAN be modified" },
  { value: "pollution_pattern", label: "Pollution Pattern", icon: Ban, color: "warning", description: "Generated files to never commit" },
  { value: "no_new_files", label: "No New Files", icon: AlertTriangle, color: "warning", description: "Directories where new files are forbidden" },
  { value: "naming_convention", label: "Naming Convention", icon: FileCheck, color: "info", description: "Required naming patterns" },
  { value: "import_restriction", label: "Import Restriction", icon: Ban, color: "warning", description: "Forbidden import patterns" }
];

export default function Rules() {
  const { user, loading: authLoading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const params = useParams<{ projectId: string }>();
  const projectId = parseInt(params.projectId || "0");
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newRule, setNewRule] = useState({
    ruleType: "locklist" as const,
    ruleValue: "",
    reason: ""
  });

  const utils = trpc.useUtils();

  const { data: project } = trpc.projects.get.useQuery(
    { id: projectId },
    { enabled: !!user && projectId > 0 }
  );

  const { data: rules, isLoading } = trpc.rules.list.useQuery(
    { projectId },
    { enabled: !!user && projectId > 0 }
  );

  const { data: violations } = trpc.rules.getViolations.useQuery(
    { projectId, limit: 10 },
    { enabled: !!user && projectId > 0 }
  );

  const createRule = trpc.rules.create.useMutation({
    onSuccess: () => {
      toast.success("Rule created successfully");
      setIsCreateOpen(false);
      setNewRule({ ruleType: "locklist", ruleValue: "", reason: "" });
      utils.rules.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const updateRule = trpc.rules.update.useMutation({
    onSuccess: () => {
      toast.success("Rule updated");
      utils.rules.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const deleteRule = trpc.rules.delete.useMutation({
    onSuccess: () => {
      toast.success("Rule deleted");
      utils.rules.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const handleLogout = async () => {
    await logout();
    setLocation("/");
  };

  const handleCreateRule = () => {
    if (!newRule.ruleValue.trim()) {
      toast.error("Rule value is required");
      return;
    }

    createRule.mutate({
      projectId,
      ruleType: newRule.ruleType,
      ruleValue: newRule.ruleValue,
      reason: newRule.reason || undefined
    });
  };

  const getRuleTypeInfo = (type: string) => {
    return RULE_TYPES.find(rt => rt.value === type) || RULE_TYPES[0];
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

  if (!project && !isLoading) {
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
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <Link href={`/projects/${projectId}`}>
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Project
            </Button>
          </Link>

          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
                <Shield className="w-8 h-8 text-primary" />
                Constitutional Rules
              </h1>
              <p className="text-muted-foreground">
                {project?.name} - Define unbreakable rules for your project
              </p>
            </div>
            
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="glow-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Rule
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-card">
                <DialogHeader>
                  <DialogTitle>Add Constitutional Rule</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Rule Type</Label>
                    <Select
                      value={newRule.ruleType}
                      onValueChange={(value: any) => setNewRule({ ...newRule, ruleType: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RULE_TYPES.map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            <div className="flex items-center gap-2">
                              <type.icon className="w-4 h-4" />
                              <span>{type.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {getRuleTypeInfo(newRule.ruleType).description}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Rule Value (file path or pattern)</Label>
                    <Input
                      placeholder={
                        newRule.ruleType === "locklist" ? "lib/core/gul_control.dart" :
                        newRule.ruleType === "allowlist" ? "lib/features/**/*.dart" :
                        newRule.ruleType === "pollution_pattern" ? "*.g.dart" :
                        "Enter pattern..."
                      }
                      value={newRule.ruleValue}
                      onChange={(e) => setNewRule({ ...newRule, ruleValue: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Reason (optional)</Label>
                    <Textarea
                      placeholder="Why is this rule important?"
                      value={newRule.reason}
                      onChange={(e) => setNewRule({ ...newRule, reason: e.target.value })}
                    />
                  </div>
                  <Button 
                    className="w-full glow-primary" 
                    onClick={handleCreateRule}
                    disabled={createRule.isPending}
                  >
                    {createRule.isPending ? "Creating..." : "Create Rule"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="stats-card">
              <Lock className="w-5 h-5 text-destructive mb-2" />
              <div className="stats-value text-destructive">{locklistRules.length}</div>
              <div className="stats-label">Locked Files</div>
            </div>
            <div className="stats-card">
              <FileCheck className="w-5 h-5 text-green-500 mb-2" />
              <div className="stats-value text-green-500">{allowlistRules.length}</div>
              <div className="stats-label">Allowed Patterns</div>
            </div>
            <div className="stats-card">
              <AlertTriangle className="w-5 h-5 text-chart-3 mb-2" />
              <div className="stats-value text-chart-3">{otherRules.length}</div>
              <div className="stats-label">Other Rules</div>
            </div>
            <div className="stats-card">
              <XCircle className="w-5 h-5 text-chart-4 mb-2" />
              <div className="stats-value text-chart-4">{violations?.length || 0}</div>
              <div className="stats-label">Recent Violations</div>
            </div>
          </div>

          {/* Rules List */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="glass-card p-4 animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-muted" />
                    <div className="flex-1">
                      <div className="h-5 bg-muted rounded w-1/4 mb-2" />
                      <div className="h-4 bg-muted rounded w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : rules && rules.length > 0 ? (
            <div className="space-y-4">
              {/* Locked Files Section */}
              {locklistRules.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-destructive">
                    <Lock className="w-5 h-5" />
                    Locked Files (Never Modify)
                  </h3>
                  <div className="space-y-2">
                    {locklistRules.map((rule) => (
                      <RuleCard 
                        key={rule.id} 
                        rule={rule} 
                        onToggle={(isActive) => updateRule.mutate({ id: rule.id, isActive })}
                        onDelete={() => {
                          if (confirm("Are you sure you want to delete this rule?")) {
                            deleteRule.mutate({ id: rule.id });
                          }
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Allowed Files Section */}
              {allowlistRules.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-green-500">
                    <FileCheck className="w-5 h-5" />
                    Allowed Patterns
                  </h3>
                  <div className="space-y-2">
                    {allowlistRules.map((rule) => (
                      <RuleCard 
                        key={rule.id} 
                        rule={rule}
                        onToggle={(isActive) => updateRule.mutate({ id: rule.id, isActive })}
                        onDelete={() => {
                          if (confirm("Are you sure you want to delete this rule?")) {
                            deleteRule.mutate({ id: rule.id });
                          }
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Other Rules Section */}
              {otherRules.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-chart-3">
                    <AlertTriangle className="w-5 h-5" />
                    Other Rules
                  </h3>
                  <div className="space-y-2">
                    {otherRules.map((rule) => (
                      <RuleCard 
                        key={rule.id} 
                        rule={rule}
                        onToggle={(isActive) => updateRule.mutate({ id: rule.id, isActive })}
                        onDelete={() => {
                          if (confirm("Are you sure you want to delete this rule?")) {
                            deleteRule.mutate({ id: rule.id });
                          }
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-card p-12 text-center">
              <Shield className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-xl font-semibold mb-2">No rules defined</h3>
              <p className="text-muted-foreground mb-6">
                Add constitutional rules to protect your project from unwanted changes.
              </p>
              <Button onClick={() => setIsCreateOpen(true)} className="glow-primary">
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Rule
              </Button>
            </div>
          )}

          {/* Recent Violations */}
          {violations && violations.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <XCircle className="w-5 h-5 text-destructive" />
                Recent Violations
              </h3>
              <div className="glass-card p-4">
                <div className="space-y-3">
                  {violations.map((v) => (
                    <div key={v.violation.id} className="flex items-start gap-3 p-3 rounded-lg bg-destructive/10">
                      <XCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium">{v.rule.ruleType}</p>
                        <p className="text-sm text-muted-foreground">{v.violation.attemptedAction}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(v.violation.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Rule Card Component
function RuleCard({ 
  rule, 
  onToggle, 
  onDelete 
}: { 
  rule: any; 
  onToggle: (isActive: boolean) => void;
  onDelete: () => void;
}) {
  const typeInfo = RULE_TYPES.find(rt => rt.value === rule.ruleType) || RULE_TYPES[0];
  const Icon = typeInfo.icon;

  return (
    <div className="rule-card group">
      <div className={`rule-icon ${rule.ruleType === 'locklist' ? 'locklist' : rule.ruleType === 'allowlist' ? 'allowlist' : 'warning'}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-mono text-sm truncate">{rule.ruleValue}</span>
          {!rule.isActive && (
            <span className="badge-warning">Disabled</span>
          )}
        </div>
        {rule.reason && (
          <p className="text-xs text-muted-foreground truncate">{rule.reason}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">{rule.violationsCount} violations</span>
        <Switch
          checked={rule.isActive}
          onCheckedChange={onToggle}
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={onDelete}
        >
          <Trash2 className="w-4 h-4 text-destructive" />
        </Button>
      </div>
    </div>
  );
}
