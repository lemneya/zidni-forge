import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Link, useLocation, useParams } from "wouter";
import { useState, useEffect } from "react";
import { 
  Sparkles, 
  FolderKanban, 
  Boxes, 
  Zap, 
  LogOut,
  Play,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileCode,
  Copy,
  Download,
  Loader2,
  Shield,
  Lightbulb,
  ArrowRight,
  Wand2,
  DollarSign,
  Calculator,
  TrendingDown
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";

export default function Generate() {
  const { user, loading: authLoading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const params = useParams<{ projectId?: string }>();
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(
    params.projectId ? parseInt(params.projectId) : null
  );
  const [prompt, setPrompt] = useState("");
  const [useBlocks, setUseBlocks] = useState(true);
  const [strictMode, setStrictMode] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [options, setOptions] = useState<any[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);

  const { data: projects } = trpc.projects.list.useQuery(undefined, {
    enabled: !!user
  });

  const getOptions = trpc.generation.getOptions.useMutation();
  const generate = trpc.generation.generate.useMutation();
  const analyzePrompt = trpc.rules.analyzePrompt.useMutation();

  const [analysis, setAnalysis] = useState<any>(null);
  const [selectedLLM, setSelectedLLM] = useState<string>("manus");
  
  // Cost estimation
  const { data: llmProviders } = trpc.council.getAllLLMProviders.useQuery();
  const { data: pricingData } = trpc.council.getPricingComparison.useQuery();
  
  // Estimate tokens based on prompt length (rough approximation: 1 token ≈ 4 chars)
  const estimatedInputTokens = Math.ceil(prompt.length / 4) + 500; // Add base context
  const estimatedOutputTokens = Math.ceil(estimatedInputTokens * 2); // Assume 2x output
  
  const selectedProviderPricing = pricingData?.find(p => p.providerId === selectedLLM);
  const estimatedCost = selectedProviderPricing ? {
    inputCost: (estimatedInputTokens / 1_000_000) * selectedProviderPricing.inputPer1M,
    outputCost: (estimatedOutputTokens / 1_000_000) * selectedProviderPricing.outputPer1M,
    get total() { return this.inputCost + this.outputCost; },
    get formatted() {
      if (this.total === 0) return "FREE";
      if (this.total < 0.001) return "<$0.001";
      return `$${this.total.toFixed(4)}`;
    }
  } : null;

  useEffect(() => {
    if (params.projectId) {
      setSelectedProjectId(parseInt(params.projectId));
    }
  }, [params.projectId]);

  const handleLogout = async () => {
    await logout();
    setLocation("/");
  };

  const handleAnalyze = async () => {
    if (!selectedProjectId || !prompt.trim()) {
      toast.error("Please select a project and enter a prompt");
      return;
    }

    try {
      const result = await analyzePrompt.mutateAsync({
        projectId: selectedProjectId,
        prompt: prompt.trim()
      });
      setAnalysis(result);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleGetOptions = async () => {
    if (!selectedProjectId || !prompt.trim()) {
      toast.error("Please select a project and enter a prompt");
      return;
    }

    setIsGenerating(true);
    try {
      const result = await getOptions.mutateAsync({
        projectId: selectedProjectId,
        prompt: prompt.trim()
      });
      setOptions(result);
      setShowOptions(true);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedProjectId || !prompt.trim()) {
      toast.error("Please select a project and enter a prompt");
      return;
    }

    setIsGenerating(true);
    setResult(null);
    try {
      const result = await generate.mutateAsync({
        projectId: selectedProjectId,
        prompt: prompt.trim(),
        options: {
          useBlocks,
          strictMode
        }
      });
      setResult(result);
      
      if (result.status === "completed") {
        toast.success("Code generated successfully!");
      } else if (result.status === "blocked") {
        toast.error("Generation blocked by constitutional rules");
      } else {
        toast.error("Generation failed");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (content: string) => {
    navigator.clipboard.writeText(content);
    toast.success("Copied to clipboard");
  };

  const downloadFiles = () => {
    if (!result?.files) return;
    
    const content = result.files.map((f: any) => 
      `// File: ${f.path}\n${f.content}`
    ).join("\n\n// ==================\n\n");
    
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "generated-code.txt";
    a.click();
    URL.revokeObjectURL(url);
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
            <div className="nav-item active">
              <Sparkles className="w-5 h-5" />
              <span>Generate</span>
            </div>
          </Link>
          <Link href="/media">
            <div className="nav-item">
              <Wand2 className="w-5 h-5" />
              <span>Media Generation</span>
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
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">
              <span className="gradient-text">Generate Code</span>
            </h1>
            <p className="text-muted-foreground">
              Describe what you want to build. Zidni Forge will generate code with discipline.
            </p>
          </div>

          {/* Generation Form */}
          <div className="glass-card p-6 mb-6">
            {/* Project Selection */}
            <div className="mb-6">
              <Label className="mb-2 block">Select Project</Label>
              <Select
                value={selectedProjectId?.toString() || ""}
                onValueChange={(value) => setSelectedProjectId(parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a project..." />
                </SelectTrigger>
                <SelectContent>
                  {projects?.map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      {project.name} ({project.stack})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!projects?.length && (
                <p className="text-sm text-muted-foreground mt-2">
                  No projects yet.{" "}
                  <Link href="/projects" className="text-primary hover:underline">
                    Create one first
                  </Link>
                </p>
              )}
            </div>

            {/* Prompt Input */}
            <div className="mb-6">
              <Label className="mb-2 block">What do you want to build?</Label>
              <Textarea
                placeholder="Describe your feature in detail. For example: 'Create a login screen with email and password fields, Firebase authentication, and error handling. Include a forgot password link.'"
                className="min-h-[150px] text-base"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>

            {/* Cost Estimator */}
            <div className="mb-6 p-4 rounded-lg bg-gradient-to-r from-primary/5 to-purple-500/5 border border-primary/20">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">Cost Estimator</span>
                </div>
                <Link href="/pricing">
                  <Button variant="ghost" size="sm" className="text-xs">
                    <TrendingDown className="w-3 h-3 mr-1" />
                    Compare Pricing
                  </Button>
                </Link>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* LLM Selection */}
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">LLM Provider</Label>
                  <Select value={selectedLLM} onValueChange={setSelectedLLM}>
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {llmProviders?.filter(p => p.available).map(provider => (
                        <SelectItem key={provider.id} value={provider.id}>
                          <span className="flex items-center gap-2">
                            <span>{provider.icon}</span>
                            <span>{provider.name}</span>
                            {provider.isBuiltIn && (
                              <Badge variant="outline" className="text-[10px] py-0 text-green-400 border-green-500/30">
                                Free
                              </Badge>
                            )}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Token Estimates */}
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Est. Input</Label>
                  <div className="h-9 flex items-center px-3 rounded-md bg-muted/30 text-sm font-mono">
                    {estimatedInputTokens.toLocaleString()} tokens
                  </div>
                </div>
                
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Est. Output</Label>
                  <div className="h-9 flex items-center px-3 rounded-md bg-muted/30 text-sm font-mono">
                    {estimatedOutputTokens.toLocaleString()} tokens
                  </div>
                </div>
                
                {/* Cost */}
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Est. Cost</Label>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className={`h-9 flex items-center justify-center px-3 rounded-md text-sm font-bold ${
                        estimatedCost?.total === 0 
                          ? "bg-green-500/20 text-green-400" 
                          : "bg-amber-500/20 text-amber-400"
                      }`}>
                        <DollarSign className="w-3 h-3 mr-1" />
                        {estimatedCost?.formatted || "--"}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <div className="text-xs space-y-1">
                        <div>Input: ${estimatedCost?.inputCost.toFixed(6) || "0"}</div>
                        <div>Output: ${estimatedCost?.outputCost.toFixed(6) || "0"}</div>
                        <div className="pt-1 border-t border-border">Based on {selectedProviderPricing?.name || "--"} pricing</div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
              
              {prompt.length > 0 && (
                <div className="mt-3 text-xs text-muted-foreground">
                  ℹ️ Estimates based on ~{Math.ceil(prompt.length / 4)} prompt tokens + 500 context tokens. Actual usage may vary.
                </div>
              )}
            </div>

            {/* Options */}
            <div className="flex items-center gap-6 mb-6 p-4 rounded-lg bg-muted/30">
              <div className="flex items-center gap-2">
                <Switch
                  id="useBlocks"
                  checked={useBlocks}
                  onCheckedChange={setUseBlocks}
                />
                <Label htmlFor="useBlocks" className="cursor-pointer">
                  Use Solution Blocks
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="strictMode"
                  checked={strictMode}
                  onCheckedChange={setStrictMode}
                />
                <Label htmlFor="strictMode" className="cursor-pointer">
                  Strict Mode
                </Label>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={handleAnalyze}
                disabled={!selectedProjectId || !prompt.trim() || analyzePrompt.isPending}
              >
                {analyzePrompt.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Shield className="w-4 h-4 mr-2" />
                )}
                Analyze Risks
              </Button>
              <Button
                variant="outline"
                onClick={handleGetOptions}
                disabled={!selectedProjectId || !prompt.trim() || isGenerating}
              >
                {getOptions.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Lightbulb className="w-4 h-4 mr-2" />
                )}
                Get Options
              </Button>
              <Button
                className="glow-primary flex-1"
                onClick={handleGenerate}
                disabled={!selectedProjectId || !prompt.trim() || isGenerating}
              >
                {isGenerating ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 mr-2" />
                )}
                {isGenerating ? "Generating..." : "Generate Code"}
              </Button>
            </div>
          </div>

          {/* Pre-emptive Analysis */}
          {analysis && (
            <div className="glass-card p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Pre-emptive Analysis
              </h3>
              
              {analysis.risks && analysis.risks.length > 0 ? (
                <div className="space-y-3 mb-4">
                  {analysis.risks.map((risk: any, i: number) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-destructive/10">
                      <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-destructive">{risk.type}</p>
                        <p className="text-sm text-muted-foreground">{risk.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/10 mb-4">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <p className="text-green-500">No risks detected. Safe to proceed.</p>
                </div>
              )}

              {analysis.guidance && analysis.guidance.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Guidance:</p>
                  {analysis.guidance.map((g: string, i: number) => (
                    <p key={i} className="text-sm text-muted-foreground pl-4 border-l-2 border-primary/50">
                      {g}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Solution Options */}
          {showOptions && options.length > 0 && (
            <div className="glass-card p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-chart-3" />
                Solution Options
              </h3>
              <div className="space-y-4">
                {options.map((option) => (
                  <div
                    key={option.id}
                    className={`option-card ${selectedOption === option.id ? 'selected' : ''}`}
                    onClick={() => setSelectedOption(option.id)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold">{option.title}</h4>
                      <span className={`badge-${
                        option.riskLevel === 'low' ? 'success' :
                        option.riskLevel === 'medium' ? 'warning' : 'error'
                      }`}>
                        {option.riskLevel} risk
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{option.description}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{option.filesAffected} files</span>
                      <span>{option.estimatedTime}</span>
                    </div>
                    {option.tradeoffs && option.tradeoffs.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <p className="text-xs text-muted-foreground">
                          Trade-offs: {option.tradeoffs.join(", ")}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Generation Result */}
          {result && (
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  {result.status === "completed" ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span className="text-green-500">Generation Complete</span>
                    </>
                  ) : result.status === "blocked" ? (
                    <>
                      <XCircle className="w-5 h-5 text-destructive" />
                      <span className="text-destructive">Generation Blocked</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-5 h-5 text-chart-3" />
                      <span className="text-chart-3">Generation Failed</span>
                    </>
                  )}
                </h3>
                {result.status === "completed" && result.files?.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={downloadFiles}>
                      <Download className="w-4 h-4 mr-2" />
                      Download All
                    </Button>
                  </div>
                )}
              </div>

              {/* Warnings */}
              {result.warnings && result.warnings.length > 0 && (
                <div className="mb-4 space-y-2">
                  {result.warnings.map((warning: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-chart-3">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{warning}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Errors */}
              {result.errors && result.errors.length > 0 && (
                <div className="mb-4 space-y-2">
                  {result.errors.map((error: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-destructive">
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Generated Files */}
              {result.files && result.files.length > 0 && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Generated {result.files.length} file(s) in {(result.generationTimeMs / 1000).toFixed(1)}s
                  </p>
                  {result.files.map((file: any, i: number) => (
                    <div key={i} className="rounded-lg border border-border/50 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-2 bg-muted/30">
                        <div className="flex items-center gap-2">
                          <FileCode className="w-4 h-4 text-primary" />
                          <span className="font-mono text-sm">{file.path}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(file.content)}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                      <pre className="p-4 overflow-x-auto text-sm font-mono bg-background/50 max-h-[300px]">
                        <code>{file.content}</code>
                      </pre>
                    </div>
                  ))}
                </div>
              )}

              {/* Validation Details */}
              {result.validation && !result.validation.valid && (
                <div className="mt-4 p-4 rounded-lg bg-destructive/10">
                  <h4 className="font-semibold text-destructive mb-2">Validation Violations</h4>
                  <div className="space-y-2">
                    {result.validation.violations?.map((v: any, i: number) => (
                      <div key={i} className="text-sm">
                        <span className="font-medium">{v.ruleType}:</span>{" "}
                        <span className="text-muted-foreground">{v.reason}</span>
                        <span className="font-mono text-xs ml-2">({v.file})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
