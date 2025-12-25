import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Link } from "wouter";
import { 
  Dna, 
  Download, 
  Check, 
  ChevronRight, 
  Github, 
  Package,
  Sparkles,
  Shield,
  Zap,
  Code2,
  ArrowLeft,
  ExternalLink,
  Loader2
} from "lucide-react";
import { getLoginUrl } from "@/const";

// Category icons and colors
const CATEGORY_CONFIG: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  identity: { icon: <Shield className="h-4 w-4" />, color: "bg-orange-500/20 text-orange-400", label: "Identity" },
  foundation: { icon: <Package className="h-4 w-4" />, color: "bg-green-500/20 text-green-400", label: "Foundation" },
  data: { icon: <Code2 className="h-4 w-4" />, color: "bg-red-500/20 text-red-400", label: "Data" },
  ai: { icon: <Sparkles className="h-4 w-4" />, color: "bg-purple-500/20 text-purple-400", label: "AI" },
  architecture: { icon: <Zap className="h-4 w-4" />, color: "bg-gray-500/20 text-gray-400", label: "Architecture" },
  tooling: { icon: <Package className="h-4 w-4" />, color: "bg-blue-500/20 text-blue-400", label: "Tooling" },
};

export default function DnaBank() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedDna, setSelectedDna] = useState<any>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [installDialogOpen, setInstallDialogOpen] = useState(false);

  // Queries
  const { data: staticPerfect10, isLoading: staticLoading } = trpc.dnaBank.getStaticPerfect10.useQuery();
  const { data: dbPerfect10, isLoading: dbLoading, refetch: refetchPerfect10 } = trpc.dnaBank.getPerfect10.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );
  const { data: projects } = trpc.projects.list.useQuery(undefined, { enabled: isAuthenticated });

  // Mutations
  const initializeMutation = trpc.dnaBank.initialize.useMutation({
    onSuccess: () => {
      toast.success("DNA Bank initialized!");
      refetchPerfect10();
    },
    onError: (error) => {
      toast.error(`Failed to initialize: ${error.message}`);
    }
  });

  const installMutation = trpc.dnaBank.install.useMutation({
    onSuccess: () => {
      toast.success("DNA installed successfully!");
      setInstallDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Failed to install: ${error.message}`);
    }
  });

  // Use DB data if available, otherwise use static data
  const dnaTemplates = dbPerfect10 && dbPerfect10.length > 0 ? dbPerfect10 : staticPerfect10;
  const isLoading = staticLoading || (isAuthenticated && dbLoading);

  // Filter templates by category
  const filteredTemplates = selectedCategory === "all" 
    ? dnaTemplates 
    : dnaTemplates?.filter(dna => dna.category === selectedCategory);

  // Initialize DNA Bank if not yet done
  useEffect(() => {
    if (isAuthenticated && dbPerfect10 && dbPerfect10.length === 0 && !initializeMutation.isPending) {
      initializeMutation.mutate();
    }
  }, [isAuthenticated, dbPerfect10]);

  const handleInstall = () => {
    if (!selectedDna || !selectedProjectId) return;
    
    installMutation.mutate({
      projectId: selectedProjectId,
      dnaTemplateId: selectedDna.id
    });
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                <Dna className="h-6 w-6 text-purple-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold">DNA Bank</h1>
                <p className="text-xs text-muted-foreground">Perfect 10 Templates</p>
              </div>
            </div>
          </div>
          
          {!isAuthenticated && (
            <Button asChild>
              <a href={getLoginUrl()}>Sign In to Install</a>
            </Button>
          )}
        </div>
      </header>

      <main className="container py-8">
        {/* Hero Section */}
        <div className="mb-8 p-6 rounded-2xl bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-orange-500/10 border border-purple-500/20">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">The Perfect 10</h2>
              <p className="text-muted-foreground max-w-2xl">
                Battle-tested DNA templates that form the foundation of any app. 
                Install these once and every new module inherits them automatically.
                Stop rebuilding the same patterns - start with production-ready foundations.
              </p>
            </div>
            <Badge variant="outline" className="text-lg px-4 py-2">
              <Sparkles className="h-4 w-4 mr-2" />
              {dnaTemplates?.length || 0} Templates
            </Badge>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          <Button
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory("all")}
          >
            All
          </Button>
          {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
            <Button
              key={key}
              variant={selectedCategory === key ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(key)}
              className="gap-1"
            >
              {config.icon}
              {config.label}
            </Button>
          ))}
        </div>

        {/* DNA Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTemplates?.map((dna, index) => (
            <Card 
              key={dna.slug} 
              className="group hover:border-primary/50 transition-all cursor-pointer"
              onClick={() => setSelectedDna(dna)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="text-3xl p-2 rounded-lg"
                      style={{ backgroundColor: `${dna.color}20` }}
                    >
                      {dna.icon}
                    </div>
                    <div>
                      <Badge variant="outline" className="mb-1 text-xs">
                        #{dna.rank}
                      </Badge>
                      <CardTitle className="text-base">{dna.name}</CardTitle>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                  {dna.description}
                </p>
                <div className="flex items-center justify-between">
                  <Badge className={CATEGORY_CONFIG[dna.category]?.color || "bg-gray-500/20"}>
                    {CATEGORY_CONFIG[dna.category]?.label || dna.category}
                  </Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* DNA Detail Dialog */}
        <Dialog open={!!selectedDna} onOpenChange={(open) => !open && setSelectedDna(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            {selectedDna && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-4">
                    <div 
                      className="text-4xl p-3 rounded-xl"
                      style={{ backgroundColor: `${selectedDna.color}20` }}
                    >
                      {selectedDna.icon}
                    </div>
                    <div>
                      <Badge variant="outline" className="mb-1">
                        Perfect 10 #{selectedDna.rank}
                      </Badge>
                      <DialogTitle className="text-xl">{selectedDna.name}</DialogTitle>
                      <DialogDescription>{selectedDna.description}</DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <ScrollArea className="flex-1 pr-4">
                  <div className="space-y-6 py-4">
                    {/* Long Description */}
                    <div>
                      <h4 className="font-semibold mb-2">What's Included</h4>
                      <p className="text-sm text-muted-foreground whitespace-pre-line">
                        {selectedDna.longDescription}
                      </p>
                    </div>

                    <Separator />

                    {/* Dependencies */}
                    {selectedDna.dependencies && (
                      <div>
                        <h4 className="font-semibold mb-2">Dependencies</h4>
                        <div className="flex flex-wrap gap-2">
                          {JSON.parse(selectedDna.dependencies).map((dep: string) => (
                            <Badge key={dep} variant="secondary">
                              <Package className="h-3 w-3 mr-1" />
                              {dep}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Variables */}
                    {selectedDna.variables && (
                      <div>
                        <h4 className="font-semibold mb-2">Customizable Variables</h4>
                        <div className="space-y-2">
                          {JSON.parse(selectedDna.variables).map((v: any) => (
                            <div key={v.name} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                              <div>
                                <code className="text-sm font-mono text-primary">{v.name}</code>
                                <p className="text-xs text-muted-foreground">{v.description}</p>
                              </div>
                              <Badge variant="outline">{String(v.default)}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Source */}
                    {selectedDna.sourceRepo && (
                      <div>
                        <h4 className="font-semibold mb-2">Source</h4>
                        <a 
                          href={`https://github.com/${selectedDna.sourceRepo}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                        >
                          <Github className="h-4 w-4" />
                          {selectedDna.sourceRepo}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}

                    {/* Compatibility */}
                    {selectedDna.compatibleWith && (
                      <div>
                        <h4 className="font-semibold mb-2">Compatible With</h4>
                        <p className="text-sm text-muted-foreground">
                          Works with DNA templates: {JSON.parse(selectedDna.compatibleWith).join(", ")}
                        </p>
                      </div>
                    )}
                  </div>
                </ScrollArea>

                {/* Install Section */}
                {isAuthenticated && selectedDna.id && (
                  <div className="pt-4 border-t">
                    <div className="flex items-center gap-4">
                      <Select
                        value={selectedProjectId?.toString() || ""}
                        onValueChange={(v) => setSelectedProjectId(parseInt(v))}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Select a project to install" />
                        </SelectTrigger>
                        <SelectContent>
                          {projects?.map((project) => (
                            <SelectItem key={project.id} value={project.id.toString()}>
                              {project.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button 
                        onClick={handleInstall}
                        disabled={!selectedProjectId || installMutation.isPending}
                      >
                        {installMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Download className="h-4 w-4 mr-2" />
                        )}
                        Install DNA
                      </Button>
                    </div>
                  </div>
                )}

                {!isAuthenticated && (
                  <div className="pt-4 border-t">
                    <Button asChild className="w-full">
                      <a href={getLoginUrl()}>Sign In to Install DNA</a>
                    </Button>
                  </div>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Info Cards */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Check className="h-5 w-5 text-green-400" />
                Already Built
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                <strong>#9 Code Generation</strong> and <strong>#10 Guardrails</strong> are already 
                built into Zidni Forge. The Constitutional Gatekeeper and Block Assembler provide 
                these capabilities.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Zap className="h-5 w-5 text-blue-400" />
                Stack Once
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Install DNA templates once per project. They become the foundation that all 
                generated code inherits from. No more rebuilding auth, RTL, or navigation.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/20">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-400" />
                Your DNA
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                These templates are customizable. Modify variables, add your patterns, and 
                the system learns your preferences over time through App DNA.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
