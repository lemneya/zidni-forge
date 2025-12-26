import { useState, useMemo } from 'react';
import { Link } from 'wouter';
import { 
  ArrowLeft, 
  Check, 
  X, 
  Filter, 
  ArrowUpDown,
  Zap,
  Shield,
  Brain,
  Users,
  Terminal,
  Mic,
  Trophy,
  Globe,
  Database,
  Code,
  GitBranch,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Star,
  DollarSign,
  Sparkles,
  Scale,
  HelpCircle,
  Calculator
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { 
  platforms, 
  useCases, 
  getPlatformById, 
  comparePlatforms,
  getRecommendation,
  calculateMonthlyCost,
  type Platform 
} from '@/services/competitorComparisonService';

// Feature icons mapping
const featureIcons: Record<string, React.ReactNode> = {
  multiLlm: <Brain className="h-4 w-4" />,
  constitutionalAi: <Shield className="h-4 w-4" />,
  learningSystem: <Sparkles className="h-4 w-4" />,
  multiAgent: <Users className="h-4 w-4" />,
  codeSandbox: <Terminal className="h-4 w-4" />,
  voiceCommands: <Mic className="h-4 w-4" />,
  agentScoring: <Trophy className="h-4 w-4" />,
  hosting: <Globe className="h-4 w-4" />,
  database: <Database className="h-4 w-4" />,
  codeCompletion: <Code className="h-4 w-4" />,
  codeReview: <Scale className="h-4 w-4" />,
  gitIntegration: <GitBranch className="h-4 w-4" />,
};

// Feature labels
const featureLabels: Record<string, string> = {
  multiLlm: 'Multi-LLM Support',
  constitutionalAi: 'Constitutional AI',
  learningSystem: 'Learning System',
  multiAgent: 'Multi-Agent',
  codeSandbox: 'Code Sandbox',
  voiceCommands: 'Voice Commands',
  agentScoring: 'Agent Scoring',
  hosting: 'Hosting Included',
  database: 'Database',
  codeCompletion: 'Code Completion',
  codeReview: 'Code Review',
  gitIntegration: 'Git Integration',
  teamCollaboration: 'Team Collaboration',
  customDomains: 'Custom Domains',
  figmaImport: 'Figma Import',
};

// Category colors
const categoryColors: Record<string, string> = {
  'ide-assistant': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  'app-builder': 'bg-green-500/10 text-green-500 border-green-500/20',
  'autonomous-agent': 'bg-purple-500/10 text-purple-500 border-purple-500/20',
};

const categoryLabels: Record<string, string> = {
  'ide-assistant': 'IDE Assistant',
  'app-builder': 'App Builder',
  'autonomous-agent': 'Autonomous Agent',
};

export default function Compare() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'features'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [expandedPlatform, setExpandedPlatform] = useState<string | null>(null);
  
  // Side-by-side comparison state
  const [comparePlatform1, setComparePlatform1] = useState<string>('zidni-forge');
  const [comparePlatform2, setComparePlatform2] = useState<string>('github-copilot');
  
  // Use case matcher state
  const [matcherAnswers, setMatcherAnswers] = useState({
    primaryUse: '',
    budget: '' as 'free' | 'low' | 'medium' | 'high' | '',
    teamSize: '' as 'solo' | 'small' | 'large' | '',
    codeQuality: '' as 'fast' | 'balanced' | 'strict' | '',
    existingCodebase: false,
  });
  const [showRecommendation, setShowRecommendation] = useState(false);
  
  // Pricing calculator state
  const [calcPlatform, setCalcPlatform] = useState('zidni-forge');
  const [calcUsers, setCalcUsers] = useState(1);
  const [calcTier, setCalcTier] = useState<'free' | 'pro' | 'team'>('pro');

  // Filter and sort platforms
  const filteredPlatforms = useMemo(() => {
    let result = [...platforms];
    
    // Filter by category
    if (selectedCategories.length > 0) {
      result = result.filter(p => selectedCategories.includes(p.category));
    }
    
    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'price') {
        const priceA = typeof a.pricing.pro.price === 'number' ? a.pricing.pro.price : 999;
        const priceB = typeof b.pricing.pro.price === 'number' ? b.pricing.pro.price : 999;
        comparison = priceA - priceB;
      } else if (sortBy === 'features') {
        const countFeatures = (p: Platform) => 
          Object.values(p.features).filter(f => f.supported).length;
        comparison = countFeatures(b) - countFeatures(a);
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    
    return result;
  }, [selectedCategories, sortBy, sortOrder]);

  // Get comparison data
  const comparisonData = useMemo(() => {
    return comparePlatforms(comparePlatform1, comparePlatform2);
  }, [comparePlatform1, comparePlatform2]);

  // Get recommendation
  const recommendation = useMemo(() => {
    if (!matcherAnswers.primaryUse || !matcherAnswers.budget || !matcherAnswers.codeQuality) {
      return null;
    }
    return getRecommendation(matcherAnswers as Parameters<typeof getRecommendation>[0]);
  }, [matcherAnswers]);

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const formatPrice = (price: number | string): string => {
    if (typeof price === 'string') return price;
    if (price === 0) return 'Free';
    return `$${price}/mo`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold">AI Code Tools Comparison</h1>
                <p className="text-muted-foreground text-sm">
                  Honest, data-backed comparison of {platforms.length} platforms
                </p>
              </div>
            </div>
            <Badge variant="outline" className="gap-1">
              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
              Updated Dec 2024
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
            <TabsTrigger value="overview" className="gap-2">
              <Zap className="h-4 w-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="compare" className="gap-2">
              <Scale className="h-4 w-4" />
              <span className="hidden sm:inline">Compare</span>
            </TabsTrigger>
            <TabsTrigger value="matcher" className="gap-2">
              <HelpCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Find Best</span>
            </TabsTrigger>
            <TabsTrigger value="pricing" className="gap-2">
              <Calculator className="h-4 w-4" />
              <span className="hidden sm:inline">Pricing</span>
            </TabsTrigger>
            <TabsTrigger value="features" className="gap-2">
              <Filter className="h-4 w-4" />
              <span className="hidden sm:inline">Features</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Filters */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Filter:</span>
                  </div>
                  {Object.entries(categoryLabels).map(([key, label]) => (
                    <Button
                      key={key}
                      variant={selectedCategories.includes(key) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleCategory(key)}
                      className="gap-2"
                    >
                      {label}
                    </Button>
                  ))}
                  <div className="ml-auto flex items-center gap-2">
                    <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                      <SelectTrigger className="w-[140px]">
                        <ArrowUpDown className="h-4 w-4 mr-2" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="name">Name</SelectItem>
                        <SelectItem value="price">Price</SelectItem>
                        <SelectItem value="features">Features</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                    >
                      {sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Platform Cards */}
            <div className="grid gap-4">
              {filteredPlatforms.map((platform) => (
                <Card 
                  key={platform.id} 
                  className={`transition-all ${platform.id === 'zidni-forge' ? 'ring-2 ring-primary' : ''}`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{platform.logo}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-xl">{platform.name}</CardTitle>
                            {platform.id === 'zidni-forge' && (
                              <Badge className="bg-primary">Our Pick</Badge>
                            )}
                          </div>
                          <CardDescription>{platform.tagline}</CardDescription>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className={categoryColors[platform.category]}>
                          {categoryLabels[platform.category]}
                        </Badge>
                        <div className="mt-2 text-2xl font-bold">
                          {formatPrice(platform.pricing.pro.price)}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-4">{platform.description}</p>
                    
                    {/* Quick Features */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {Object.entries(platform.features).slice(0, 8).map(([key, value]) => (
                        <Badge 
                          key={key} 
                          variant={value.supported ? 'secondary' : 'outline'}
                          className={!value.supported ? 'opacity-50' : ''}
                        >
                          {value.supported ? <Check className="h-3 w-3 mr-1" /> : <X className="h-3 w-3 mr-1" />}
                          {featureLabels[key] || key}
                        </Badge>
                      ))}
                    </div>

                    {/* Expand/Collapse */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedPlatform(expandedPlatform === platform.id ? null : platform.id)}
                      className="w-full"
                    >
                      {expandedPlatform === platform.id ? (
                        <>
                          <ChevronUp className="h-4 w-4 mr-2" />
                          Show Less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4 mr-2" />
                          Show Details
                        </>
                      )}
                    </Button>

                    {/* Expanded Content */}
                    {expandedPlatform === platform.id && (
                      <div className="mt-4 pt-4 border-t space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          {/* Pros */}
                          <div>
                            <h4 className="font-semibold text-green-500 mb-2 flex items-center gap-2">
                              <Check className="h-4 w-4" /> Strengths
                            </h4>
                            <ul className="space-y-1">
                              {platform.pros.map((pro, i) => (
                                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                                  <Check className="h-3 w-3 mt-1 text-green-500 shrink-0" />
                                  {pro}
                                </li>
                              ))}
                            </ul>
                          </div>
                          
                          {/* Cons */}
                          <div>
                            <h4 className="font-semibold text-red-500 mb-2 flex items-center gap-2">
                              <X className="h-4 w-4" /> Limitations
                            </h4>
                            <ul className="space-y-1">
                              {platform.cons.map((con, i) => (
                                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                                  <X className="h-3 w-3 mt-1 text-red-500 shrink-0" />
                                  {con}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Best For */}
                        <div>
                          <h4 className="font-semibold mb-2">Best For</h4>
                          <div className="flex flex-wrap gap-2">
                            {platform.bestFor.map((use, i) => (
                              <Badge key={i} variant="secondary">{use}</Badge>
                            ))}
                          </div>
                        </div>

                        {/* Unique Features */}
                        {platform.uniqueFeatures.length > 0 && (
                          <div>
                            <h4 className="font-semibold mb-2 flex items-center gap-2">
                              <Sparkles className="h-4 w-4 text-yellow-500" />
                              Unique Features
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {platform.uniqueFeatures.map((feature, i) => (
                                <Badge key={i} variant="outline" className="border-yellow-500/50 text-yellow-600">
                                  {feature}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <Button variant="outline" className="gap-2" asChild>
                          <a href={platform.website} target="_blank" rel="noopener noreferrer">
                            Visit {platform.name}
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Side-by-Side Compare Tab */}
          <TabsContent value="compare" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Side-by-Side Comparison</CardTitle>
                <CardDescription>Select two platforms to compare features directly</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <Label className="mb-2 block">Platform 1</Label>
                    <Select value={comparePlatform1} onValueChange={setComparePlatform1}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {platforms.map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.logo} {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2 block">Platform 2</Label>
                    <Select value={comparePlatform2} onValueChange={setComparePlatform2}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {platforms.map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.logo} {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {comparisonData && (
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                      <div className="font-semibold">Feature</div>
                      <div className="text-center">
                        <span className="text-2xl">{comparisonData.platform1.logo}</span>
                        <div className="font-semibold">{comparisonData.platform1.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {formatPrice(comparisonData.platform1.pricing.pro.price)}
                        </div>
                      </div>
                      <div className="text-center">
                        <span className="text-2xl">{comparisonData.platform2.logo}</span>
                        <div className="font-semibold">{comparisonData.platform2.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {formatPrice(comparisonData.platform2.pricing.pro.price)}
                        </div>
                      </div>
                    </div>

                    {/* Feature Rows */}
                    {comparisonData.featureComparison.map((row, i) => (
                      <div 
                        key={i} 
                        className={`grid grid-cols-3 gap-4 p-3 rounded-lg ${
                          row.winner === comparisonData.platform1.id 
                            ? 'bg-green-500/5' 
                            : row.winner === comparisonData.platform2.id 
                              ? 'bg-blue-500/5' 
                              : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {featureIcons[row.feature.toLowerCase().replace(/ /g, '')] || <Code className="h-4 w-4" />}
                          <span className="text-sm">{row.feature}</span>
                        </div>
                        <div className={`text-center text-sm ${
                          row.winner === comparisonData.platform1.id ? 'font-semibold text-green-600' : ''
                        }`}>
                          {row.platform1Value === 'No' ? (
                            <X className="h-4 w-4 mx-auto text-muted-foreground" />
                          ) : row.platform1Value === 'Yes' ? (
                            <Check className="h-4 w-4 mx-auto text-green-500" />
                          ) : (
                            row.platform1Value
                          )}
                        </div>
                        <div className={`text-center text-sm ${
                          row.winner === comparisonData.platform2.id ? 'font-semibold text-blue-600' : ''
                        }`}>
                          {row.platform2Value === 'No' ? (
                            <X className="h-4 w-4 mx-auto text-muted-foreground" />
                          ) : row.platform2Value === 'Yes' ? (
                            <Check className="h-4 w-4 mx-auto text-green-500" />
                          ) : (
                            row.platform2Value
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Summary */}
                    <div className="grid md:grid-cols-2 gap-4 pt-4 border-t">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg flex items-center gap-2">
                            {comparisonData.platform1.logo} {comparisonData.platform1.name}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <div className="text-sm text-green-600">
                              <strong>Best for:</strong> {comparisonData.platform1.bestFor.slice(0, 2).join(', ')}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              <strong>Unique:</strong> {comparisonData.platform1.uniqueFeatures.slice(0, 2).join(', ')}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg flex items-center gap-2">
                            {comparisonData.platform2.logo} {comparisonData.platform2.name}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <div className="text-sm text-green-600">
                              <strong>Best for:</strong> {comparisonData.platform2.bestFor.slice(0, 2).join(', ')}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              <strong>Unique:</strong> {comparisonData.platform2.uniqueFeatures.slice(0, 2).join(', ')}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Use Case Matcher Tab */}
          <TabsContent value="matcher" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Find Your Perfect Tool</CardTitle>
                <CardDescription>Answer a few questions to get a personalized recommendation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Question 1: Primary Use */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold">What's your primary use case?</Label>
                  <RadioGroup 
                    value={matcherAnswers.primaryUse} 
                    onValueChange={(v) => setMatcherAnswers(prev => ({ ...prev, primaryUse: v }))}
                  >
                    <div className="grid md:grid-cols-2 gap-3">
                      {[
                        { value: 'completion', label: 'Quick code completion while coding' },
                        { value: 'prototype', label: 'Rapid prototyping and demos' },
                        { value: 'production', label: 'Production-ready applications' },
                        { value: 'refactor', label: 'Refactoring existing codebase' },
                        { value: 'experiment', label: 'Experimenting with different AI models' },
                        { value: 'team', label: 'Team development with standards' },
                      ].map(option => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <RadioGroupItem value={option.value} id={option.value} />
                          <Label htmlFor={option.value} className="cursor-pointer">{option.label}</Label>
                        </div>
                      ))}
                    </div>
                  </RadioGroup>
                </div>

                {/* Question 2: Budget */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold">What's your budget?</Label>
                  <RadioGroup 
                    value={matcherAnswers.budget} 
                    onValueChange={(v) => setMatcherAnswers(prev => ({ ...prev, budget: v as typeof matcherAnswers.budget }))}
                  >
                    <div className="grid md:grid-cols-4 gap-3">
                      {[
                        { value: 'free', label: 'Free only' },
                        { value: 'low', label: 'Up to $20/mo' },
                        { value: 'medium', label: '$20-50/mo' },
                        { value: 'high', label: '$50+/mo' },
                      ].map(option => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <RadioGroupItem value={option.value} id={`budget-${option.value}`} />
                          <Label htmlFor={`budget-${option.value}`} className="cursor-pointer">{option.label}</Label>
                        </div>
                      ))}
                    </div>
                  </RadioGroup>
                </div>

                {/* Question 3: Code Quality Priority */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold">How important is code quality enforcement?</Label>
                  <RadioGroup 
                    value={matcherAnswers.codeQuality} 
                    onValueChange={(v) => setMatcherAnswers(prev => ({ ...prev, codeQuality: v as typeof matcherAnswers.codeQuality }))}
                  >
                    <div className="grid md:grid-cols-3 gap-3">
                      {[
                        { value: 'fast', label: 'Speed over quality - just ship it' },
                        { value: 'balanced', label: 'Balanced - good enough quality' },
                        { value: 'strict', label: 'Strict standards - production quality' },
                      ].map(option => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <RadioGroupItem value={option.value} id={`quality-${option.value}`} />
                          <Label htmlFor={`quality-${option.value}`} className="cursor-pointer">{option.label}</Label>
                        </div>
                      ))}
                    </div>
                  </RadioGroup>
                </div>

                {/* Question 4: Existing Codebase */}
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="existing-codebase"
                    checked={matcherAnswers.existingCodebase}
                    onCheckedChange={(checked) => setMatcherAnswers(prev => ({ ...prev, existingCodebase: checked as boolean }))}
                  />
                  <Label htmlFor="existing-codebase" className="cursor-pointer">
                    I'm working with an existing large codebase
                  </Label>
                </div>

                <Button 
                  onClick={() => setShowRecommendation(true)}
                  disabled={!matcherAnswers.primaryUse || !matcherAnswers.budget || !matcherAnswers.codeQuality}
                  className="w-full"
                >
                  Get My Recommendation
                </Button>

                {/* Recommendation Result */}
                {showRecommendation && recommendation && (
                  <Card className="border-primary">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-yellow-500" />
                        Our Recommendation
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center gap-4">
                        <span className="text-4xl">{recommendation.recommended.logo}</span>
                        <div>
                          <h3 className="text-2xl font-bold">{recommendation.recommended.name}</h3>
                          <p className="text-muted-foreground">{recommendation.reason}</p>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-semibold mb-2">Also Consider:</h4>
                        <div className="space-y-2">
                          {recommendation.alternatives.map((alt, i) => (
                            <div key={i} className="flex items-center gap-3 p-2 bg-muted/50 rounded">
                              <span className="text-xl">{alt.platform.logo}</span>
                              <div>
                                <div className="font-medium">{alt.platform.name}</div>
                                <div className="text-sm text-muted-foreground">{alt.reason}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>

            {/* Use Cases Quick Reference */}
            <Card>
              <CardHeader>
                <CardTitle>Use Case Quick Reference</CardTitle>
                <CardDescription>Common scenarios and recommended tools</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {useCases.map(useCase => {
                    const platform = getPlatformById(useCase.recommendedPlatform);
                    return (
                      <div key={useCase.id} className="p-4 border rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-2xl">{useCase.icon}</span>
                          <h4 className="font-semibold">{useCase.name}</h4>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{useCase.description}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{platform?.logo}</span>
                          <span className="font-medium">{platform?.name}</span>
                          {useCase.recommendedPlatform === 'zidni-forge' && (
                            <Badge className="bg-primary text-xs">Recommended</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{useCase.reason}</p>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pricing Calculator Tab */}
          <TabsContent value="pricing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Pricing Calculator
                </CardTitle>
                <CardDescription>Estimate your monthly costs across platforms</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <Label className="mb-2 block">Platform</Label>
                    <Select value={calcPlatform} onValueChange={setCalcPlatform}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {platforms.map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.logo} {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2 block">Tier</Label>
                    <Select value={calcTier} onValueChange={(v) => setCalcTier(v as typeof calcTier)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="free">Free</SelectItem>
                        <SelectItem value="pro">Pro/Individual</SelectItem>
                        <SelectItem value="team">Team</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2 block">Team Size: {calcUsers}</Label>
                    <Slider
                      value={[calcUsers]}
                      onValueChange={([v]) => setCalcUsers(v)}
                      min={1}
                      max={50}
                      step={1}
                    />
                  </div>
                </div>

                <div className="p-6 bg-muted/50 rounded-lg text-center">
                  <div className="text-sm text-muted-foreground mb-1">Estimated Monthly Cost</div>
                  <div className="text-4xl font-bold">
                    {(() => {
                      const cost = calculateMonthlyCost(calcPlatform, { users: calcUsers, tier: calcTier });
                      if (typeof cost === 'string') return cost;
                      return cost === 0 ? 'Free' : `$${cost}`;
                    })()}
                  </div>
                  {calcTier === 'team' && calcUsers > 1 && (
                    <div className="text-sm text-muted-foreground mt-1">
                      for {calcUsers} users
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Pricing Comparison Table */}
            <Card>
              <CardHeader>
                <CardTitle>Full Pricing Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3">Platform</th>
                        <th className="text-center p-3">Free</th>
                        <th className="text-center p-3">Pro</th>
                        <th className="text-center p-3">Team</th>
                        <th className="text-center p-3">Enterprise</th>
                      </tr>
                    </thead>
                    <tbody>
                      {platforms.map(p => (
                        <tr key={p.id} className={`border-b ${p.id === 'zidni-forge' ? 'bg-primary/5' : ''}`}>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span>{p.logo}</span>
                              <span className="font-medium">{p.name}</span>
                              {p.id === 'zidni-forge' && <Badge className="text-xs">Best Value</Badge>}
                            </div>
                          </td>
                          <td className="text-center p-3">
                            {p.pricing.free ? formatPrice(p.pricing.free.price) : '-'}
                          </td>
                          <td className="text-center p-3 font-medium">
                            {formatPrice(p.pricing.pro.price)}
                          </td>
                          <td className="text-center p-3">
                            {p.pricing.team ? formatPrice(p.pricing.team.price) : '-'}
                          </td>
                          <td className="text-center p-3">
                            {p.pricing.enterprise ? formatPrice(p.pricing.enterprise.price) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Features Matrix Tab */}
          <TabsContent value="features" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Complete Feature Matrix</CardTitle>
                <CardDescription>All features across all platforms</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2 sticky left-0 bg-background">Feature</th>
                        {platforms.map(p => (
                          <th key={p.id} className="text-center p-2 min-w-[100px]">
                            <div className="flex flex-col items-center">
                              <span className="text-lg">{p.logo}</span>
                              <span className="text-xs">{p.name}</span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(featureLabels).map(featureKey => (
                        <tr key={featureKey} className="border-b">
                          <td className="p-2 sticky left-0 bg-background">
                            <div className="flex items-center gap-2">
                              {featureIcons[featureKey] || <Code className="h-4 w-4" />}
                              {featureLabels[featureKey]}
                            </div>
                          </td>
                          {platforms.map(p => {
                            const feature = p.features[featureKey as keyof typeof p.features];
                            return (
                              <td key={p.id} className="text-center p-2">
                                {feature?.supported ? (
                                  <Check className="h-4 w-4 mx-auto text-green-500" />
                                ) : (
                                  <X className="h-4 w-4 mx-auto text-muted-foreground/30" />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
