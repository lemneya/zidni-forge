import { useState, useMemo } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  DollarSign, 
  Zap, 
  Brain, 
  TrendingDown,
  ArrowLeft,
  Calculator,
  Info,
  Check,
  X,
  Sparkles,
  Crown,
  Rocket,
  Shield
} from "lucide-react";

const SPEED_COLORS: Record<string, string> = {
  instant: "text-green-400 bg-green-500/20",
  fast: "text-emerald-400 bg-emerald-500/20",
  medium: "text-amber-400 bg-amber-500/20",
  slow: "text-red-400 bg-red-500/20"
};

const COST_COLORS: Record<string, string> = {
  free: "text-green-400 bg-green-500/20 border-green-500/30",
  low: "text-emerald-400 bg-emerald-500/20 border-emerald-500/30",
  medium: "text-amber-400 bg-amber-500/20 border-amber-500/30",
  high: "text-red-400 bg-red-500/20 border-red-500/30"
};

export default function Pricing() {
  const { user, loading: authLoading } = useAuth();
  const [sortBy, setSortBy] = useState<"price" | "speed" | "context">("price");
  const [filterCost, setFilterCost] = useState<string>("all");
  const [inputTokens, setInputTokens] = useState(10000);
  const [outputTokens, setOutputTokens] = useState(5000);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  
  const { data: providers } = trpc.council.getAllLLMProviders.useQuery();
  const { data: pricingData } = trpc.council.getPricingComparison.useQuery();

  const filteredAndSortedData = useMemo(() => {
    if (!pricingData) return [];
    
    let filtered = [...pricingData];
    
    // Apply cost filter
    if (filterCost !== "all") {
      filtered = filtered.filter(p => p.costTier === filterCost);
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "price":
          return a.avgPer1M - b.avgPer1M;
        case "speed":
          const speedOrder = { instant: 0, fast: 1, medium: 2, slow: 3 };
          return (speedOrder[a.speed as keyof typeof speedOrder] || 2) - 
                 (speedOrder[b.speed as keyof typeof speedOrder] || 2);
        case "context":
          return b.contextWindow - a.contextWindow;
        default:
          return 0;
      }
    });
    
    return filtered;
  }, [pricingData, sortBy, filterCost]);

  const calculateCost = (inputPer1M: number, outputPer1M: number) => {
    const inputCost = (inputTokens / 1_000_000) * inputPer1M;
    const outputCost = (outputTokens / 1_000_000) * outputPer1M;
    const total = inputCost + outputCost;
    return total === 0 ? "FREE" : total < 0.001 ? "<$0.001" : `$${total.toFixed(4)}`;
  };

  const formatContext = (tokens: number) => {
    if (tokens >= 1000000) return `${(tokens / 1000000).toFixed(1)}M`;
    return `${(tokens / 1000).toFixed(0)}K`;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-primary" />
              <span className="font-bold text-xl">LLM Pricing</span>
            </div>
          </div>
          {user ? (
            <Link href="/dashboard">
              <Button>Go to Dashboard</Button>
            </Link>
          ) : (
            <Link href="/dashboard">
              <Button>Get Started</Button>
            </Link>
          )}
        </div>
      </header>

      <main className="container py-8 space-y-8">
        {/* Hero Section */}
        <div className="text-center space-y-4">
          <Badge className="bg-primary/20 text-primary border-primary/30">
            <Sparkles className="w-3 h-3 mr-1" />
            16 AI Providers Available
          </Badge>
          <h1 className="text-4xl font-bold">
            Compare <span className="text-primary">LLM Pricing</span>
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Choose the right AI model for your needs. Compare pricing, speed, and capabilities 
            across all supported providers. Manus built-in models are always free.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-green-400">3</div>
              <div className="text-sm text-muted-foreground">Free Providers</div>
              <div className="text-xs text-green-400 mt-1">Manus Built-in</div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-primary">16</div>
              <div className="text-sm text-muted-foreground">Total Providers</div>
              <div className="text-xs text-muted-foreground mt-1">All major vendors</div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-amber-400">$0.075</div>
              <div className="text-sm text-muted-foreground">Lowest Paid/1M</div>
              <div className="text-xs text-muted-foreground mt-1">Gemini Flash</div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-purple-400">2M</div>
              <div className="text-sm text-muted-foreground">Max Context</div>
              <div className="text-xs text-muted-foreground mt-1">Gemini Pro</div>
            </CardContent>
          </Card>
        </div>

        {/* Cost Calculator */}
        <Card className="glass-card border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" />
              Cost Calculator
            </CardTitle>
            <CardDescription>
              Estimate your costs based on expected token usage
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <Label>Input Tokens</Label>
                    <span className="text-sm text-muted-foreground">{inputTokens.toLocaleString()}</span>
                  </div>
                  <Slider
                    value={[inputTokens]}
                    onValueChange={([v]) => setInputTokens(v)}
                    min={100}
                    max={100000}
                    step={100}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>100</span>
                    <span>100K</span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <Label>Output Tokens</Label>
                    <span className="text-sm text-muted-foreground">{outputTokens.toLocaleString()}</span>
                  </div>
                  <Slider
                    value={[outputTokens]}
                    onValueChange={([v]) => setOutputTokens(v)}
                    min={100}
                    max={50000}
                    step={100}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>100</span>
                    <span>50K</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-muted/20 rounded-lg p-4 space-y-3">
                <h4 className="font-medium text-sm">Estimated Costs</h4>
                <div className="space-y-2">
                  {filteredAndSortedData.slice(0, 5).map(item => {
                    const provider = providers?.find(p => p.id === item.providerId);
                    return (
                      <div key={item.providerId} className="flex justify-between items-center text-sm">
                        <span className="flex items-center gap-2">
                          <span>{provider?.icon}</span>
                          <span className="truncate max-w-[120px]">{item.name}</span>
                        </span>
                        <span className={`font-mono ${item.avgPer1M === 0 ? "text-green-400" : ""}`}>
                          {calculateCost(item.inputPer1M, item.outputPer1M)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filters and Sorting */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Filter by cost:</span>
            <div className="flex gap-1">
              {["all", "free", "low", "medium", "high"].map(tier => (
                <Button
                  key={tier}
                  variant={filterCost === tier ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterCost(tier)}
                  className="capitalize"
                >
                  {tier}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Sort by:</span>
            <div className="flex gap-1">
              <Button
                variant={sortBy === "price" ? "default" : "outline"}
                size="sm"
                onClick={() => setSortBy("price")}
              >
                <TrendingDown className="w-4 h-4 mr-1" />
                Price
              </Button>
              <Button
                variant={sortBy === "speed" ? "default" : "outline"}
                size="sm"
                onClick={() => setSortBy("speed")}
              >
                <Zap className="w-4 h-4 mr-1" />
                Speed
              </Button>
              <Button
                variant={sortBy === "context" ? "default" : "outline"}
                size="sm"
                onClick={() => setSortBy("context")}
              >
                <Brain className="w-4 h-4 mr-1" />
                Context
              </Button>
            </div>
          </div>
        </div>

        {/* Provider Comparison Table */}
        <Tabs defaultValue="table" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-4">
            <TabsTrigger value="table">Table View</TabsTrigger>
            <TabsTrigger value="cards">Card View</TabsTrigger>
          </TabsList>
          
          <TabsContent value="table">
            <Card className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left py-4 px-4">Provider</th>
                      <th className="text-right py-4 px-4">Input/1M</th>
                      <th className="text-right py-4 px-4">Output/1M</th>
                      <th className="text-center py-4 px-4">Speed</th>
                      <th className="text-center py-4 px-4">Context</th>
                      <th className="text-right py-4 px-4">Est. Cost</th>
                      <th className="text-right py-4 px-4">vs GPT-4o</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSortedData.map((item, index) => {
                      const provider = providers?.find(p => p.id === item.providerId);
                      const isFree = item.inputPer1M === 0 && item.outputPer1M === 0;
                      const isSelected = selectedProvider === item.providerId;
                      
                      return (
                        <tr 
                          key={item.providerId}
                          className={`border-b border-border/50 hover:bg-muted/20 transition-colors cursor-pointer ${
                            isSelected ? "bg-primary/10" : ""
                          }`}
                          onClick={() => setSelectedProvider(isSelected ? null : item.providerId)}
                        >
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-3">
                              <span className="text-xl">{provider?.icon}</span>
                              <div>
                                <div className="font-medium flex items-center gap-2">
                                  {item.name}
                                  {provider?.isBuiltIn && (
                                    <Badge variant="outline" className="text-xs text-green-400 border-green-500/30">
                                      Built-in
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-xs text-muted-foreground">{item.company}</div>
                              </div>
                            </div>
                          </td>
                          <td className="text-right py-4 px-4 font-mono">
                            {isFree ? (
                              <span className="text-green-400 font-semibold">FREE</span>
                            ) : (
                              `$${item.inputPer1M.toFixed(2)}`
                            )}
                          </td>
                          <td className="text-right py-4 px-4 font-mono">
                            {isFree ? (
                              <span className="text-green-400 font-semibold">FREE</span>
                            ) : (
                              `$${item.outputPer1M.toFixed(2)}`
                            )}
                          </td>
                          <td className="text-center py-4 px-4">
                            <Badge className={SPEED_COLORS[item.speed]}>
                              {item.speed}
                            </Badge>
                          </td>
                          <td className="text-center py-4 px-4 font-mono">
                            {formatContext(item.contextWindow)}
                          </td>
                          <td className="text-right py-4 px-4 font-mono">
                            <span className={isFree ? "text-green-400 font-semibold" : ""}>
                              {calculateCost(item.inputPer1M, item.outputPer1M)}
                            </span>
                          </td>
                          <td className="text-right py-4 px-4">
                            {isFree ? (
                              <span className="text-green-400 font-medium">100% cheaper</span>
                            ) : item.savings.includes("cheaper") ? (
                              <span className="text-green-400">{item.savings}</span>
                            ) : (
                              <span className="text-red-400">{item.savings}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>
          
          <TabsContent value="cards">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAndSortedData.map((item) => {
                const provider = providers?.find(p => p.id === item.providerId);
                const isFree = item.inputPer1M === 0 && item.outputPer1M === 0;
                const isSelected = selectedProvider === item.providerId;
                
                return (
                  <Card 
                    key={item.providerId}
                    className={`relative overflow-hidden transition-all cursor-pointer hover:border-primary/50 ${
                      isSelected ? "border-primary bg-primary/5" : ""
                    } ${provider?.isBuiltIn ? "border-green-500/30" : ""}`}
                    onClick={() => setSelectedProvider(isSelected ? null : item.providerId)}
                  >
                    {provider?.isBuiltIn && (
                      <div className="absolute top-0 right-0 px-3 py-1 bg-green-500/20 text-green-400 text-xs rounded-bl-lg">
                        <Shield className="w-3 h-3 inline mr-1" />
                        Built-in
                      </div>
                    )}
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3 mb-4">
                        <span className="text-3xl">{provider?.icon}</span>
                        <div className="flex-1">
                          <h4 className="font-semibold text-lg">{item.name}</h4>
                          <p className="text-sm text-muted-foreground">{item.company}</p>
                        </div>
                        <Badge className={COST_COLORS[item.costTier]}>
                          {item.costTier}
                        </Badge>
                      </div>
                      
                      <div className="space-y-3 mb-4">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Input</span>
                          <span className="font-mono font-medium">
                            {isFree ? <span className="text-green-400">FREE</span> : `$${item.inputPer1M.toFixed(2)}/1M`}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Output</span>
                          <span className="font-mono font-medium">
                            {isFree ? <span className="text-green-400">FREE</span> : `$${item.outputPer1M.toFixed(2)}/1M`}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Context Window</span>
                          <span className="font-mono font-medium">{formatContext(item.contextWindow)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Est. Cost</span>
                          <span className={`font-mono font-medium ${isFree ? "text-green-400" : ""}`}>
                            {calculateCost(item.inputPer1M, item.outputPer1M)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between pt-3 border-t border-border">
                        <Badge className={SPEED_COLORS[item.speed]}>
                          <Zap className="w-3 h-3 mr-1" />
                          {item.speed}
                        </Badge>
                        <span className={`text-sm font-medium ${
                          item.savings.includes("cheaper") ? "text-green-400" : "text-red-400"
                        }`}>
                          {isFree ? "100% cheaper" : item.savings}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* Recommendation Section */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="glass-card border-green-500/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-400">
                <Rocket className="w-5 h-5" />
                Best for Getting Started
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">🔥</span>
                <div>
                  <div className="font-semibold">Manus Pro</div>
                  <div className="text-sm text-muted-foreground">Built-in, Free</div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                No API keys required. Excellent for complex reasoning, coding, and multi-step tasks. 
                Perfect for learning and prototyping.
              </p>
            </CardContent>
          </Card>
          
          <Card className="glass-card border-purple-500/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-400">
                <TrendingDown className="w-5 h-5" />
                Best Value
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">🔮</span>
                <div>
                  <div className="font-semibold">GLM-4</div>
                  <div className="text-sm text-muted-foreground">$1.00/1M tokens</div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Exceptional reasoning and coding at competitive pricing. 
                Great for production workloads with budget constraints.
              </p>
            </CardContent>
          </Card>
          
          <Card className="glass-card border-amber-500/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-400">
                <Crown className="w-5 h-5" />
                Premium Choice
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">🎭</span>
                <div>
                  <div className="font-semibold">Claude 3 Opus</div>
                  <div className="text-sm text-muted-foreground">$15.00 input / $75.00 output</div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Most capable for nuanced analysis and careful reasoning. 
                Best for critical applications requiring highest quality.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <Card className="glass-card bg-gradient-to-r from-primary/10 to-purple-500/10 border-primary/30">
          <CardContent className="p-8 text-center">
            <h3 className="text-2xl font-bold mb-2">Ready to Start Building?</h3>
            <p className="text-muted-foreground mb-6">
              Try Zidni Forge with Manus built-in models for free. No credit card required.
            </p>
            <div className="flex justify-center gap-4">
              <Link href="/dashboard">
                <Button size="lg">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Open Dashboard
                </Button>
              </Link>
              <Link href="/generate">
                <Button size="lg" variant="outline">
                  Start Generating
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
