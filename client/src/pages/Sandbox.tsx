import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { 
  Play, 
  Square, 
  Wand2, 
  AlertCircle, 
  CheckCircle, 
  XCircle,
  Terminal,
  FileCode,
  Zap,
  Clock,
  ArrowLeft,
  Plus,
  Trash2,
  Download,
  Copy,
  RotateCcw,
  Loader2
} from "lucide-react";

type Runtime = "node" | "python" | "browser";
type ErrorType = "syntax" | "type" | "runtime" | "logic" | "import" | "build";
type Severity = "fatal" | "error" | "warning" | "info";

interface SandboxFile {
  path: string;
  content: string;
  isEntryPoint?: boolean;
}

interface ParsedError {
  type: ErrorType;
  severity: Severity;
  code?: string;
  message: string;
  file?: string;
  line?: number;
  column?: number;
  snippet?: string;
  stack?: string;
}

interface ExecutionResult {
  status: "pending" | "running" | "success" | "error" | "timeout";
  output: string;
  errorOutput: string;
  exitCode: number | null;
  executionTimeMs: number;
  errors: ParsedError[];
}

// Default code templates
const DEFAULT_TEMPLATES: Record<Runtime, { files: SandboxFile[]; entryFile: string }> = {
  node: {
    files: [
      {
        path: "index.js",
        content: `// Node.js Sandbox
// Write your code here and click "Run" to execute

function greet(name) {
  return \`Hello, \${name}! Welcome to Zidni Forge Sandbox.\`;
}

console.log(greet("Developer"));

// Try introducing an error to test auto-fix:
// console.log(undefinedVariable);
`,
        isEntryPoint: true
      }
    ],
    entryFile: "index.js"
  },
  python: {
    files: [
      {
        path: "main.py",
        content: `# Python Sandbox
# Write your code here and click "Run" to execute

def greet(name):
    return f"Hello, {name}! Welcome to Zidni Forge Sandbox."

print(greet("Developer"))

# Try introducing an error to test auto-fix:
# print(undefined_variable)
`,
        isEntryPoint: true
      }
    ],
    entryFile: "main.py"
  },
  browser: {
    files: [
      {
        path: "index.js",
        content: `// Browser JavaScript Sandbox
// Write your code here and click "Run" to execute

const message = "Hello from Zidni Forge Sandbox!";
console.log(message);

// DOM manipulation example (runs in Node with jsdom)
// document.body.innerHTML = '<h1>' + message + '</h1>';
`,
        isEntryPoint: true
      }
    ],
    entryFile: "index.js"
  }
};

export default function Sandbox() {
  const { user, loading: authLoading } = useAuth();
  
  // State
  const [runtime, setRuntime] = useState<Runtime>("node");
  const [files, setFiles] = useState<SandboxFile[]>(DEFAULT_TEMPLATES.node.files);
  const [entryFile, setEntryFile] = useState(DEFAULT_TEMPLATES.node.entryFile);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);
  const [isAutoFixing, setIsAutoFixing] = useState(false);
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [autoFixProgress, setAutoFixProgress] = useState(0);
  const [autoFixStats, setAutoFixStats] = useState<any>(null);
  
  // tRPC mutations
  const executeMutation = trpc.sandbox.execute.useMutation();
  const autoFixMutation = trpc.sandbox.autoFix.useMutation();
  const quickFixMutation = trpc.sandbox.quickFix.useMutation();
  
  // Handle runtime change
  const handleRuntimeChange = (newRuntime: Runtime) => {
    setRuntime(newRuntime);
    setFiles(DEFAULT_TEMPLATES[newRuntime].files);
    setEntryFile(DEFAULT_TEMPLATES[newRuntime].entryFile);
    setActiveFileIndex(0);
    setExecutionResult(null);
  };
  
  // Handle code change
  const handleCodeChange = (content: string) => {
    const newFiles = [...files];
    newFiles[activeFileIndex] = { ...newFiles[activeFileIndex], content };
    setFiles(newFiles);
  };
  
  // Add new file
  const addFile = () => {
    const ext = runtime === "python" ? ".py" : ".js";
    const newFile: SandboxFile = {
      path: `file${files.length + 1}${ext}`,
      content: `// New file\n`
    };
    setFiles([...files, newFile]);
    setActiveFileIndex(files.length);
  };
  
  // Delete file
  const deleteFile = (index: number) => {
    if (files.length === 1) return;
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    if (activeFileIndex >= newFiles.length) {
      setActiveFileIndex(newFiles.length - 1);
    }
  };
  
  // Execute code
  const executeCode = async () => {
    setIsExecuting(true);
    setExecutionResult(null);
    
    try {
      const result = await executeMutation.mutateAsync({
        files,
        entryFile,
        runtime,
        timeout: 30000
      });
      setExecutionResult(result);
    } catch (error: any) {
      setExecutionResult({
        status: "error",
        output: "",
        errorOutput: error.message,
        exitCode: 1,
        executionTimeMs: 0,
        errors: [{
          type: "runtime",
          severity: "fatal",
          message: error.message
        }]
      });
    } finally {
      setIsExecuting(false);
    }
  };
  
  // Run auto-fix
  const runAutoFix = async () => {
    if (!executionResult || executionResult.errors.length === 0) return;
    
    setIsAutoFixing(true);
    setAutoFixProgress(0);
    
    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setAutoFixProgress(prev => Math.min(prev + 10, 90));
      }, 500);
      
      const result = await autoFixMutation.mutateAsync({
        files,
        entryFile,
        runtime,
        config: {
          maxAttempts: 5,
          maxTotalIterations: 20,
          llmProvider: "manus"
        }
      });
      
      clearInterval(progressInterval);
      setAutoFixProgress(100);
      
      // Update files with fixed code
      setFiles(result.files);
      setAutoFixStats(result.stats);
      
      // Re-execute to show new result
      setTimeout(async () => {
        const newResult = await executeMutation.mutateAsync({
          files: result.files,
          entryFile,
          runtime,
          timeout: 30000
        });
        setExecutionResult(newResult);
        setAutoFixProgress(0);
      }, 500);
      
    } catch (error: any) {
      console.error("Auto-fix failed:", error);
    } finally {
      setIsAutoFixing(false);
    }
  };
  
  // Quick fix single error
  const quickFixError = async (error: ParsedError) => {
    const file = files.find(f => f.path === error.file) || files[activeFileIndex];
    
    try {
      const result = await quickFixMutation.mutateAsync({
        code: file.content,
        error,
        llmProvider: "manus"
      });
      
      if (result.success) {
        const newFiles = files.map(f => 
          f.path === file.path ? { ...f, content: result.fixedCode } : f
        );
        setFiles(newFiles);
        
        // Re-execute
        const execResult = await executeMutation.mutateAsync({
          files: newFiles,
          entryFile,
          runtime,
          timeout: 30000
        });
        setExecutionResult(execResult);
      }
    } catch (error) {
      console.error("Quick fix failed:", error);
    }
  };
  
  // Copy output
  const copyOutput = () => {
    if (executionResult) {
      navigator.clipboard.writeText(executionResult.output + executionResult.errorOutput);
    }
  };
  
  // Reset to template
  const resetToTemplate = () => {
    setFiles(DEFAULT_TEMPLATES[runtime].files);
    setEntryFile(DEFAULT_TEMPLATES[runtime].entryFile);
    setActiveFileIndex(0);
    setExecutionResult(null);
  };
  
  // Get severity color
  const getSeverityColor = (severity: Severity) => {
    switch (severity) {
      case "fatal": return "text-red-500 bg-red-500/10";
      case "error": return "text-orange-500 bg-orange-500/10";
      case "warning": return "text-yellow-500 bg-yellow-500/10";
      case "info": return "text-blue-500 bg-blue-500/10";
    }
  };
  
  // Get error type icon
  const getErrorTypeIcon = (type: ErrorType) => {
    switch (type) {
      case "syntax": return "🔤";
      case "type": return "📝";
      case "runtime": return "💥";
      case "logic": return "🧠";
      case "import": return "📦";
      case "build": return "🔨";
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>Please sign in to use the Code Sandbox</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <a href={getLoginUrl()}>Sign In</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Terminal className="h-5 w-5 text-primary" />
              <h1 className="text-xl font-bold">Code Sandbox</h1>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Select value={runtime} onValueChange={(v) => handleRuntimeChange(v as Runtime)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="node">Node.js</SelectItem>
                <SelectItem value="python">Python</SelectItem>
                <SelectItem value="browser">Browser JS</SelectItem>
              </SelectContent>
            </Select>
            
            <Button variant="outline" size="sm" onClick={resetToTemplate}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <div className="container py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Code Editor Panel */}
          <Card className="h-[calc(100vh-200px)]">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileCode className="h-5 w-5" />
                  Editor
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={addFile}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* File tabs */}
              <div className="flex gap-1 mt-2 overflow-x-auto">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className={`flex items-center gap-1 px-3 py-1 rounded-t text-sm cursor-pointer ${
                      index === activeFileIndex 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-muted hover:bg-muted/80"
                    }`}
                    onClick={() => setActiveFileIndex(index)}
                  >
                    <span>{file.path}</span>
                    {file.isEntryPoint && <Badge variant="secondary" className="text-xs">entry</Badge>}
                    {files.length > 1 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteFile(index); }}
                        className="ml-1 hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </CardHeader>
            
            <CardContent className="h-[calc(100%-120px)]">
              <Textarea
                value={files[activeFileIndex]?.content || ""}
                onChange={(e) => handleCodeChange(e.target.value)}
                className="h-full font-mono text-sm resize-none bg-zinc-950 text-zinc-100"
                placeholder="Write your code here..."
              />
            </CardContent>
          </Card>
          
          {/* Output Panel */}
          <Card className="h-[calc(100vh-200px)]">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Terminal className="h-5 w-5" />
                  Output
                </CardTitle>
                <div className="flex items-center gap-2">
                  {executionResult && (
                    <Button variant="ghost" size="sm" onClick={copyOutput}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="h-[calc(100%-80px)]">
              <Tabs defaultValue="console" className="h-full">
                <TabsList>
                  <TabsTrigger value="console">Console</TabsTrigger>
                  <TabsTrigger value="errors">
                    Errors
                    {executionResult && executionResult.errors.length > 0 && (
                      <Badge variant="destructive" className="ml-2">
                        {executionResult.errors.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="autofix">Auto-Fix</TabsTrigger>
                </TabsList>
                
                {/* Console Tab */}
                <TabsContent value="console" className="h-[calc(100%-50px)] mt-2">
                  <div className="h-full bg-zinc-950 rounded-lg p-4 overflow-auto font-mono text-sm">
                    {isExecuting ? (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Executing...
                      </div>
                    ) : executionResult ? (
                      <>
                        {/* Status bar */}
                        <div className="flex items-center gap-4 mb-4 pb-2 border-b border-zinc-800">
                          {executionResult.status === "success" ? (
                            <Badge className="bg-green-500/20 text-green-400">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Success
                            </Badge>
                          ) : executionResult.status === "error" ? (
                            <Badge className="bg-red-500/20 text-red-400">
                              <XCircle className="h-3 w-3 mr-1" />
                              Error
                            </Badge>
                          ) : executionResult.status === "timeout" ? (
                            <Badge className="bg-yellow-500/20 text-yellow-400">
                              <Clock className="h-3 w-3 mr-1" />
                              Timeout
                            </Badge>
                          ) : null}
                          
                          <span className="text-zinc-500 text-xs">
                            {executionResult.executionTimeMs}ms
                          </span>
                          
                          {executionResult.exitCode !== null && (
                            <span className="text-zinc-500 text-xs">
                              Exit code: {executionResult.exitCode}
                            </span>
                          )}
                        </div>
                        
                        {/* Output */}
                        {executionResult.output && (
                          <pre className="text-green-400 whitespace-pre-wrap mb-4">
                            {executionResult.output}
                          </pre>
                        )}
                        
                        {/* Error output */}
                        {executionResult.errorOutput && (
                          <pre className="text-red-400 whitespace-pre-wrap">
                            {executionResult.errorOutput}
                          </pre>
                        )}
                        
                        {!executionResult.output && !executionResult.errorOutput && (
                          <span className="text-zinc-500">No output</span>
                        )}
                      </>
                    ) : (
                      <span className="text-zinc-500">
                        Click "Run" to execute your code
                      </span>
                    )}
                  </div>
                </TabsContent>
                
                {/* Errors Tab */}
                <TabsContent value="errors" className="h-[calc(100%-50px)] mt-2 overflow-auto">
                  {executionResult && executionResult.errors.length > 0 ? (
                    <div className="space-y-3">
                      {executionResult.errors.map((error, index) => (
                        <Card key={index} className={`${getSeverityColor(error.severity)} border-l-4`}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <span>{getErrorTypeIcon(error.type)}</span>
                                  <Badge variant="outline">{error.type}</Badge>
                                  <Badge variant="outline">{error.severity}</Badge>
                                  {error.code && (
                                    <Badge variant="secondary">{error.code}</Badge>
                                  )}
                                </div>
                                
                                <p className="font-medium mb-1">{error.message}</p>
                                
                                {error.file && (
                                  <p className="text-sm text-muted-foreground">
                                    {error.file}
                                    {error.line && `:${error.line}`}
                                    {error.column && `:${error.column}`}
                                  </p>
                                )}
                                
                                {error.snippet && (
                                  <pre className="mt-2 p-2 bg-zinc-900 rounded text-xs overflow-x-auto">
                                    {error.snippet}
                                  </pre>
                                )}
                              </div>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => quickFixError(error)}
                                disabled={quickFixMutation.isPending}
                              >
                                <Wand2 className="h-4 w-4 mr-1" />
                                Fix
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : executionResult ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
                      <p className="text-lg font-medium">No Errors!</p>
                      <p className="text-muted-foreground">Your code executed successfully</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                      <AlertCircle className="h-12 w-12 mb-4 opacity-50" />
                      <p>Run your code to see errors</p>
                    </div>
                  )}
                </TabsContent>
                
                {/* Auto-Fix Tab */}
                <TabsContent value="autofix" className="h-[calc(100%-50px)] mt-2">
                  <div className="space-y-4">
                    {/* Auto-fix controls */}
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="font-medium">Auto-Fix Loop</h3>
                            <p className="text-sm text-muted-foreground">
                              Automatically fix all errors using AI
                            </p>
                          </div>
                          <Button
                            onClick={runAutoFix}
                            disabled={isAutoFixing || !executionResult || executionResult.errors.length === 0}
                          >
                            {isAutoFixing ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Fixing...
                              </>
                            ) : (
                              <>
                                <Zap className="h-4 w-4 mr-2" />
                                Auto-Fix All
                              </>
                            )}
                          </Button>
                        </div>
                        
                        {isAutoFixing && (
                          <div className="space-y-2">
                            <Progress value={autoFixProgress} />
                            <p className="text-sm text-muted-foreground text-center">
                              {autoFixProgress < 100 ? "Analyzing and fixing errors..." : "Complete!"}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                    
                    {/* Auto-fix stats */}
                    {autoFixStats && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Fix Results</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="text-center p-4 bg-muted rounded-lg">
                              <p className="text-3xl font-bold text-green-500">
                                {autoFixStats.fixedErrors}
                              </p>
                              <p className="text-sm text-muted-foreground">Errors Fixed</p>
                            </div>
                            <div className="text-center p-4 bg-muted rounded-lg">
                              <p className="text-3xl font-bold text-orange-500">
                                {autoFixStats.remainingErrors}
                              </p>
                              <p className="text-sm text-muted-foreground">Remaining</p>
                            </div>
                            <div className="text-center p-4 bg-muted rounded-lg">
                              <p className="text-3xl font-bold">
                                {autoFixStats.totalAttempts}
                              </p>
                              <p className="text-sm text-muted-foreground">Attempts</p>
                            </div>
                            <div className="text-center p-4 bg-muted rounded-lg">
                              <p className="text-3xl font-bold">
                                {autoFixStats.successRate.toFixed(0)}%
                              </p>
                              <p className="text-sm text-muted-foreground">Success Rate</p>
                            </div>
                          </div>
                          
                          <div className="mt-4 pt-4 border-t">
                            <p className="text-sm text-muted-foreground">
                              Strategies used: {Object.entries(autoFixStats.strategiesUsed)
                                .filter(([_, count]) => (count as number) > 0)
                                .map(([strategy, count]) => `${strategy} (${count})`)
                                .join(", ")}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Total time: {autoFixStats.totalTimeMs}ms
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                    
                    {/* How it works */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">How Auto-Fix Works</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 text-sm text-muted-foreground">
                        <div className="flex items-start gap-3">
                          <Badge>1</Badge>
                          <p><strong>Direct Fix:</strong> Simple, localized errors are fixed with minimal changes</p>
                        </div>
                        <div className="flex items-start gap-3">
                          <Badge>2</Badge>
                          <p><strong>Context Fix:</strong> Errors requiring understanding of surrounding code</p>
                        </div>
                        <div className="flex items-start gap-3">
                          <Badge>3</Badge>
                          <p><strong>Rewrite:</strong> Complex errors that need significant code changes</p>
                        </div>
                        <div className="flex items-start gap-3">
                          <Badge>4</Badge>
                          <p><strong>Council Review:</strong> Risky fixes reviewed by the Council of Five</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
        
        {/* Action Bar */}
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4">
          <div className="container flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                size="lg"
                onClick={executeCode}
                disabled={isExecuting}
                className="min-w-32"
              >
                {isExecuting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Run
                  </>
                )}
              </Button>
              
              {executionResult && executionResult.errors.length > 0 && (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={runAutoFix}
                  disabled={isAutoFixing}
                >
                  <Wand2 className="h-4 w-4 mr-2" />
                  Auto-Fix ({executionResult.errors.length} errors)
                </Button>
              )}
            </div>
            
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="outline">{runtime}</Badge>
              <span>{files.length} file(s)</span>
              {executionResult && (
                <span>
                  {executionResult.status === "success" ? "✓" : "✗"} {executionResult.executionTimeMs}ms
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
