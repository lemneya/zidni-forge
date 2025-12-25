import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import MiniMaxStudio from '@/components/MiniMaxStudio';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { 
  Tooltip, 
  TooltipContent, 
  TooltipProvider, 
  TooltipTrigger 
} from '@/components/ui/tooltip';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';
import { 
  Mic, 
  Image, 
  Video, 
  Music, 
  Box, 
  Layers, 
  Zap, 
  Star, 
  Clock, 
  DollarSign,
  Check,
  X,
  Sparkles,
  Play,
  ExternalLink,
  Info
} from 'lucide-react';
import { toast } from 'sonner';

// Category icons mapping
const categoryIcons: Record<string, React.ReactNode> = {
  voice: <Mic className="h-5 w-5" />,
  image: <Image className="h-5 w-5" />,
  video: <Video className="h-5 w-5" />,
  music: <Music className="h-5 w-5" />,
  '3d': <Box className="h-5 w-5" />,
  'multi-modal': <Layers className="h-5 w-5" />,
};

// Speed rating colors
const speedColors: Record<string, string> = {
  instant: 'text-green-400',
  fast: 'text-emerald-400',
  medium: 'text-yellow-400',
  slow: 'text-orange-400',
};

// Quality tier colors
const qualityColors: Record<string, string> = {
  standard: 'bg-zinc-600',
  professional: 'bg-blue-600',
  enterprise: 'bg-purple-600',
};

// Status badge colors
const statusColors: Record<string, string> = {
  active: 'bg-green-600',
  coming_soon: 'bg-yellow-600',
  beta: 'bg-blue-600',
  deprecated: 'bg-red-600',
};

// Provider logo components (simplified icons)
const providerLogos: Record<string, React.ReactNode> = {
  minimax: <Sparkles className="h-8 w-8 text-purple-400" />,
  elevenlabs: <Mic className="h-8 w-8 text-blue-400" />,
  openai: <Zap className="h-8 w-8 text-green-400" />,
  stability: <Image className="h-8 w-8 text-orange-400" />,
  midjourney: <Star className="h-8 w-8 text-indigo-400" />,
  runway: <Video className="h-8 w-8 text-cyan-400" />,
  pika: <Play className="h-8 w-8 text-pink-400" />,
  suno: <Music className="h-8 w-8 text-yellow-400" />,
  udio: <Music className="h-8 w-8 text-red-400" />,
  replicate: <Layers className="h-8 w-8 text-gray-400" />,
  fal: <Zap className="h-8 w-8 text-amber-400" />,
};

export default function MediaGeneration() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [selectedCapability, setSelectedCapability] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch providers
  const { data: allProviders, isLoading } = trpc.aiProviders.getAll.useQuery();
  const { data: categories } = trpc.aiProviders.getCategories.useQuery();
  const { data: mcpProviders } = trpc.aiProviders.getMCPProviders.useQuery();

  // Generate mutation
  const generateMutation = trpc.aiProviders.generate.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success(`Generation started with ${data.provider}`);
      } else {
        toast.error(data.error || 'Generation failed');
      }
      setIsGenerating(false);
    },
    onError: (error) => {
      toast.error(error.message);
      setIsGenerating(false);
    }
  });

  // Filter providers by category
  const filteredProviders = allProviders?.filter(p => 
    selectedCategory === 'all' || p.categories.includes(selectedCategory as any)
  ) || [];

  // Get selected provider details
  const currentProvider = allProviders?.find(p => p.id === selectedProvider);

  const handleGenerate = () => {
    if (!selectedProvider || !selectedCapability || !prompt.trim()) {
      toast.error('Please select a provider, capability, and enter a prompt');
      return;
    }

    setIsGenerating(true);
    generateMutation.mutate({
      providerId: selectedProvider,
      capabilityId: selectedCapability,
      prompt: prompt.trim()
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-cyan-400">Media Generation</h1>
            <p className="text-zinc-400 mt-1">
              Generate voice, images, videos, and music using specialized AI providers
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-green-400 border-green-400">
              {mcpProviders?.length || 0} MCP Integrated
            </Badge>
            <Badge variant="outline" className="text-blue-400 border-blue-400">
              {allProviders?.filter(p => p.status === 'active').length || 0} Active Providers
            </Badge>
          </div>
        </div>

        {/* MiniMax Studio - Direct Generation */}
        <MiniMaxStudio />

        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="bg-zinc-800/50 border border-zinc-700">
            <TabsTrigger value="all" className="data-[state=active]:bg-cyan-600">
              All
            </TabsTrigger>
            {categories?.map(cat => (
              <TabsTrigger 
                key={cat.category} 
                value={cat.category}
                className="data-[state=active]:bg-cyan-600 flex items-center gap-2"
              >
                {categoryIcons[cat.category]}
                <span className="capitalize">{cat.category}</span>
                <Badge variant="secondary" className="ml-1 text-xs">
                  {cat.activeCount}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Provider Cards */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-semibold text-zinc-200">
              Available Providers
              <span className="text-zinc-500 font-normal ml-2">
                (Hover for details)
              </span>
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProviders.map(provider => (
                <HoverCard key={provider.id} openDelay={200} closeDelay={100}>
                  <HoverCardTrigger asChild>
                    <Card 
                      className={`cursor-pointer transition-all duration-200 hover:border-cyan-500/50 hover:shadow-lg hover:shadow-cyan-500/10 ${
                        selectedProvider === provider.id 
                          ? 'border-cyan-500 bg-cyan-500/10' 
                          : 'bg-zinc-900/50 border-zinc-700'
                      } ${provider.status !== 'active' ? 'opacity-60' : ''}`}
                      onClick={() => {
                        if (provider.status === 'active') {
                          setSelectedProvider(provider.id);
                          setSelectedCapability(provider.capabilities[0]?.id || null);
                        } else {
                          toast.info(`${provider.name} is coming soon!`);
                        }
                      }}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            {providerLogos[provider.logo] || <Sparkles className="h-8 w-8 text-zinc-400" />}
                            <div>
                              <CardTitle className="text-lg">{provider.name}</CardTitle>
                              <CardDescription className="text-xs mt-0.5">
                                {provider.tagline}
                              </CardDescription>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <Badge className={`${statusColors[provider.status]} text-xs`}>
                              {provider.status.replace('_', ' ')}
                            </Badge>
                            {provider.mcpServer && (
                              <Badge variant="outline" className="text-green-400 border-green-400 text-xs">
                                MCP
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-2">
                        <div className="flex items-center gap-4 text-xs text-zinc-400">
                          <div className="flex items-center gap-1">
                            <Clock className={`h-3 w-3 ${speedColors[provider.speedRating]}`} />
                            <span className="capitalize">{provider.speedRating}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Star className="h-3 w-3" />
                            <span className="capitalize">{provider.qualityTier}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            <span>{provider.priceRange}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-3">
                          {provider.categories.map(cat => (
                            <Badge 
                              key={cat} 
                              variant="secondary" 
                              className="text-xs bg-zinc-800"
                            >
                              {categoryIcons[cat]}
                              <span className="ml-1 capitalize">{cat}</span>
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </HoverCardTrigger>
                  
                  {/* Hover Card Content - Detailed Tooltip */}
                  <HoverCardContent 
                    className="w-96 bg-zinc-900 border-zinc-700 p-4"
                    side="right"
                    align="start"
                  >
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex items-start gap-3">
                        {providerLogos[provider.logo] || <Sparkles className="h-10 w-10 text-zinc-400" />}
                        <div className="flex-1">
                          <h3 className="font-bold text-lg text-zinc-100">{provider.name}</h3>
                          <p className="text-sm text-cyan-400">{provider.tagline}</p>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-sm text-zinc-300 leading-relaxed">
                        {provider.description}
                      </p>

                      {/* Best For */}
                      <div>
                        <h4 className="text-xs font-semibold text-green-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                          <Check className="h-3 w-3" /> Best For
                        </h4>
                        <ul className="space-y-1">
                          {provider.bestFor.map((item, i) => (
                            <li key={i} className="text-xs text-zinc-400 flex items-start gap-2">
                              <span className="text-green-400 mt-0.5">•</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Limitations */}
                      <div>
                        <h4 className="text-xs font-semibold text-yellow-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                          <Info className="h-3 w-3" /> Limitations
                        </h4>
                        <ul className="space-y-1">
                          {provider.limitations.map((item, i) => (
                            <li key={i} className="text-xs text-zinc-500 flex items-start gap-2">
                              <span className="text-yellow-400 mt-0.5">•</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Capabilities */}
                      <div>
                        <h4 className="text-xs font-semibold text-blue-400 uppercase tracking-wide mb-2">
                          Capabilities
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {provider.capabilities.map(cap => (
                            <Badge 
                              key={cap.id} 
                              variant="outline" 
                              className="text-xs border-blue-500/50 text-blue-300"
                            >
                              {cap.name}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {/* Stats Row */}
                      <div className="flex items-center justify-between pt-2 border-t border-zinc-700">
                        <div className="flex items-center gap-4">
                          <div className="text-center">
                            <div className={`text-sm font-bold ${speedColors[provider.speedRating]}`}>
                              {provider.speedRating.toUpperCase()}
                            </div>
                            <div className="text-xs text-zinc-500">Speed</div>
                          </div>
                          <div className="text-center">
                            <Badge className={`${qualityColors[provider.qualityTier]}`}>
                              {provider.qualityTier}
                            </Badge>
                            <div className="text-xs text-zinc-500 mt-1">Quality</div>
                          </div>
                        </div>
                        <a 
                          href={provider.website} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Learn more <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </HoverCardContent>
                </HoverCard>
              ))}
            </div>
          </div>

          {/* Generation Panel */}
          <div className="space-y-4">
            <Card className="bg-zinc-900/50 border-zinc-700 sticky top-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-cyan-400" />
                  Generate
                </CardTitle>
                <CardDescription>
                  {currentProvider 
                    ? `Using ${currentProvider.name}` 
                    : 'Select a provider to start'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Selected Provider Info */}
                {currentProvider && (
                  <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700">
                    <div className="flex items-center gap-2 mb-2">
                      {providerLogos[currentProvider.logo]}
                      <span className="font-medium">{currentProvider.name}</span>
                    </div>
                    
                    {/* Capability Selection */}
                    <div className="space-y-2">
                      <label className="text-xs text-zinc-400">Select Capability</label>
                      <div className="flex flex-wrap gap-1">
                        {currentProvider.capabilities.map(cap => (
                          <Button
                            key={cap.id}
                            variant={selectedCapability === cap.id ? "default" : "outline"}
                            size="sm"
                            className={`text-xs ${
                              selectedCapability === cap.id 
                                ? 'bg-cyan-600 hover:bg-cyan-700' 
                                : ''
                            }`}
                            onClick={() => setSelectedCapability(cap.id)}
                          >
                            {cap.name}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Prompt Input */}
                <div className="space-y-2">
                  <label className="text-sm text-zinc-400">Prompt</label>
                  <Textarea
                    placeholder={
                      currentProvider?.category === 'voice' 
                        ? "Enter the text you want to convert to speech..."
                        : currentProvider?.category === 'image'
                        ? "Describe the image you want to generate..."
                        : currentProvider?.category === 'video'
                        ? "Describe the video scene you want to create..."
                        : currentProvider?.category === 'music'
                        ? "Describe the music or song you want to generate..."
                        : "Enter your prompt..."
                    }
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="min-h-[120px] bg-zinc-800 border-zinc-700"
                    disabled={!currentProvider}
                  />
                </div>

                {/* Generate Button */}
                <Button
                  className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700"
                  disabled={!selectedProvider || !selectedCapability || !prompt.trim() || isGenerating}
                  onClick={handleGenerate}
                >
                  {isGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generate
                    </>
                  )}
                </Button>

                {/* MCP Note */}
                {currentProvider?.mcpServer && (
                  <p className="text-xs text-green-400 text-center">
                    ✓ MCP integrated - No API key required
                  </p>
                )}
                {currentProvider?.requiresApiKey && !currentProvider?.mcpServer && (
                  <p className="text-xs text-yellow-400 text-center">
                    ⚠ Requires API key in Settings
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card className="bg-zinc-900/50 border-zinc-700">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Provider Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-2 rounded bg-zinc-800/50">
                    <div className="text-2xl font-bold text-cyan-400">
                      {allProviders?.length || 0}
                    </div>
                    <div className="text-xs text-zinc-500">Total Providers</div>
                  </div>
                  <div className="p-2 rounded bg-zinc-800/50">
                    <div className="text-2xl font-bold text-green-400">
                      {mcpProviders?.length || 0}
                    </div>
                    <div className="text-xs text-zinc-500">MCP Ready</div>
                  </div>
                  <div className="p-2 rounded bg-zinc-800/50">
                    <div className="text-2xl font-bold text-purple-400">
                      {allProviders?.reduce((acc, p) => acc + p.capabilities.length, 0) || 0}
                    </div>
                    <div className="text-xs text-zinc-500">Capabilities</div>
                  </div>
                  <div className="p-2 rounded bg-zinc-800/50">
                    <div className="text-2xl font-bold text-yellow-400">
                      {categories?.length || 0}
                    </div>
                    <div className="text-xs text-zinc-500">Categories</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
