import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { 
  Sparkles, 
  FolderKanban, 
  Boxes, 
  Zap, 
  Plus,
  LogOut,
  Search,
  Lock,
  Unlock,
  Code2,
  Trash2,
  FileCode,
  Package
} from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  { value: "auth", label: "Authentication" },
  { value: "crud", label: "CRUD Operations" },
  { value: "ui_layout", label: "UI Layout" },
  { value: "ui_widget", label: "UI Widget" },
  { value: "service", label: "Service" },
  { value: "model", label: "Model" },
  { value: "util", label: "Utility" },
  { value: "config", label: "Configuration" },
  { value: "navigation", label: "Navigation" },
  { value: "state", label: "State Management" },
  { value: "api", label: "API" },
  { value: "media", label: "Media" },
  { value: "storage", label: "Storage" }
];

const STACKS = [
  { value: "flutter", label: "Flutter" },
  { value: "react", label: "React" },
  { value: "nextjs", label: "Next.js" },
  { value: "node", label: "Node.js" },
  { value: "python", label: "Python" },
  { value: "universal", label: "Universal" }
];

export default function Blocks() {
  const { user, loading: authLoading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStack, setFilterStack] = useState<string>("all");
  const [newBlock, setNewBlock] = useState({
    name: "",
    description: "",
    category: "util" as const,
    stack: "flutter" as const,
    code: ""
  });

  const utils = trpc.useUtils();
  
  const { data: blocks, isLoading } = trpc.blocks.list.useQuery(undefined, {
    enabled: !!user
  });

  const createBlock = trpc.blocks.create.useMutation({
    onSuccess: () => {
      toast.success("Block created successfully");
      setIsCreateOpen(false);
      setNewBlock({ name: "", description: "", category: "util", stack: "flutter", code: "" });
      utils.blocks.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const deleteBlock = trpc.blocks.delete.useMutation({
    onSuccess: () => {
      toast.success("Block deleted");
      utils.blocks.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const updateBlock = trpc.blocks.update.useMutation({
    onSuccess: () => {
      toast.success("Block updated");
      utils.blocks.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const handleLogout = async () => {
    await logout();
    setLocation("/");
  };

  const handleCreateBlock = () => {
    if (!newBlock.name.trim()) {
      toast.error("Block name is required");
      return;
    }
    if (!newBlock.code.trim()) {
      toast.error("Block code is required");
      return;
    }

    createBlock.mutate({
      name: newBlock.name,
      description: newBlock.description,
      category: newBlock.category,
      stack: newBlock.stack,
      files: [{
        path: `${newBlock.name.toLowerCase().replace(/\s+/g, '_')}.${newBlock.stack === 'flutter' ? 'dart' : newBlock.stack === 'python' ? 'py' : 'ts'}`,
        content: newBlock.code,
        language: newBlock.stack === 'flutter' ? 'dart' : newBlock.stack === 'python' ? 'python' : 'typescript'
      }],
      tags: []
    });
  };

  const filteredBlocks = blocks?.filter(b => {
    const matchesSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === "all" || b.category === filterCategory;
    const matchesStack = filterStack === "all" || b.stack === filterStack;
    return matchesSearch && matchesCategory && matchesStack;
  });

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
            <div className="nav-item active">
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
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Solution Blocks</h1>
              <p className="text-muted-foreground">
                Pre-tested, reusable code components for rapid assembly
              </p>
            </div>
            
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="glow-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  New Block
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-card max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Solution Block</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Block Name</Label>
                      <Input
                        id="name"
                        placeholder="Firebase Auth"
                        value={newBlock.name}
                        onChange={(e) => setNewBlock({ ...newBlock, name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Select
                        value={newBlock.category}
                        onValueChange={(value: any) => setNewBlock({ ...newBlock, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map(cat => (
                            <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="stack">Technology Stack</Label>
                      <Select
                        value={newBlock.stack}
                        onValueChange={(value: any) => setNewBlock({ ...newBlock, stack: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STACKS.map(stack => (
                            <SelectItem key={stack.value} value={stack.value}>{stack.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Input
                        id="description"
                        placeholder="Authentication with Firebase"
                        value={newBlock.description}
                        onChange={(e) => setNewBlock({ ...newBlock, description: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="code">Code</Label>
                    <Textarea
                      id="code"
                      placeholder="Paste your code here..."
                      className="font-mono text-sm min-h-[200px]"
                      value={newBlock.code}
                      onChange={(e) => setNewBlock({ ...newBlock, code: e.target.value })}
                    />
                  </div>
                  <Button 
                    className="w-full glow-primary" 
                    onClick={handleCreateBlock}
                    disabled={createBlock.isPending}
                  >
                    {createBlock.isPending ? "Creating..." : "Create Block"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search blocks..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStack} onValueChange={setFilterStack}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Stack" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stacks</SelectItem>
                {STACKS.map(stack => (
                  <SelectItem key={stack.value} value={stack.value}>{stack.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Blocks Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="glass-card p-6 animate-pulse">
                  <div className="w-10 h-10 rounded-lg bg-muted mb-4" />
                  <div className="h-5 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : filteredBlocks && filteredBlocks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBlocks.map((block) => (
                <div key={block.id} className="block-card group">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
                      <Code2 className="w-5 h-5 text-accent" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => updateBlock.mutate({ id: block.id, isLocked: !block.isLocked })}
                      >
                        {block.isLocked ? (
                          <Lock className="w-4 h-4 text-primary" />
                        ) : (
                          <Unlock className="w-4 h-4 text-muted-foreground" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => {
                          if (confirm("Are you sure you want to delete this block?")) {
                            deleteBlock.mutate({ id: block.id });
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  
                  <h3 className="font-semibold mb-1">{block.name}</h3>
                  <p className="text-sm text-muted-foreground mb-3 truncate-2">
                    {block.description || "No description"}
                  </p>
                  
                  <div className="flex items-center gap-2 mb-3">
                    <span className="block-category">{block.category}</span>
                    <span className="badge-info">{block.stack}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <FileCode className="w-3 h-3" />
                      <span>{(block.files as any[])?.length || 0} files</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Package className="w-3 h-3" />
                      <span>{block.successRate}% success</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass-card p-12 text-center">
              <Boxes className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-xl font-semibold mb-2">No blocks found</h3>
              <p className="text-muted-foreground mb-6">
                {searchQuery || filterCategory !== "all" || filterStack !== "all"
                  ? "Try adjusting your filters"
                  : "Create your first solution block to start building faster"}
              </p>
              {!searchQuery && filterCategory === "all" && filterStack === "all" && (
                <Button onClick={() => setIsCreateOpen(true)} className="glow-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Block
                </Button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
