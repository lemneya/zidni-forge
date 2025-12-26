import { useState, useMemo } from "react";
import { Link } from "wouter";
import { useAuth } from "../_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  Trophy, 
  Medal, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Zap,
  Target,
  Gem,
  DollarSign,
  Shield,
  Crown,
  ArrowLeft,
  BarChart3,
  GitCompare,
  Play,
  Info,
  ChevronRight,
  Star,
  Award
} from "lucide-react";
import { 
  getAgentScoringService, 
  LeaderboardEntry, 
  USE_CASE_WEIGHTS,
  BENCHMARK_TASKS,
  type ScoreWeights
} from "@/services/agentScoringService";

// Mock data for demonstration
const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  {
    rank: 1,
    agentId: 'gpt-4o',
    agentName: 'GPT-4o',
    provider: 'OpenAI',
    overallScore: 92.5,
    eloRating: 1847,
    speedScore: 85.2,
    accuracyScore: 96.8,
    qualityScore: 94.1,
    efficiencyScore: 78.3,
    reliabilityScore: 95.2,
    totalGenerations: 1250,
    successRate: 97.2,
    trend: 'up',
    badges: ['🎯 Precision Master', '💎 Quality Champion', '👑 Elite']
  },
  {
    rank: 2,
    agentId: 'claude-sonnet',
    agentName: 'Claude 3.5 Sonnet',
    provider: 'Anthropic',
    overallScore: 91.8,
    eloRating: 1823,
    speedScore: 82.4,
    accuracyScore: 95.5,
    qualityScore: 95.8,
    efficiencyScore: 80.1,
    reliabilityScore: 94.8,
    totalGenerations: 980,
    successRate: 96.5,
    trend: 'up',
    badges: ['💎 Quality Champion', '🛡️ Rock Solid', '📈 Rising Star']
  },
  {
    rank: 3,
    agentId: 'glm-4',
    agentName: 'GLM-4',
    provider: 'Zhipu',
    overallScore: 88.4,
    eloRating: 1756,
    speedScore: 88.9,
    accuracyScore: 89.2,
    qualityScore: 87.5,
    efficiencyScore: 92.3,
    reliabilityScore: 86.1,
    totalGenerations: 2340,
    successRate: 94.1,
    trend: 'stable',
    badges: ['⚡ Speed Demon', '💰 Cost Efficient', '🔥 Veteran']
  },
  {
    rank: 4,
    agentId: 'manus',
    agentName: 'Manus (Built-in)',
    provider: 'Manus',
    overallScore: 86.2,
    eloRating: 1698,
    speedScore: 91.5,
    accuracyScore: 85.3,
    qualityScore: 84.2,
    efficiencyScore: 98.5,
    reliabilityScore: 82.4,
    totalGenerations: 5680,
    successRate: 91.8,
    trend: 'up',
    badges: ['⚡ Speed Demon', '💰 Cost Efficient', '🔥 Veteran', '📈 Rising Star']
  },
  {
    rank: 5,
    agentId: 'deepseek-v3',
    agentName: 'DeepSeek V3',
    provider: 'DeepSeek',
    overallScore: 85.7,
    eloRating: 1672,
    speedScore: 86.2,
    accuracyScore: 87.8,
    qualityScore: 85.1,
    efficiencyScore: 91.8,
    reliabilityScore: 81.5,
    totalGenerations: 1890,
    successRate: 92.3,
    trend: 'up',
    badges: ['💰 Cost Efficient', '📈 Rising Star']
  },
  {
    rank: 6,
    agentId: 'gemini-pro',
    agentName: 'Gemini Pro',
    provider: 'Google',
    overallScore: 84.3,
    eloRating: 1645,
    speedScore: 89.1,
    accuracyScore: 84.2,
    qualityScore: 82.8,
    efficiencyScore: 85.4,
    reliabilityScore: 80.2,
    totalGenerations: 720,
    successRate: 89.5,
    trend: 'stable',
    badges: ['⚡ Speed Demon']
  },
  {
    rank: 7,
    agentId: 'gpt-4o-mini',
    agentName: 'GPT-4o Mini',
    provider: 'OpenAI',
    overallScore: 82.1,
    eloRating: 1612,
    speedScore: 94.2,
    accuracyScore: 80.5,
    qualityScore: 78.3,
    efficiencyScore: 93.8,
    reliabilityScore: 78.9,
    totalGenerations: 3450,
    successRate: 88.2,
    trend: 'stable',
    badges: ['⚡ Speed Demon', '💰 Cost Efficient', '🔥 Veteran']
  },
  {
    rank: 8,
    agentId: 'claude-haiku',
    agentName: 'Claude 3 Haiku',
    provider: 'Anthropic',
    overallScore: 79.8,
    eloRating: 1578,
    speedScore: 96.5,
    accuracyScore: 76.2,
    qualityScore: 75.8,
    efficiencyScore: 95.2,
    reliabilityScore: 75.4,
    totalGenerations: 4120,
    successRate: 85.6,
    trend: 'down',
    badges: ['⚡ Speed Demon', '💰 Cost Efficient', '🔥 Veteran']
  }
];

export default function Leaderboard() {
  const { user, loading } = useAuth();
  const [sortBy, setSortBy] = useState<string>('overallScore');
  const [useCase, setUseCase] = useState<string>('default');
  const [selectedAgent1, setSelectedAgent1] = useState<string>('');
  const [selectedAgent2, setSelectedAgent2] = useState<string>('');

  const scoringService = getAgentScoringService();

  const sortedLeaderboard = useMemo(() => {
    const sorted = [...MOCK_LEADERBOARD].sort((a, b) => {
      const aVal = a[sortBy as keyof LeaderboardEntry] as number;
      const bVal = b[sortBy as keyof LeaderboardEntry] as number;
      return bVal - aVal;
    });
    return sorted.map((entry, index) => ({ ...entry, rank: index + 1 }));
  }, [sortBy]);

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'down': return <TrendingDown className="h-4 w-4 text-red-500" />;
      default: return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 2: return <Medal className="h-5 w-5 text-gray-400" />;
      case 3: return <Medal className="h-5 w-5 text-amber-600" />;
      default: return <span className="text-lg font-bold text-muted-foreground">#{rank}</span>;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-500';
    if (score >= 80) return 'text-blue-500';
    if (score >= 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  const comparison = useMemo(() => {
    if (!selectedAgent1 || !selectedAgent2) return null;
    const agent1 = MOCK_LEADERBOARD.find(a => a.agentId === selectedAgent1);
    const agent2 = MOCK_LEADERBOARD.find(a => a.agentId === selectedAgent2);
    if (!agent1 || !agent2) return null;
    return { agent1, agent2 };
  }, [selectedAgent1, selectedAgent2]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              <h1 className="text-xl font-bold">Agent Leaderboard</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Select value={useCase} onValueChange={setUseCase}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Use Case" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default</SelectItem>
                <SelectItem value="rapid_prototyping">Rapid Prototyping</SelectItem>
                <SelectItem value="production_code">Production Code</SelectItem>
                <SelectItem value="learning">Learning</SelectItem>
                <SelectItem value="budget">Budget</SelectItem>
                <SelectItem value="mission_critical">Mission Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <main className="container py-6">
        <Tabs defaultValue="leaderboard" className="space-y-6">
          <TabsList>
            <TabsTrigger value="leaderboard" className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Leaderboard
            </TabsTrigger>
            <TabsTrigger value="compare" className="flex items-center gap-2">
              <GitCompare className="h-4 w-4" />
              Compare
            </TabsTrigger>
            <TabsTrigger value="benchmark" className="flex items-center gap-2">
              <Play className="h-4 w-4" />
              Benchmark
            </TabsTrigger>
            <TabsTrigger value="metrics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Metrics Guide
            </TabsTrigger>
          </TabsList>

          {/* Leaderboard Tab */}
          <TabsContent value="leaderboard" className="space-y-6">
            {/* Top 3 Podium */}
            <div className="grid grid-cols-3 gap-4">
              {sortedLeaderboard.slice(0, 3).map((entry, index) => (
                <Card key={entry.agentId} className={`relative overflow-hidden ${index === 0 ? 'ring-2 ring-yellow-500/50' : ''}`}>
                  <div className={`absolute top-0 left-0 right-0 h-1 ${
                    index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : 'bg-amber-600'
                  }`} />
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      {getRankBadge(entry.rank)}
                      {getTrendIcon(entry.trend)}
                    </div>
                    <CardTitle className="text-lg">{entry.agentName}</CardTitle>
                    <CardDescription>{entry.provider}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center mb-4">
                      <div className={`text-4xl font-bold ${getScoreColor(entry.overallScore)}`}>
                        {entry.overallScore}
                      </div>
                      <div className="text-sm text-muted-foreground">Overall Score</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-1">
                        <Zap className="h-3 w-3 text-yellow-500" />
                        <span>{entry.speedScore}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Target className="h-3 w-3 text-blue-500" />
                        <span>{entry.accuracyScore}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Gem className="h-3 w-3 text-purple-500" />
                        <span>{entry.qualityScore}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3 text-green-500" />
                        <span>{entry.efficiencyScore}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-3">
                      {entry.badges.slice(0, 3).map((badge, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {badge}
                        </Badge>
                      ))}
                    </div>
                    <div className="mt-3 text-xs text-muted-foreground text-center">
                      Elo: {entry.eloRating} • {entry.totalGenerations.toLocaleString()} generations
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Sort Controls */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Full Rankings</h2>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="overallScore">Overall Score</SelectItem>
                  <SelectItem value="eloRating">Elo Rating</SelectItem>
                  <SelectItem value="speedScore">Speed</SelectItem>
                  <SelectItem value="accuracyScore">Accuracy</SelectItem>
                  <SelectItem value="qualityScore">Quality</SelectItem>
                  <SelectItem value="efficiencyScore">Efficiency</SelectItem>
                  <SelectItem value="reliabilityScore">Reliability</SelectItem>
                  <SelectItem value="successRate">Success Rate</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Full Leaderboard Table */}
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b bg-muted/50">
                      <tr>
                        <th className="text-left p-4 font-medium">Rank</th>
                        <th className="text-left p-4 font-medium">Agent</th>
                        <th className="text-center p-4 font-medium">Overall</th>
                        <th className="text-center p-4 font-medium">Elo</th>
                        <th className="text-center p-4 font-medium">
                          <Zap className="h-4 w-4 inline" /> Speed
                        </th>
                        <th className="text-center p-4 font-medium">
                          <Target className="h-4 w-4 inline" /> Accuracy
                        </th>
                        <th className="text-center p-4 font-medium">
                          <Gem className="h-4 w-4 inline" /> Quality
                        </th>
                        <th className="text-center p-4 font-medium">
                          <DollarSign className="h-4 w-4 inline" /> Efficiency
                        </th>
                        <th className="text-center p-4 font-medium">
                          <Shield className="h-4 w-4 inline" /> Reliability
                        </th>
                        <th className="text-center p-4 font-medium">Trend</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedLeaderboard.map((entry) => (
                        <tr key={entry.agentId} className="border-b hover:bg-muted/30 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              {getRankBadge(entry.rank)}
                            </div>
                          </td>
                          <td className="p-4">
                            <div>
                              <div className="font-medium">{entry.agentName}</div>
                              <div className="text-sm text-muted-foreground">{entry.provider}</div>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <span className={`font-bold ${getScoreColor(entry.overallScore)}`}>
                              {entry.overallScore}
                            </span>
                          </td>
                          <td className="p-4 text-center font-mono">{entry.eloRating}</td>
                          <td className="p-4 text-center">{entry.speedScore}</td>
                          <td className="p-4 text-center">{entry.accuracyScore}</td>
                          <td className="p-4 text-center">{entry.qualityScore}</td>
                          <td className="p-4 text-center">{entry.efficiencyScore}</td>
                          <td className="p-4 text-center">{entry.reliabilityScore}</td>
                          <td className="p-4 text-center">{getTrendIcon(entry.trend)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Compare Tab */}
          <TabsContent value="compare" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GitCompare className="h-5 w-5" />
                  Compare Agents
                </CardTitle>
                <CardDescription>
                  Select two agents to compare their performance metrics side by side
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <Select value={selectedAgent1} onValueChange={setSelectedAgent1}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Agent 1" />
                    </SelectTrigger>
                    <SelectContent>
                      {MOCK_LEADERBOARD.map(agent => (
                        <SelectItem key={agent.agentId} value={agent.agentId}>
                          {agent.agentName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedAgent2} onValueChange={setSelectedAgent2}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Agent 2" />
                    </SelectTrigger>
                    <SelectContent>
                      {MOCK_LEADERBOARD.map(agent => (
                        <SelectItem key={agent.agentId} value={agent.agentId}>
                          {agent.agentName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {comparison && (
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-lg font-bold">{comparison.agent1.agentName}</div>
                        <div className="text-sm text-muted-foreground">{comparison.agent1.provider}</div>
                      </div>
                      <div className="flex items-center justify-center">
                        <Badge variant="outline">VS</Badge>
                      </div>
                      <div>
                        <div className="text-lg font-bold">{comparison.agent2.agentName}</div>
                        <div className="text-sm text-muted-foreground">{comparison.agent2.provider}</div>
                      </div>
                    </div>

                    {/* Metrics Comparison */}
                    {[
                      { key: 'overallScore', label: 'Overall Score', icon: Star },
                      { key: 'speedScore', label: 'Speed', icon: Zap },
                      { key: 'accuracyScore', label: 'Accuracy', icon: Target },
                      { key: 'qualityScore', label: 'Quality', icon: Gem },
                      { key: 'efficiencyScore', label: 'Efficiency', icon: DollarSign },
                      { key: 'reliabilityScore', label: 'Reliability', icon: Shield },
                    ].map(({ key, label, icon: Icon }) => {
                      const val1 = comparison.agent1[key as keyof LeaderboardEntry] as number;
                      const val2 = comparison.agent2[key as keyof LeaderboardEntry] as number;
                      const winner = val1 > val2 ? 1 : val2 > val1 ? 2 : 0;
                      
                      return (
                        <div key={key} className="grid grid-cols-3 gap-4 items-center">
                          <div className={`text-right ${winner === 1 ? 'text-green-500 font-bold' : ''}`}>
                            {val1}
                            {winner === 1 && <Award className="h-4 w-4 inline ml-1" />}
                          </div>
                          <div className="flex items-center justify-center gap-2 text-muted-foreground">
                            <Icon className="h-4 w-4" />
                            <span className="text-sm">{label}</span>
                          </div>
                          <div className={`text-left ${winner === 2 ? 'text-green-500 font-bold' : ''}`}>
                            {winner === 2 && <Award className="h-4 w-4 inline mr-1" />}
                            {val2}
                          </div>
                        </div>
                      );
                    })}

                    {/* Elo Rating */}
                    <Separator />
                    <div className="grid grid-cols-3 gap-4 items-center">
                      <div className="text-right font-mono">{comparison.agent1.eloRating}</div>
                      <div className="text-center text-muted-foreground">Elo Rating</div>
                      <div className="text-left font-mono">{comparison.agent2.eloRating}</div>
                    </div>

                    {/* Recommendation */}
                    <Card className="bg-muted/50">
                      <CardContent className="pt-4">
                        <div className="flex items-start gap-2">
                          <Info className="h-5 w-5 text-primary mt-0.5" />
                          <div>
                            <div className="font-medium">Recommendation</div>
                            <div className="text-sm text-muted-foreground">
                              {comparison.agent1.overallScore > comparison.agent2.overallScore + 5
                                ? `${comparison.agent1.agentName} is recommended for most use cases with a ${(comparison.agent1.overallScore - comparison.agent2.overallScore).toFixed(1)} point advantage.`
                                : comparison.agent2.overallScore > comparison.agent1.overallScore + 5
                                ? `${comparison.agent2.agentName} is recommended for most use cases with a ${(comparison.agent2.overallScore - comparison.agent1.overallScore).toFixed(1)} point advantage.`
                                : `Both agents perform similarly. Choose based on specific requirements: ${comparison.agent1.agentName} excels in ${comparison.agent1.speedScore > comparison.agent2.speedScore ? 'speed' : 'quality'}, while ${comparison.agent2.agentName} is better for ${comparison.agent2.efficiencyScore > comparison.agent1.efficiencyScore ? 'cost efficiency' : 'accuracy'}.`
                              }
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Benchmark Tab */}
          <TabsContent value="benchmark" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="h-5 w-5" />
                  Benchmark Suite
                </CardTitle>
                <CardDescription>
                  Run standardized tests to evaluate agent performance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  {['simple', 'medium', 'complex', 'edge_case'].map(difficulty => (
                    <div key={difficulty}>
                      <h3 className="font-medium capitalize mb-2 flex items-center gap-2">
                        {difficulty === 'simple' && <Badge variant="secondary">Easy</Badge>}
                        {difficulty === 'medium' && <Badge>Medium</Badge>}
                        {difficulty === 'complex' && <Badge variant="destructive">Hard</Badge>}
                        {difficulty === 'edge_case' && <Badge variant="outline">Edge Case</Badge>}
                        {difficulty.replace('_', ' ')} Tasks
                      </h3>
                      <div className="grid gap-2">
                        {BENCHMARK_TASKS.filter(t => t.difficulty === difficulty).map(task => (
                          <Card key={task.id} className="bg-muted/30">
                            <CardContent className="p-3 flex items-center justify-between">
                              <div>
                                <div className="font-medium text-sm">{task.name}</div>
                                <div className="text-xs text-muted-foreground">{task.description}</div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {task.category}
                                </Badge>
                                <Button size="sm" variant="ghost">
                                  <Play className="h-3 w-3" />
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <Separator className="my-4" />
                <Button className="w-full">
                  <Play className="h-4 w-4 mr-2" />
                  Run Full Benchmark Suite
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Metrics Guide Tab */}
          <TabsContent value="metrics" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              {[
                {
                  icon: Zap,
                  title: 'Speed Score',
                  color: 'text-yellow-500',
                  description: 'Measures response time and throughput',
                  metrics: ['Time to First Token (TTFT)', 'Tokens Per Second (TPS)', 'End-to-End Latency']
                },
                {
                  icon: Target,
                  title: 'Accuracy Score',
                  color: 'text-blue-500',
                  description: 'Measures correctness and task completion',
                  metrics: ['Task Completion Rate', 'Test Pass Rate', 'First-Try Success', 'Instruction Following']
                },
                {
                  icon: Gem,
                  title: 'Quality Score',
                  color: 'text-purple-500',
                  description: 'Measures code and output quality',
                  metrics: ['Lint Score', 'Best Practices', 'Constitutional Compliance', 'Creativity']
                },
                {
                  icon: DollarSign,
                  title: 'Efficiency Score',
                  color: 'text-green-500',
                  description: 'Measures cost-effectiveness',
                  metrics: ['Cost Per Task', 'Token Efficiency', 'Quality Per Dollar']
                },
                {
                  icon: Shield,
                  title: 'Reliability Score',
                  color: 'text-indigo-500',
                  description: 'Measures consistency and stability',
                  metrics: ['API Availability', 'Consistency', 'Error Recovery', 'Hallucination Rate']
                },
                {
                  icon: Crown,
                  title: 'Elo Rating',
                  color: 'text-amber-500',
                  description: 'Chess-style competitive rating',
                  metrics: ['Head-to-Head Wins', 'Rating Adjustment (K=32)', 'Starting Rating: 1500']
                }
              ].map(({ icon: Icon, title, color, description, metrics }) => (
                <Card key={title}>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Icon className={`h-5 w-5 ${color}`} />
                      {title}
                    </CardTitle>
                    <CardDescription>{description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-sm space-y-1">
                      {metrics.map((metric, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <ChevronRight className="h-3 w-3 text-muted-foreground" />
                          {metric}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Scoring Weights */}
            <Card>
              <CardHeader>
                <CardTitle>Scoring Weights by Use Case</CardTitle>
                <CardDescription>
                  Different use cases prioritize different metrics
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b">
                      <tr>
                        <th className="text-left p-2">Use Case</th>
                        <th className="text-center p-2">Speed</th>
                        <th className="text-center p-2">Accuracy</th>
                        <th className="text-center p-2">Quality</th>
                        <th className="text-center p-2">Efficiency</th>
                        <th className="text-center p-2">Reliability</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(USE_CASE_WEIGHTS).map(([useCase, weights]) => (
                        <tr key={useCase} className="border-b">
                          <td className="p-2 capitalize">{useCase.replace('_', ' ')}</td>
                          <td className="text-center p-2">{(weights.speed * 100).toFixed(0)}%</td>
                          <td className="text-center p-2">{(weights.accuracy * 100).toFixed(0)}%</td>
                          <td className="text-center p-2">{(weights.quality * 100).toFixed(0)}%</td>
                          <td className="text-center p-2">{(weights.efficiency * 100).toFixed(0)}%</td>
                          <td className="text-center p-2">{(weights.reliability * 100).toFixed(0)}%</td>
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
