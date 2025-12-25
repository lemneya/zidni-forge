import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { 
  Settings as SettingsIcon,
  Key,
  Plus,
  Trash2,
  RefreshCw,
  Check,
  X,
  Eye,
  EyeOff,
  ExternalLink,
  Shield,
  Zap,
  ArrowLeft,
  LogOut,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Info
} from "lucide-react";

const CATEGORY_LABELS: Record<string, { label: string; icon: string }> = {
  llm: { label: "Language Models", icon: "🧠" },
  voice: { label: "Voice & Audio", icon: "🎙️" },
  image: { label: "Image Generation", icon: "🎨" },
  video: { label: "Video Generation", icon: "🎬" },
  music: { label: "Music Generation", icon: "🎵" },
  multi: { label: "Multi-Modal", icon: "✨" }
};

export default function Settings() {
  const { user, loading: authLoading, logout } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [keyName, setKeyName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: providers } = trpc.apiKeys.getProviders.useQuery();
  const { data: userKeys, refetch: refetchKeys } = trpc.apiKeys.list.useQuery(undefined, {
    enabled: !!user
  });

  const addKeyMutation = trpc.apiKeys.add.useMutation();
  const deleteKeyMutation = trpc.apiKeys.delete.useMutation();
  const validateKeyMutation = trpc.apiKeys.validate.useMutation();

  const handleAddKey = async () => {
    if (!selectedProvider || !keyName.trim() || !apiKey.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await addKeyMutation.mutateAsync({
        provider: selectedProvider,
        keyName: keyName.trim(),
        apiKey: apiKey.trim()
      });

      if (result.isValid) {
        toast.success("API key added and validated successfully!");
      } else {
        toast.warning(`API key added but validation failed: ${result.error}`);
      }

      setIsAddDialogOpen(false);
      setSelectedProvider("");
      setKeyName("");
      setApiKey("");
      refetchKeys();
    } catch (error: any) {
      toast.error(error.message || "Failed to add API key");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteKey = async (keyId: number) => {
    if (!confirm("Are you sure you want to delete this API key?")) return;

    try {
      await deleteKeyMutation.mutateAsync({ id: keyId });
      toast.success("API key deleted");
      refetchKeys();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete API key");
    }
  };

  const handleValidateKey = async (keyId: number) => {
    try {
      const result = await validateKeyMutation.mutateAsync({ id: keyId });
      if (result.isValid) {
        toast.success("API key is valid!");
      } else {
        toast.error(`API key validation failed: ${result.error}`);
      }
      refetchKeys();
    } catch (error: any) {
      toast.error(error.message || "Failed to validate API key");
    }
  };

  const filteredProviders = providers?.filter(p => 
    selectedCategory === "all" || p.category === selectedCategory
  );

  const getProviderInfo = (providerId: string) => {
    return providers?.find(p => p.id === providerId);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <Shield className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-bold mb-2">Authentication Required</h2>
            <p className="text-muted-foreground mb-4">
              Please sign in to manage your API keys.
            </p>
            <Link href="/dashboard">
              <Button>Sign In</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <SettingsIcon className="w-6 h-6 text-primary" />
              <span className="font-bold text-xl">Settings</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{user.name || user.email}</span>
            <Button variant="ghost" size="icon" onClick={() => logout()}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <Tabs defaultValue="api-keys" className="space-y-6">
          <TabsList>
            <TabsTrigger value="api-keys">
              <Key className="w-4 h-4 mr-2" />
              API Keys
            </TabsTrigger>
            <TabsTrigger value="preferences">
              <SettingsIcon className="w-4 h-4 mr-2" />
              Preferences
            </TabsTrigger>
          </TabsList>

          <TabsContent value="api-keys" className="space-y-6">
            {/* Header with Add Button */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">API Key Management</h2>
                <p className="text-muted-foreground">
                  Add your API keys to unlock external AI providers. Keys are encrypted and stored securely.
                </p>
              </div>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add API Key
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Add New API Key</DialogTitle>
                    <DialogDescription>
                      Select a provider and enter your API key. The key will be encrypted before storage.
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    {/* Provider Selection */}
                    <div className="space-y-2">
                      <Label>Provider</Label>
                      <Select value={selectedProvider} onValueChange={setSelectedProvider}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a provider..." />
                        </SelectTrigger>
                        <SelectContent>
                          {providers?.map(provider => (
                            <SelectItem key={provider.id} value={provider.id}>
                              <span className="flex items-center gap-2">
                                <span>{provider.icon}</span>
                                <span>{provider.name}</span>
                                <Badge variant="outline" className="text-xs">
                                  {CATEGORY_LABELS[provider.category]?.label || provider.category}
                                </Badge>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Provider Info */}
                    {selectedProvider && (
                      <div className="p-3 rounded-lg bg-muted/30 space-y-2">
                        {(() => {
                          const info = getProviderInfo(selectedProvider);
                          return info ? (
                            <>
                              <div className="flex items-center gap-2">
                                <span className="text-2xl">{info.icon}</span>
                                <div>
                                  <div className="font-medium">{info.name}</div>
                                  <div className="text-sm text-muted-foreground">{info.description}</div>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <a href={info.docsUrl} target="_blank" rel="noopener noreferrer">
                                  <Button variant="outline" size="sm">
                                    <ExternalLink className="w-3 h-3 mr-1" />
                                    Get API Key
                                  </Button>
                                </a>
                              </div>
                            </>
                          ) : null;
                        })()}
                      </div>
                    )}

                    {/* Key Name */}
                    <div className="space-y-2">
                      <Label>Key Name</Label>
                      <Input
                        placeholder="e.g., Production Key, Personal Key"
                        value={keyName}
                        onChange={(e) => setKeyName(e.target.value)}
                      />
                    </div>

                    {/* API Key */}
                    <div className="space-y-2">
                      <Label>API Key</Label>
                      <div className="relative">
                        <Input
                          type={showKey ? "text" : "password"}
                          placeholder="Enter your API key..."
                          value={apiKey}
                          onChange={(e) => setApiKey(e.target.value)}
                          className="pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0 h-full"
                          onClick={() => setShowKey(!showKey)}
                        >
                          {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddKey} disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Adding...
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 mr-2" />
                          Add Key
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {/* Info Banner */}
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4 flex items-start gap-3">
                <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-primary mb-1">Built-in Providers Available</p>
                  <p className="text-muted-foreground">
                    Manus built-in providers (MiniMax via MCP) work without API keys. 
                    Add your own keys to unlock additional providers like OpenAI, Anthropic, ElevenLabs, and more.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Saved Keys */}
            <Card>
              <CardHeader>
                <CardTitle>Your API Keys</CardTitle>
                <CardDescription>
                  {userKeys?.length || 0} keys saved
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!userKeys?.length ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Key className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No API keys saved yet.</p>
                    <p className="text-sm">Add your first key to unlock external providers.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {userKeys.map(key => {
                      const provider = getProviderInfo(key.provider);
                      return (
                        <div
                          key={key.id}
                          className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/20 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <span className="text-2xl">{provider?.icon || "🔑"}</span>
                            <div>
                              <div className="font-medium flex items-center gap-2">
                                {key.keyName}
                                {key.isValid ? (
                                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                                    <Check className="w-3 h-3 mr-1" />
                                    Valid
                                  </Badge>
                                ) : (
                                  <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                                    <X className="w-3 h-3 mr-1" />
                                    Invalid
                                  </Badge>
                                )}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {provider?.name || key.provider} • {key.keyPrefix}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Used {key.usageCount} times
                                {key.lastUsedAt && ` • Last used ${new Date(key.lastUsedAt).toLocaleDateString()}`}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleValidateKey(key.id)}
                                  disabled={validateKeyMutation.isPending}
                                >
                                  <RefreshCw className={`w-4 h-4 ${validateKeyMutation.isPending ? "animate-spin" : ""}`} />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Validate Key</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteKey(key.id)}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Delete Key</TooltipContent>
                            </Tooltip>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Available Providers */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Available Providers</CardTitle>
                    <CardDescription>
                      Browse all supported AI providers and their capabilities
                    </CardDescription>
                  </div>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {Object.entries(CATEGORY_LABELS).map(([key, { label, icon }]) => (
                        <SelectItem key={key} value={key}>
                          {icon} {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProviders?.map(provider => {
                    const hasKey = userKeys?.some(k => k.provider === provider.id && k.isValid);
                    return (
                      <Card key={provider.id} className={`relative ${hasKey ? "border-green-500/30" : ""}`}>
                        {hasKey && (
                          <div className="absolute top-2 right-2">
                            <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Connected
                            </Badge>
                          </div>
                        )}
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3 mb-3">
                            <span className="text-3xl">{provider.icon}</span>
                            <div className="flex-1">
                              <h4 className="font-semibold">{provider.name}</h4>
                              <p className="text-sm text-muted-foreground">{provider.description}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1 mb-3">
                            {provider.capabilities.map(cap => (
                              <Badge key={cap} variant="outline" className="text-xs">
                                {cap}
                              </Badge>
                            ))}
                          </div>
                          <div className="flex items-center justify-between">
                            <Badge className="bg-muted text-muted-foreground">
                              {CATEGORY_LABELS[provider.category]?.icon} {CATEGORY_LABELS[provider.category]?.label}
                            </Badge>
                            <a href={provider.docsUrl} target="_blank" rel="noopener noreferrer">
                              <Button variant="ghost" size="sm">
                                <ExternalLink className="w-3 h-3 mr-1" />
                                Docs
                              </Button>
                            </a>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="preferences" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Preferences</CardTitle>
                <CardDescription>
                  Configure your default settings and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center py-8 text-muted-foreground">
                <SettingsIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Preferences settings coming soon.</p>
                <p className="text-sm">Configure default LLM providers, generation settings, and more.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
