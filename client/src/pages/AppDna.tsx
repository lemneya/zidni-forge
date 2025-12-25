import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  ArrowLeft,
  Dna,
  Brain,
  Code,
  FileCode,
  GitBranch,
  Plus,
  Trash2,
  Download,
  Upload,
  Sparkles,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Settings,
  BookOpen,
  Layers,
  RefreshCw
} from "lucide-react";

export default function AppDna() {
  const [activeTab, setActiveTab] = useState("overview");
  const [showAddPattern, setShowAddPattern] = useState(false);
  const [showAddConvention, setShowAddConvention] = useState(false);
  const [showAddPreference, setShowAddPreference] = useState(false);
  const [showImportGithub, setShowImportGithub] = useState(false);

  // Form states
  const [newPattern, setNewPattern] = useState({
    name: "",
    description: "",
    category: "other" as const,
    framework: "",
    codeTemplate: "",
    variables: [] as string[]
  });

  const [newConvention, setNewConvention] = useState({
    type: "naming" as const,
    key: "",
    value: "",
    examples: [] as string[]
  });

  const [newPreference, setNewPreference] = useState({
    category: "stack_preference" as const,
    key: "",
    value: ""
  });

  const [githubUrl, setGithubUrl] = useState("");

  // Queries
  const { data: profile, isLoading: profileLoading, refetch: refetchProfile } = trpc.appDna.getProfile.useQuery();
  const { data: learningHistory } = trpc.appDna.getLearningHistory.useQuery({ limit: 20 });
  const { data: githubImports } = trpc.github.getImports.useQuery();
  const { data: importedTemplates } = trpc.github.getTemplates.useQuery();

  // Mutations
  const addPatternMutation = trpc.appDna.addPattern.useMutation({
    onSuccess: () => {
      toast.success("Pattern added successfully!");
      setShowAddPattern(false);
      setNewPattern({ name: "", description: "", category: "other", framework: "", codeTemplate: "", variables: [] });
      refetchProfile();
    },
    onError: (error) => toast.error(error.message)
  });

  const deletePatternMutation = trpc.appDna.deletePattern.useMutation({
    onSuccess: () => {
      toast.success("Pattern deleted");
      refetchProfile();
    },
    onError: (error) => toast.error(error.message)
  });

  const addConventionMutation = trpc.appDna.addConvention.useMutation({
    onSuccess: () => {
      toast.success("Convention added successfully!");
      setShowAddConvention(false);
      setNewConvention({ type: "naming", key: "", value: "", examples: [] });
      refetchProfile();
    },
    onError: (error) => toast.error(error.message)
  });

  const deleteConventionMutation = trpc.appDna.deleteConvention.useMutation({
    onSuccess: () => {
      toast.success("Convention deleted");
      refetchProfile();
    },
    onError: (error) => toast.error(error.message)
  });

  const setPreferenceMutation = trpc.appDna.setPreference.useMutation({
    onSuccess: () => {
      toast.success("Preference saved!");
      setShowAddPreference(false);
      setNewPreference({ category: "stack_preference", key: "", value: "" });
      refetchProfile();
    },
    onError: (error) => toast.error(error.message)
  });

  const importGithubMutation = trpc.github.importFromGitHub.useMutation({
    onSuccess: (result) => {
      toast.success(`Imported ${result.templates.length} templates!`);
      setShowImportGithub(false);
      setGithubUrl("");
      refetchProfile();
    },
    onError: (error) => toast.error(error.message)
  });

  const exportProfileMutation = trpc.appDna.exportProfile.useQuery(undefined, { enabled: false });

  const handleExport = async () => {
    const { data } = await exportProfileMutation.refetch();
    if (data) {
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "app-dna-profile.json";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Profile exported!");
    }
  };

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-primary" />
          <span className="text-lg">Loading App DNA...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <Dna className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">App DNA</h1>
                  <p className="text-sm text-muted-foreground">Your coding patterns & preferences</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <Dialog open={showImportGithub} onOpenChange={setShowImportGithub}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <GitBranch className="w-4 h-4 mr-2" />
                    Import from GitHub
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Import from GitHub</DialogTitle>
                    <DialogDescription>
                      Import code templates from a GitHub repository to add to your App DNA.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>GitHub Repository URL</Label>
                      <Input
                        placeholder="https://github.com/owner/repo"
                        value={githubUrl}
                        onChange={(e) => setGithubUrl(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Supports public repositories. You can specify a subdirectory by adding /tree/main/path
                      </p>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowImportGithub(false)}>Cancel</Button>
                    <Button 
                      onClick={() => importGithubMutation.mutate({ repoUrl: githubUrl })}
                      disabled={!githubUrl || importGithubMutation.isPending}
                    >
                      {importGithubMutation.isPending ? "Importing..." : "Import"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="glass-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <Code className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{profile?.stats.patternsLearned || 0}</p>
                  <p className="text-sm text-muted-foreground">Patterns</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{profile?.stats.conventionsLearned || 0}</p>
                  <p className="text-sm text-muted-foreground">Conventions</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{profile?.stats.successfulGenerations || 0}</p>
                  <p className="text-sm text-muted-foreground">Successful Gens</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                  <Layers className="w-5 h-5 text-orange-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{importedTemplates?.length || 0}</p>
                  <p className="text-sm text-muted-foreground">Imported Templates</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="patterns">Patterns</TabsTrigger>
            <TabsTrigger value="conventions">Conventions</TabsTrigger>
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
            <TabsTrigger value="imports">GitHub Imports</TabsTrigger>
            <TabsTrigger value="history">Learning History</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-purple-400" />
                    How App DNA Works
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-muted-foreground">
                    App DNA learns from your coding patterns and preferences to make future code generation faster and more consistent.
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-blue-400">1</span>
                      </div>
                      <div>
                        <p className="font-medium">Patterns</p>
                        <p className="text-sm text-muted-foreground">Reusable code templates for common tasks (auth, API calls, etc.)</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-purple-400">2</span>
                      </div>
                      <div>
                        <p className="font-medium">Conventions</p>
                        <p className="text-sm text-muted-foreground">Your coding style rules (naming, file structure, imports)</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-green-400">3</span>
                      </div>
                      <div>
                        <p className="font-medium">Preferences</p>
                        <p className="text-sm text-muted-foreground">Your technology choices (Firebase vs Supabase, Provider vs Bloc)</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-yellow-400" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => { setActiveTab("patterns"); setShowAddPattern(true); }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add a Code Pattern
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => { setActiveTab("conventions"); setShowAddConvention(true); }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add a Convention
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => { setActiveTab("preferences"); setShowAddPreference(true); }}
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Set a Preference
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => setShowImportGithub(true)}
                  >
                    <GitBranch className="w-4 h-4 mr-2" />
                    Import from GitHub
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Patterns Tab */}
          <TabsContent value="patterns">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-semibold">Code Patterns</h2>
                <p className="text-muted-foreground">Reusable code templates for common tasks</p>
              </div>
              <Dialog open={showAddPattern} onOpenChange={setShowAddPattern}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Pattern
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Add Code Pattern</DialogTitle>
                    <DialogDescription>
                      Create a reusable code template that will be used in future generations.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Name</Label>
                        <Input
                          placeholder="e.g., Firebase Auth"
                          value={newPattern.name}
                          onChange={(e) => setNewPattern({ ...newPattern, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select
                          value={newPattern.category}
                          onValueChange={(v: any) => setNewPattern({ ...newPattern, category: v })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="authentication">Authentication</SelectItem>
                            <SelectItem value="state_management">State Management</SelectItem>
                            <SelectItem value="api_calls">API Calls</SelectItem>
                            <SelectItem value="ui_components">UI Components</SelectItem>
                            <SelectItem value="navigation">Navigation</SelectItem>
                            <SelectItem value="data_models">Data Models</SelectItem>
                            <SelectItem value="error_handling">Error Handling</SelectItem>
                            <SelectItem value="testing">Testing</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Framework (optional)</Label>
                      <Input
                        placeholder="e.g., flutter, react"
                        value={newPattern.framework}
                        onChange={(e) => setNewPattern({ ...newPattern, framework: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea
                        placeholder="Describe what this pattern does..."
                        value={newPattern.description}
                        onChange={(e) => setNewPattern({ ...newPattern, description: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Code Template</Label>
                      <Textarea
                        className="font-mono text-sm min-h-[200px]"
                        placeholder="Paste your code template here..."
                        value={newPattern.codeTemplate}
                        onChange={(e) => setNewPattern({ ...newPattern, codeTemplate: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground">
                        Use {"{{variableName}}"} for template variables
                      </p>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowAddPattern(false)}>Cancel</Button>
                    <Button 
                      onClick={() => addPatternMutation.mutate(newPattern)}
                      disabled={!newPattern.name || !newPattern.codeTemplate || addPatternMutation.isPending}
                    >
                      {addPatternMutation.isPending ? "Adding..." : "Add Pattern"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {profile?.patterns.length === 0 ? (
              <Card className="glass-card">
                <CardContent className="py-12 text-center">
                  <Code className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No patterns yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Add your first code pattern to start building your App DNA.
                  </p>
                  <Button onClick={() => setShowAddPattern(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Pattern
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile?.patterns.map((pattern) => (
                  <Card key={pattern.id} className="glass-card">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">{pattern.name}</CardTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary">{pattern.category}</Badge>
                            {pattern.framework && (
                              <Badge variant="outline">{pattern.framework}</Badge>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => deletePatternMutation.mutate({ patternId: pattern.id })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {pattern.description && (
                        <p className="text-sm text-muted-foreground mb-3">{pattern.description}</p>
                      )}
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-4 h-4 text-green-400" />
                          <span>{pattern.usageCount} uses</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <CheckCircle className="w-4 h-4 text-blue-400" />
                          <span>{pattern.successRate}% success</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Conventions Tab */}
          <TabsContent value="conventions">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-semibold">Coding Conventions</h2>
                <p className="text-muted-foreground">Your coding style rules and preferences</p>
              </div>
              <Dialog open={showAddConvention} onOpenChange={setShowAddConvention}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Convention
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Convention</DialogTitle>
                    <DialogDescription>
                      Define a coding convention that will be applied to all generations.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <Select
                        value={newConvention.type}
                        onValueChange={(v: any) => setNewConvention({ ...newConvention, type: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="naming">Naming Convention</SelectItem>
                          <SelectItem value="file_structure">File Structure</SelectItem>
                          <SelectItem value="imports">Import Style</SelectItem>
                          <SelectItem value="comments">Comment Style</SelectItem>
                          <SelectItem value="formatting">Formatting</SelectItem>
                          <SelectItem value="architecture">Architecture</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Key</Label>
                      <Input
                        placeholder="e.g., variable_naming, class_naming"
                        value={newConvention.key}
                        onChange={(e) => setNewConvention({ ...newConvention, key: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Value</Label>
                      <Textarea
                        placeholder="e.g., Use camelCase for variables, PascalCase for classes"
                        value={newConvention.value}
                        onChange={(e) => setNewConvention({ ...newConvention, value: e.target.value })}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowAddConvention(false)}>Cancel</Button>
                    <Button 
                      onClick={() => addConventionMutation.mutate(newConvention)}
                      disabled={!newConvention.key || !newConvention.value || addConventionMutation.isPending}
                    >
                      {addConventionMutation.isPending ? "Adding..." : "Add Convention"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {profile?.conventions.length === 0 ? (
              <Card className="glass-card">
                <CardContent className="py-12 text-center">
                  <BookOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No conventions yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Add your first coding convention to ensure consistent code style.
                  </p>
                  <Button onClick={() => setShowAddConvention(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Convention
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {profile?.conventions.map((conv) => (
                  <Card key={conv.id} className="glass-card">
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary">{conv.type}</Badge>
                            <span className="font-medium">{conv.key}</span>
                          </div>
                          <p className="text-muted-foreground">{conv.value}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Progress value={conv.confidence} className="w-24 h-2" />
                            <span className="text-xs text-muted-foreground">{conv.confidence}% confidence</span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => deleteConventionMutation.mutate({ conventionId: conv.id })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Preferences Tab */}
          <TabsContent value="preferences">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-semibold">Preferences</h2>
                <p className="text-muted-foreground">Your technology and architecture choices</p>
              </div>
              <Dialog open={showAddPreference} onOpenChange={setShowAddPreference}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Preference
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Preference</DialogTitle>
                    <DialogDescription>
                      Set a preference that will influence code generation decisions.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={newPreference.category}
                        onValueChange={(v: any) => setNewPreference({ ...newPreference, category: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stack_preference">Stack Preference</SelectItem>
                          <SelectItem value="pattern_preference">Pattern Preference</SelectItem>
                          <SelectItem value="decision_preference">Decision Preference</SelectItem>
                          <SelectItem value="naming_preference">Naming Preference</SelectItem>
                          <SelectItem value="structure_preference">Structure Preference</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Key</Label>
                      <Input
                        placeholder="e.g., auth_provider, state_management"
                        value={newPreference.key}
                        onChange={(e) => setNewPreference({ ...newPreference, key: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Value</Label>
                      <Input
                        placeholder="e.g., firebase, provider"
                        value={newPreference.value}
                        onChange={(e) => setNewPreference({ ...newPreference, value: e.target.value })}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowAddPreference(false)}>Cancel</Button>
                    <Button 
                      onClick={() => setPreferenceMutation.mutate(newPreference)}
                      disabled={!newPreference.key || !newPreference.value || setPreferenceMutation.isPending}
                    >
                      {setPreferenceMutation.isPending ? "Saving..." : "Save Preference"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {Object.keys(profile?.preferences || {}).length === 0 ? (
              <Card className="glass-card">
                <CardContent className="py-12 text-center">
                  <Settings className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No preferences yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Set your first preference to customize code generation.
                  </p>
                  <Button onClick={() => setShowAddPreference(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Preference
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(profile?.preferences || {}).map(([key, pref]) => (
                  <Card key={key} className="glass-card">
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge variant="outline" className="mb-2">{pref.category}</Badge>
                          <p className="font-medium">{key}</p>
                          <p className="text-lg text-primary">{pref.value}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Progress value={pref.confidence} className="w-24 h-2" />
                            <span className="text-xs text-muted-foreground">{pref.confidence}% confidence</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* GitHub Imports Tab */}
          <TabsContent value="imports">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-semibold">GitHub Imports</h2>
                <p className="text-muted-foreground">Templates imported from GitHub repositories</p>
              </div>
              <Button onClick={() => setShowImportGithub(true)}>
                <GitBranch className="w-4 h-4 mr-2" />
                Import from GitHub
              </Button>
            </div>

            {githubImports?.length === 0 ? (
              <Card className="glass-card">
                <CardContent className="py-12 text-center">
                  <GitBranch className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No imports yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Import code templates from GitHub to add to your App DNA.
                  </p>
                  <Button onClick={() => setShowImportGithub(true)}>
                    <GitBranch className="w-4 h-4 mr-2" />
                    Import from GitHub
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {githubImports?.map((imp) => (
                  <Card key={imp.id} className="glass-card">
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <GitBranch className="w-4 h-4" />
                            <span className="font-medium">{imp.repoOwner}/{imp.repoName}</span>
                            <Badge variant={imp.status === "completed" ? "default" : imp.status === "failed" ? "destructive" : "secondary"}>
                              {imp.status}
                            </Badge>
                          </div>
                          {imp.subPath && (
                            <p className="text-sm text-muted-foreground">Path: {imp.subPath}</p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                            <span>{imp.filesImported} files</span>
                            <span>{imp.variablesDetected} variables</span>
                            {imp.framework && <Badge variant="outline">{imp.framework}</Badge>}
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(imp.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Learning History Tab */}
          <TabsContent value="history">
            <div className="mb-6">
              <h2 className="text-xl font-semibold">Learning History</h2>
              <p className="text-muted-foreground">What App DNA has learned from your activity</p>
            </div>

            {learningHistory?.length === 0 ? (
              <Card className="glass-card">
                <CardContent className="py-12 text-center">
                  <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No learning history yet</h3>
                  <p className="text-muted-foreground">
                    App DNA will learn from your generations and modifications.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {learningHistory?.map((item) => (
                  <Card key={item.id} className="glass-card">
                    <CardContent className="py-4">
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          item.wasSuccessful === true ? "bg-green-500/20" : 
                          item.wasSuccessful === false ? "bg-red-500/20" : "bg-blue-500/20"
                        }`}>
                          {item.wasSuccessful === true ? (
                            <CheckCircle className="w-4 h-4 text-green-400" />
                          ) : item.wasSuccessful === false ? (
                            <AlertCircle className="w-4 h-4 text-red-400" />
                          ) : (
                            <Brain className="w-4 h-4 text-blue-400" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary">{item.sourceType}</Badge>
                            <Badge variant="outline">{item.category}</Badge>
                          </div>
                          <p className="text-sm">{item.learnedItem}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Progress value={item.confidence} className="w-24 h-2" />
                            <span className="text-xs text-muted-foreground">{item.confidence}% confidence</span>
                            <span className="text-xs text-muted-foreground ml-auto">
                              {new Date(item.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
