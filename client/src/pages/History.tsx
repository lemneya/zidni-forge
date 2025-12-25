import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  History as HistoryIcon, 
  Search, 
  Filter, 
  Bookmark, 
  BookmarkCheck,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Wrench,
  FileCode,
  Download,
  Trash2,
  Eye,
  GitCompare,
  Tag,
  StickyNote,
  BarChart3,
  Home,
  Sparkles,
  Database,
  Users,
  Settings,
  Terminal
} from "lucide-react";
import { toast } from "sonner";

export default function History() {
  const { user, loading } = useAuth();
  const authLoading = loading;
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBookmarked, setFilterBookmarked] = useState(false);
  const [filterHasErrors, setFilterHasErrors] = useState<boolean | undefined>(undefined);
  const [selectedHistory, setSelectedHistory] = useState<number | null>(null);

  // Fetch generation history
  const { data: history, isLoading: historyLoading, refetch } = trpc.history.list.useQuery(
    filterBookmarked ? { isBookmarked: true } : filterHasErrors !== undefined ? { hasErrors: filterHasErrors } : undefined,
    { enabled: !!user }
  );

  // Fetch stats
  const { data: stats } = trpc.history.stats.useQuery(undefined, { enabled: !!user });

  // Fetch selected generation details
  const { data: selectedDetails } = trpc.history.get.useQuery(
    { id: selectedHistory! },
    { enabled: !!selectedHistory }
  );

  // Mutations
  const toggleBookmarkMutation = trpc.history.toggleBookmark.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Bookmark updated");
    }
  });

  const deleteMutation = trpc.history.delete.useMutation({
    onSuccess: () => {
      refetch();
      setSelectedHistory(null);
      toast.success("Generation deleted");
    }
  });

  const exportMutation = trpc.history.export.useQuery(undefined, { enabled: false });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>Please sign in to view your generation history.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const filteredHistory = history?.filter(h => 
    searchQuery === "" || 
    h.prompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.llmProvider.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "fixed": return <Wrench className="h-4 w-4 text-blue-500" />;
      case "partial_fix": return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case "failed": return <XCircle className="h-4 w-4 text-red-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "success": return "Success";
      case "fixed": return "Auto-Fixed";
      case "partial_fix": return "Partial Fix";
      case "failed": return "Failed";
      default: return "Not Executed";
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card/50 p-4 flex flex-col">
        <div className="flex items-center gap-2 mb-8">
          <Sparkles className="h-6 w-6 text-primary" />
          <span className="font-bold text-lg">Zidni Forge</span>
        </div>
        
        <nav className="space-y-1 flex-1">
          <Link href="/dashboard">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <Home className="h-4 w-4" /> Dashboard
            </Button>
          </Link>
          <Link href="/generate">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <FileCode className="h-4 w-4" /> Generate
            </Button>
          </Link>
          <Link href="/council">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <Users className="h-4 w-4" /> Council
            </Button>
          </Link>
          <Link href="/dna-bank">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <Database className="h-4 w-4" /> DNA Bank
            </Button>
          </Link>
          <Link href="/sandbox">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <Terminal className="h-4 w-4" /> Sandbox
            </Button>
          </Link>
          <Link href="/history">
            <Button variant="secondary" className="w-full justify-start gap-2">
              <HistoryIcon className="h-4 w-4" /> History
            </Button>
          </Link>
          <Link href="/settings">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <Settings className="h-4 w-4" /> Settings
            </Button>
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-auto">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <HistoryIcon className="h-6 w-6" />
                Generation History
              </h1>
              <p className="text-muted-foreground mt-1">
                Track all your code generations and auto-fix iterations
              </p>
            </div>
            <Button variant="outline" onClick={() => {
              // Export functionality
              toast.info("Exporting history...");
            }}>
              <Download className="h-4 w-4 mr-2" />
              Export All
            </Button>
          </div>

          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Generations</p>
                      <p className="text-2xl font-bold">{stats.totalGenerations}</p>
                    </div>
                    <FileCode className="h-8 w-8 text-muted-foreground/50" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Success Rate</p>
                      <p className="text-2xl font-bold text-green-500">
                        {stats.totalGenerations > 0 
                          ? Math.round(((stats.successfulGenerations + stats.fixedGenerations) / stats.totalGenerations) * 100)
                          : 0}%
                      </p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500/50" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Auto-Fixed</p>
                      <p className="text-2xl font-bold text-blue-500">{stats.fixedGenerations}</p>
                    </div>
                    <Wrench className="h-8 w-8 text-blue-500/50" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Cost</p>
                      <p className="text-2xl font-bold">${stats.totalCostUsd.toFixed(4)}</p>
                    </div>
                    <BarChart3 className="h-8 w-8 text-muted-foreground/50" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Filters */}
          <div className="flex items-center gap-4 mb-6">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by prompt or provider..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              variant={filterBookmarked ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterBookmarked(!filterBookmarked)}
            >
              <Bookmark className="h-4 w-4 mr-2" />
              Bookmarked
            </Button>
            <Button
              variant={filterHasErrors === true ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterHasErrors(filterHasErrors === true ? undefined : true)}
            >
              <AlertCircle className="h-4 w-4 mr-2" />
              Had Errors
            </Button>
            <Button
              variant={filterHasErrors === false ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterHasErrors(filterHasErrors === false ? undefined : false)}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              No Errors
            </Button>
          </div>

          {/* Content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* History List */}
            <div className="lg:col-span-2 space-y-4">
              {historyLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : filteredHistory.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <HistoryIcon className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No generations found</p>
                    <Link href="/generate">
                      <Button className="mt-4">
                        <Sparkles className="h-4 w-4 mr-2" />
                        Start Generating
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                filteredHistory.map((item) => (
                  <Card 
                    key={item.id}
                    className={`cursor-pointer transition-all hover:border-primary/50 ${
                      selectedHistory === item.id ? "border-primary" : ""
                    }`}
                    onClick={() => setSelectedHistory(item.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            {getStatusIcon(item.finalStatus)}
                            <Badge variant="outline" className="text-xs">
                              {item.llmProvider}
                            </Badge>
                            {item.hadErrors && (
                              <Badge variant="secondary" className="text-xs">
                                {item.autoFixIterations} fixes
                              </Badge>
                            )}
                            {item.isBookmarked && (
                              <BookmarkCheck className="h-4 w-4 text-yellow-500" />
                            )}
                          </div>
                          <p className="text-sm line-clamp-2 mb-2">{item.prompt}</p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                            <span>{getStatusLabel(item.finalStatus)}</span>
                            {item.totalCostUsd && (
                              <span>${parseFloat(String(item.totalCostUsd)).toFixed(4)}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 ml-4">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmarkMutation.mutate({ id: item.id });
                            }}
                          >
                            {item.isBookmarked ? (
                              <BookmarkCheck className="h-4 w-4 text-yellow-500" />
                            ) : (
                              <Bookmark className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm("Delete this generation?")) {
                                deleteMutation.mutate({ id: item.id });
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            {/* Details Panel */}
            <div className="lg:col-span-1">
              {selectedDetails ? (
                <Card className="sticky top-6">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      {getStatusIcon(selectedDetails.history.finalStatus)}
                      Generation Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium mb-1">Prompt</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedDetails.history.prompt}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium mb-1">Provider</p>
                        <Badge variant="outline">{selectedDetails.history.llmProvider}</Badge>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">Status</p>
                        <Badge variant="secondary">
                          {getStatusLabel(selectedDetails.history.finalStatus)}
                        </Badge>
                      </div>
                    </div>

                    {selectedDetails.history.hadErrors && (
                      <div>
                        <p className="text-sm font-medium mb-1">Auto-Fix Iterations</p>
                        <p className="text-2xl font-bold text-blue-500">
                          {selectedDetails.history.autoFixIterations}
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="text-sm font-medium mb-2">Iterations Timeline</p>
                      <div className="space-y-2">
                        {selectedDetails.iterations.map((iter, idx) => (
                          <div 
                            key={iter.id}
                            className="flex items-center gap-2 text-sm p-2 rounded bg-muted/50"
                          >
                            <span className="font-mono text-xs bg-background px-2 py-0.5 rounded">
                              #{idx}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {iter.trigger}
                            </Badge>
                            {iter.errorCount > 0 && (
                              <Badge variant="destructive" className="text-xs">
                                {iter.errorCount} errors
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1">
                        <Eye className="h-4 w-4 mr-2" />
                        View Code
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1">
                        <GitCompare className="h-4 w-4 mr-2" />
                        Compare
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Eye className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Select a generation to view details
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
