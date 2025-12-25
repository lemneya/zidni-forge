import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Search,
  Download,
  Star,
  Clock,
  Code,
  Smartphone,
  Globe,
  Server,
  Check,
  X,
  Copy,
  Eye,
  Sparkles,
  TrendingUp,
  Layers,
  ChevronRight,
  FolderPlus,
  Rocket,
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

// Category icons
const categoryIcons: Record<string, React.ReactNode> = {
  web: <Globe className="h-5 w-5" />,
  mobile: <Smartphone className="h-5 w-5" />,
  fullstack: <Layers className="h-5 w-5" />,
  api: <Server className="h-5 w-5" />,
};

// Difficulty colors
const difficultyColors: Record<string, string> = {
  beginner: "bg-green-600",
  intermediate: "bg-yellow-600",
  advanced: "bg-red-600",
};

export default function Templates() {
  const { user, loading } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [showScaffoldDialog, setShowScaffoldDialog] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");

  // Fetch data
  const { data: templates, isLoading } = trpc.templates.getAll.useQuery();
  const { data: categories } = trpc.templates.getCategories.useQuery();
  const { data: stats } = trpc.templates.getStats.useQuery();
  const { data: popularTemplates } = trpc.templates.getPopular.useQuery({ limit: 3 });
  const { data: searchResults } = trpc.templates.search.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.length > 2 }
  );

  // Clone mutation
  const cloneMutation = trpc.templates.clone.useMutation({
    onSuccess: (data) => {
      toast.success(`Template cloned! ${data.files.length} files ready.`);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Scaffold mutation
  const scaffoldMutation = trpc.scaffolding.create.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`Project "${projectName}" created! ${result.filesCreated} files generated.`);
        setShowScaffoldDialog(false);
        setProjectName("");
        setProjectDescription("");
      } else {
        toast.error(`Failed to create project: ${result.errors.join(", ")}`);
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Filter templates
  const displayedTemplates = searchQuery.length > 2
    ? searchResults
    : selectedCategory === "all"
    ? templates
    : templates?.filter((t) => t.category === selectedCategory);

  // Get selected template details
  const templateDetails = templates?.find((t) => t.id === selectedTemplate);

  if (loading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-cyan-400">Project Templates</h1>
          <p className="text-zinc-400 mt-1">
            Clone production-ready starter apps and customize them
          </p>
        </div>
        <div className="flex items-center gap-4">
          {stats && (
            <>
              <Badge variant="outline" className="text-green-400 border-green-400">
                {stats.totalTemplates} Templates
              </Badge>
              <Badge variant="outline" className="text-blue-400 border-blue-400">
                {stats.totalDownloads.toLocaleString()} Downloads
              </Badge>
              <Badge variant="outline" className="text-yellow-400 border-yellow-400">
                ⭐ {stats.averageRating} Avg Rating
              </Badge>
            </>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-500" />
        <Input
          placeholder="Search templates by name, stack, or tags..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-zinc-900 border-zinc-700"
        />
      </div>

      {/* Popular Templates */}
      {!searchQuery && selectedCategory === "all" && popularTemplates && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-orange-400" />
            <h2 className="text-lg font-semibold text-zinc-200">Popular Templates</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {popularTemplates.map((template) => (
              <Card
                key={template.id}
                className="bg-gradient-to-br from-zinc-900 to-zinc-800 border-zinc-700 hover:border-orange-500/50 transition-colors cursor-pointer overflow-hidden"
                onClick={() => setSelectedTemplate(template.id)}
              >
                {template.screenshot && (
                  <div className="relative h-32 overflow-hidden">
                    <img
                      src={template.screenshot}
                      alt={template.name}
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 to-transparent" />
                    <Badge className="absolute top-2 right-2 bg-orange-600">🔥 Popular</Badge>
                  </div>
                )}
                <CardHeader className="pb-2">
                  {!template.screenshot && (
                    <div className="flex items-center justify-between">
                      <span className="text-4xl">{template.thumbnail}</span>
                      <Badge className="bg-orange-600">🔥 Popular</Badge>
                    </div>
                  )}
                  <CardTitle className="text-lg">{template.name}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {template.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Download className="h-4 w-4" />
                      {template.downloads.toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-yellow-400" />
                      {template.rating}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Category Tabs */}
      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList className="bg-zinc-800/50 border border-zinc-700">
          <TabsTrigger value="all" className="data-[state=active]:bg-cyan-600">
            All
          </TabsTrigger>
          {categories?.map((cat) => (
            <TabsTrigger
              key={cat.category}
              value={cat.category}
              className="data-[state=active]:bg-cyan-600 flex items-center gap-2"
            >
              {categoryIcons[cat.category]}
              <span className="capitalize">{cat.category}</span>
              <Badge variant="secondary" className="ml-1 text-xs">
                {cat.count}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayedTemplates?.map((template) => (
          <Card
            key={template.id}
            className={`bg-zinc-900/50 border-zinc-700 hover:border-cyan-500/50 transition-all cursor-pointer overflow-hidden ${
              selectedTemplate === template.id ? "ring-2 ring-cyan-500" : ""
            }`}
            onClick={() => setSelectedTemplate(template.id)}
          >
            {/* Screenshot Preview */}
            {template.screenshot && (
              <div className="relative h-40 overflow-hidden group">
                <img
                  src={template.screenshot}
                  alt={template.name}
                  className="w-full h-full object-cover object-top transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/50 to-transparent" />
                <div className="absolute top-2 right-2 flex flex-col gap-1">
                  <Badge className={difficultyColors[template.difficulty]}>
                    {template.difficulty}
                  </Badge>
                  <Badge variant="outline" className="bg-zinc-900/80 text-zinc-300">
                    {categoryIcons[template.category]}
                    <span className="ml-1 capitalize">{template.category}</span>
                  </Badge>
                </div>
                <div className="absolute bottom-2 left-2">
                  <span className="text-3xl">{template.thumbnail}</span>
                </div>
              </div>
            )}
            <CardHeader className={template.screenshot ? "pt-3" : ""}>
              {!template.screenshot && (
                <div className="flex items-center justify-between">
                  <span className="text-5xl">{template.thumbnail}</span>
                  <div className="flex flex-col items-end gap-1">
                    <Badge className={difficultyColors[template.difficulty]}>
                      {template.difficulty}
                    </Badge>
                    <Badge variant="outline" className="text-zinc-400">
                      {categoryIcons[template.category]}
                      <span className="ml-1 capitalize">{template.category}</span>
                    </Badge>
                  </div>
                </div>
              )}
              <CardTitle className={template.screenshot ? "text-xl" : "text-xl mt-2"}>{template.name}</CardTitle>
              <CardDescription className="line-clamp-2">
                {template.description}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Stack */}
              <div className="flex flex-wrap gap-1">
                {template.stack.slice(0, 4).map((tech) => (
                  <Badge
                    key={tech}
                    variant="secondary"
                    className="bg-zinc-800 text-zinc-300 text-xs"
                  >
                    {tech}
                  </Badge>
                ))}
                {template.stack.length > 4 && (
                  <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 text-xs">
                    +{template.stack.length - 4}
                  </Badge>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center justify-between text-sm text-zinc-400">
                <span className="flex items-center gap-1">
                  <Download className="h-4 w-4" />
                  {template.downloads.toLocaleString()}
                </span>
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 text-yellow-400" />
                  {template.rating}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {template.estimatedTime}
                </span>
              </div>

              {/* Features Preview */}
              <div className="space-y-1">
                {template.features.slice(0, 3).map((feature) => (
                  <div
                    key={feature.name}
                    className="flex items-center gap-2 text-sm"
                  >
                    {feature.included ? (
                      <Check className="h-4 w-4 text-green-400" />
                    ) : (
                      <X className="h-4 w-4 text-zinc-600" />
                    )}
                    <span className={feature.included ? "text-zinc-300" : "text-zinc-600"}>
                      {feature.name}
                    </span>
                  </div>
                ))}
                {template.features.length > 3 && (
                  <p className="text-xs text-zinc-500 pl-6">
                    +{template.features.length - 3} more features
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Template Detail Dialog */}
      <Dialog open={!!selectedTemplate} onOpenChange={() => setSelectedTemplate(null)}>
        <DialogContent className="max-w-3xl bg-zinc-900 border-zinc-700">
          {templateDetails && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4">
                  <span className="text-6xl">{templateDetails.thumbnail}</span>
                  <div>
                    <DialogTitle className="text-2xl">{templateDetails.name}</DialogTitle>
                    <DialogDescription className="mt-1">
                      {templateDetails.longDescription}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-6 mt-4">
                {/* Meta Info */}
                <div className="flex flex-wrap gap-4">
                  <Badge className={difficultyColors[templateDetails.difficulty]}>
                    {templateDetails.difficulty}
                  </Badge>
                  <Badge variant="outline">
                    <Clock className="h-3 w-3 mr-1" />
                    {templateDetails.estimatedTime}
                  </Badge>
                  <Badge variant="outline">
                    <Download className="h-3 w-3 mr-1" />
                    {templateDetails.downloads.toLocaleString()} downloads
                  </Badge>
                  <Badge variant="outline">
                    <Star className="h-3 w-3 mr-1 text-yellow-400" />
                    {templateDetails.rating} rating
                  </Badge>
                </div>

                {/* Stack */}
                <div>
                  <h3 className="text-sm font-medium text-zinc-400 mb-2">Tech Stack</h3>
                  <div className="flex flex-wrap gap-2">
                    {templateDetails.stack.map((tech) => (
                      <Badge key={tech} className="bg-cyan-600/20 text-cyan-400">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Features */}
                <div>
                  <h3 className="text-sm font-medium text-zinc-400 mb-2">Features</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {templateDetails.features.map((feature) => (
                      <div
                        key={feature.name}
                        className={`flex items-start gap-2 p-2 rounded-lg ${
                          feature.included ? "bg-green-900/20" : "bg-zinc-800/50"
                        }`}
                      >
                        {feature.included ? (
                          <Check className="h-4 w-4 text-green-400 mt-0.5" />
                        ) : (
                          <X className="h-4 w-4 text-zinc-600 mt-0.5" />
                        )}
                        <div>
                          <p className={feature.included ? "text-zinc-200" : "text-zinc-500"}>
                            {feature.name}
                          </p>
                          <p className="text-xs text-zinc-500">{feature.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Files Preview */}
                <div>
                  <h3 className="text-sm font-medium text-zinc-400 mb-2">
                    Files ({templateDetails.files.length})
                  </h3>
                  <div className="bg-zinc-800 rounded-lg p-3 space-y-1">
                    {templateDetails.files.map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center gap-2 text-sm text-zinc-300"
                      >
                        <Code className="h-4 w-4 text-cyan-400" />
                        <span className="font-mono">{file.path}</span>
                        <Badge variant="outline" className="text-xs ml-auto">
                          {file.language}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <h3 className="text-sm font-medium text-zinc-400 mb-2">Tags</h3>
                  <div className="flex flex-wrap gap-1">
                    {templateDetails.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-zinc-700">
                  <Button
                    onClick={() => {
                      if (!user) {
                        toast.error("Please login to clone templates");
                        return;
                      }
                      cloneMutation.mutate({ templateId: templateDetails.id });
                    }}
                    disabled={cloneMutation.isPending}
                    className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700"
                  >
                    {cloneMutation.isPending ? (
                      <>
                        <Sparkles className="mr-2 h-4 w-4 animate-spin" />
                        Cloning...
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Clone Files
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={() => {
                      if (!user) {
                        toast.error("Please login to create projects");
                        return;
                      }
                      setProjectName(templateDetails.name.replace(/\s+/g, "-").toLowerCase());
                      setShowScaffoldDialog(true);
                    }}
                    className="flex-1 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
                  >
                    <Rocket className="mr-2 h-4 w-4" />
                    Create Project
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Empty State */}
      {displayedTemplates?.length === 0 && (
        <div className="text-center py-12">
          <Code className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-zinc-400">No templates found</h3>
          <p className="text-zinc-500 mt-1">
            Try adjusting your search or filter criteria
          </p>
        </div>
      )}

      {/* Scaffold Project Dialog */}
      <Dialog open={showScaffoldDialog} onOpenChange={setShowScaffoldDialog}>
        <DialogContent className="bg-zinc-900 border-zinc-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderPlus className="h-5 w-5 text-emerald-400" />
              Create New Project
            </DialogTitle>
            <DialogDescription>
              Scaffold a new project from the {templateDetails?.name} template
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="projectName">Project Name</Label>
              <Input
                id="projectName"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="my-awesome-app"
                className="bg-zinc-800 border-zinc-700"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="projectDescription">Description (optional)</Label>
              <Input
                id="projectDescription"
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="A brief description of your project"
                className="bg-zinc-800 border-zinc-700"
              />
            </div>

            <div className="bg-zinc-800/50 rounded-lg p-4 space-y-2">
              <h4 className="text-sm font-medium text-zinc-300">What you'll get:</h4>
              <ul className="text-sm text-zinc-400 space-y-1">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-400" />
                  Full project structure with {templateDetails?.files.length || 0} files
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-400" />
                  Pre-configured dependencies and scripts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-400" />
                  README with setup instructions
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-400" />
                  Zidni Forge configuration file
                </li>
              </ul>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowScaffoldDialog(false)}
                className="flex-1 border-zinc-600"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!projectName.trim()) {
                    toast.error("Please enter a project name");
                    return;
                  }
                  if (templateDetails) {
                    scaffoldMutation.mutate({
                      templateId: templateDetails.id,
                      name: projectName,
                      description: projectDescription || undefined,
                    });
                  }
                }}
                disabled={scaffoldMutation.isPending || !projectName.trim()}
                className="flex-1 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
              >
                {scaffoldMutation.isPending ? (
                  <>
                    <Sparkles className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Rocket className="mr-2 h-4 w-4" />
                    Create Project
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
