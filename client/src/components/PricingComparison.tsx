import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  DollarSign, 
  Zap, 
  Brain, 
  TrendingDown,
  Sparkles,
  Info,
  ArrowUpDown,
  Check
} from "lucide-react";

interface PricingComparisonProps {
  onSelectProvider?: (providerId: string) => void;
  selectedProvider?: string;
  showSelectButton?: boolean;
}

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

export function PricingComparison({ 
  onSelectProvider, 
  selectedProvider,
  showSelectButton = false 
}: PricingComparisonProps) {
  const [sortBy, setSortBy] = useState<"price" | "speed" | "context">("price");
  const { data: providers } = trpc.council.getAllLLMProviders.useQuery();
  const { data: pricingData } = trpc.council.getPricingComparison.useQuery();

  if (!providers || !pricingData) {
    return (
      <Card className="glass-card">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-muted/20 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const sortedData = [...pricingData].sort((a, b) => {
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

  const formatContext = (tokens: number) => {
    if (tokens >= 1000000) return `${(tokens / 1000000).toFixed(1)}M`;
    return `${(tokens / 1000).toFixed(0)}K`;
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              LLM Pricing Comparison
            </CardTitle>
            <CardDescription>
              Compare costs across all available providers
            </CardDescription>
          </div>
          <div className="flex gap-2">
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
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="table" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="table">Table View</TabsTrigger>
            <TabsTrigger value="cards">Card View</TabsTrigger>
          </TabsList>
          
          <TabsContent value="table">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2">Provider</th>
                    <th className="text-right py-3 px-2">Input/1M</th>
                    <th className="text-right py-3 px-2">Output/1M</th>
                    <th className="text-center py-3 px-2">Speed</th>
                    <th className="text-center py-3 px-2">Context</th>
                    <th className="text-right py-3 px-2">vs GPT-4o</th>
                    {showSelectButton && <th className="text-center py-3 px-2">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {sortedData.map((item, index) => {
                    const provider = providers.find(p => p.id === item.providerId);
                    const isSelected = selectedProvider === item.providerId;
                    const isFree = item.inputPer1M === 0 && item.outputPer1M === 0;
                    
                    return (
                      <tr 
                        key={item.providerId}
                        className={`border-b border-border/50 hover:bg-muted/20 transition-colors ${
                          isSelected ? "bg-primary/10" : ""
                        }`}
                      >
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{provider?.icon}</span>
                            <div>
                              <div className="font-medium flex items-center gap-2">
                                {item.name}
                                {provider?.isBuiltIn && (
                                  <Badge variant="outline" className="text-xs text-green-400 border-green-500/30">
                                    Built-in
                                  </Badge>
                                )}
                                {index === 0 && !isFree && (
                                  <Badge className="text-xs bg-amber-500/20 text-amber-400">
                                    Best Value
                                  </Badge>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground">{item.company}</div>
                            </div>
                          </div>
                        </td>
                        <td className="text-right py-3 px-2 font-mono">
                          {isFree ? (
                            <span className="text-green-400">FREE</span>
                          ) : (
                            `$${item.inputPer1M.toFixed(2)}`
                          )}
                        </td>
                        <td className="text-right py-3 px-2 font-mono">
                          {isFree ? (
                            <span className="text-green-400">FREE</span>
                          ) : (
                            `$${item.outputPer1M.toFixed(2)}`
                          )}
                        </td>
                        <td className="text-center py-3 px-2">
                          <Badge className={SPEED_COLORS[item.speed]}>
                            {item.speed}
                          </Badge>
                        </td>
                        <td className="text-center py-3 px-2 font-mono">
                          {formatContext(item.contextWindow)}
                        </td>
                        <td className="text-right py-3 px-2">
                          {isFree ? (
                            <span className="text-green-400 font-medium">100% cheaper</span>
                          ) : item.savings.includes("cheaper") ? (
                            <span className="text-green-400">{item.savings}</span>
                          ) : (
                            <span className="text-red-400">{item.savings}</span>
                          )}
                        </td>
                        {showSelectButton && (
                          <td className="text-center py-3 px-2">
                            <Button
                              variant={isSelected ? "default" : "outline"}
                              size="sm"
                              onClick={() => onSelectProvider?.(item.providerId)}
                            >
                              {isSelected ? (
                                <>
                                  <Check className="w-4 h-4 mr-1" />
                                  Selected
                                </>
                              ) : (
                                "Select"
                              )}
                            </Button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </TabsContent>
          
          <TabsContent value="cards">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedData.map((item, index) => {
                const provider = providers.find(p => p.id === item.providerId);
                const isSelected = selectedProvider === item.providerId;
                const isFree = item.inputPer1M === 0 && item.outputPer1M === 0;
                
                return (
                  <Card 
                    key={item.providerId}
                    className={`relative overflow-hidden transition-all hover:border-primary/50 ${
                      isSelected ? "border-primary bg-primary/5" : ""
                    } ${provider?.isBuiltIn ? "border-green-500/30" : ""}`}
                  >
                    {provider?.isBuiltIn && (
                      <div className="absolute top-0 right-0 px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-bl">
                        Built-in
                      </div>
                    )}
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3 mb-3">
                        <span className="text-2xl">{provider?.icon}</span>
                        <div className="flex-1">
                          <h4 className="font-semibold">{item.name}</h4>
                          <p className="text-xs text-muted-foreground">{item.company}</p>
                        </div>
                        <Badge className={COST_COLORS[item.costTier]}>
                          {item.costTier}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2 mb-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Input</span>
                          <span className="font-mono">
                            {isFree ? <span className="text-green-400">FREE</span> : `$${item.inputPer1M.toFixed(2)}/1M`}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Output</span>
                          <span className="font-mono">
                            {isFree ? <span className="text-green-400">FREE</span> : `$${item.outputPer1M.toFixed(2)}/1M`}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Context</span>
                          <span className="font-mono">{formatContext(item.contextWindow)}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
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
                      
                      {showSelectButton && (
                        <Button
                          variant={isSelected ? "default" : "outline"}
                          size="sm"
                          className="w-full mt-3"
                          onClick={() => onSelectProvider?.(item.providerId)}
                        >
                          {isSelected ? (
                            <>
                              <Check className="w-4 h-4 mr-1" />
                              Selected
                            </>
                          ) : (
                            "Select Provider"
                          )}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
        
        {/* Summary Stats */}
        <div className="mt-6 p-4 rounded-lg bg-muted/20 border border-border">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-green-400">
                {sortedData.filter(p => p.inputPer1M === 0).length}
              </div>
              <div className="text-xs text-muted-foreground">Free Providers</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-primary">
                {sortedData.length}
              </div>
              <div className="text-xs text-muted-foreground">Total Available</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-400">
                ${sortedData.filter(p => p.avgPer1M > 0).reduce((min, p) => Math.min(min, p.avgPer1M), Infinity).toFixed(2)}
              </div>
              <div className="text-xs text-muted-foreground">Lowest Paid Avg/1M</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-400">
                {formatContext(Math.max(...sortedData.map(p => p.contextWindow)))}
              </div>
              <div className="text-xs text-muted-foreground">Max Context</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default PricingComparison;
