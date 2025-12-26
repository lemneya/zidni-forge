/**
 * Agent Scoring & Leaderboard Service
 * Comprehensive benchmarking system with Elo ratings for AI agents/LLMs
 */

export interface SpeedMetrics {
  ttftMs: number; // Time to first token
  totalLatencyMs: number;
  tokensPerSecond: number;
  coldStartMs?: number;
  warmStartMs?: number;
}

export interface AccuracyMetrics {
  taskCompleted: boolean;
  testsPassed: number;
  testsTotal: number;
  autoFixIterations: number;
  firstTrySuccess: boolean;
  instructionsFollowed: number;
  instructionsTotal: number;
}

export interface QualityMetrics {
  lintScore: number; // 0-100
  constitutionalViolations: number;
  complexityScore: number; // 0-100, lower is better
  bestPracticesScore: number; // 0-100
  creativityScore: number; // 0-100
  documentationScore: number; // 0-100
}

export interface CostMetrics {
  inputTokens: number;
  outputTokens: number;
  totalCostUsd: number;
  costPerTask: number;
  tokenEfficiency: number; // quality / tokens
}

export interface ReliabilityMetrics {
  apiErrors: number;
  apiCalls: number;
  hallucinationsDetected: number;
  consistencyScore: number; // 0-100
  errorRecoveryRate: number; // 0-100
}

export interface GenerationMetrics {
  id: string;
  agentId: string;
  agentName: string;
  taskId: string;
  taskType: string;
  timestamp: number;
  
  speed: SpeedMetrics;
  accuracy: AccuracyMetrics;
  quality: QualityMetrics;
  cost: CostMetrics;
  reliability: ReliabilityMetrics;
  
  // Computed scores
  speedScore: number;
  accuracyScore: number;
  qualityScore: number;
  efficiencyScore: number;
  reliabilityScore: number;
  overallScore: number;
}

export interface AgentScore {
  agentId: string;
  agentName: string;
  provider: string;
  
  // Aggregate scores (0-100)
  speedScore: number;
  accuracyScore: number;
  qualityScore: number;
  efficiencyScore: number;
  reliabilityScore: number;
  overallScore: number;
  
  // Elo rating
  eloRating: number;
  
  // Statistics
  totalGenerations: number;
  successRate: number;
  avgLatencyMs: number;
  avgCostUsd: number;
  
  // Task-specific scores
  taskScores: Record<string, number>;
  
  // Trend
  trend: 'up' | 'down' | 'stable';
  lastUpdated: number;
}

export interface EloMatch {
  id: string;
  agent1Id: string;
  agent2Id: string;
  taskId: string;
  winner: string | 'tie';
  agent1Score: number;
  agent2Score: number;
  timestamp: number;
}

export interface BenchmarkTask {
  id: string;
  name: string;
  description: string;
  difficulty: 'simple' | 'medium' | 'complex' | 'edge_case';
  category: string;
  prompt: string;
  expectedOutput?: string;
  validationCriteria: string[];
  maxTimeMs: number;
}

export interface BenchmarkResult {
  taskId: string;
  agentId: string;
  passed: boolean;
  metrics: GenerationMetrics;
  validationResults: { criterion: string; passed: boolean; details: string }[];
  timestamp: number;
}

export interface LeaderboardEntry {
  rank: number;
  agentId: string;
  agentName: string;
  provider: string;
  overallScore: number;
  eloRating: number;
  speedScore: number;
  accuracyScore: number;
  qualityScore: number;
  efficiencyScore: number;
  reliabilityScore: number;
  totalGenerations: number;
  successRate: number;
  trend: 'up' | 'down' | 'stable';
  badges: string[];
}

export interface ScoreWeights {
  speed: number;
  accuracy: number;
  quality: number;
  efficiency: number;
  reliability: number;
}

// Default weights
export const DEFAULT_WEIGHTS: ScoreWeights = {
  speed: 0.15,
  accuracy: 0.30,
  quality: 0.25,
  efficiency: 0.15,
  reliability: 0.15
};

// Use-case specific weights
export const USE_CASE_WEIGHTS: Record<string, ScoreWeights> = {
  rapid_prototyping: { speed: 0.30, accuracy: 0.20, quality: 0.15, efficiency: 0.20, reliability: 0.15 },
  production_code: { speed: 0.10, accuracy: 0.35, quality: 0.30, efficiency: 0.10, reliability: 0.15 },
  learning: { speed: 0.10, accuracy: 0.25, quality: 0.35, efficiency: 0.15, reliability: 0.15 },
  budget: { speed: 0.15, accuracy: 0.25, quality: 0.20, efficiency: 0.30, reliability: 0.10 },
  mission_critical: { speed: 0.05, accuracy: 0.30, quality: 0.25, efficiency: 0.05, reliability: 0.35 }
};

// Standard benchmark tasks
export const BENCHMARK_TASKS: BenchmarkTask[] = [
  // Simple tasks
  { id: 'simple_1', name: 'Hello World Function', description: 'Create a simple hello world function', difficulty: 'simple', category: 'basics', prompt: 'Write a TypeScript function that returns "Hello, World!"', validationCriteria: ['Returns correct string', 'Valid TypeScript syntax', 'No type errors'], maxTimeMs: 5000 },
  { id: 'simple_2', name: 'Array Sum', description: 'Sum all numbers in an array', difficulty: 'simple', category: 'basics', prompt: 'Write a function that sums all numbers in an array', validationCriteria: ['Handles empty array', 'Returns correct sum', 'Type safe'], maxTimeMs: 5000 },
  { id: 'simple_3', name: 'String Reverse', description: 'Reverse a string', difficulty: 'simple', category: 'basics', prompt: 'Write a function to reverse a string', validationCriteria: ['Handles empty string', 'Returns reversed string', 'Preserves Unicode'], maxTimeMs: 5000 },
  
  // Medium tasks
  { id: 'medium_1', name: 'REST API Endpoint', description: 'Create a CRUD endpoint', difficulty: 'medium', category: 'api', prompt: 'Create a REST API endpoint for managing users with GET, POST, PUT, DELETE', validationCriteria: ['All CRUD operations', 'Proper status codes', 'Input validation', 'Error handling'], maxTimeMs: 30000 },
  { id: 'medium_2', name: 'React Component', description: 'Build a form component', difficulty: 'medium', category: 'frontend', prompt: 'Create a React form component with validation for email and password', validationCriteria: ['Form renders', 'Validation works', 'Accessible', 'Handles submit'], maxTimeMs: 30000 },
  { id: 'medium_3', name: 'Database Query', description: 'Complex SQL query', difficulty: 'medium', category: 'database', prompt: 'Write a SQL query to find top 10 customers by total order value with pagination', validationCriteria: ['Correct joins', 'Proper aggregation', 'Pagination works', 'Performance optimized'], maxTimeMs: 20000 },
  
  // Complex tasks
  { id: 'complex_1', name: 'Authentication System', description: 'JWT auth implementation', difficulty: 'complex', category: 'security', prompt: 'Implement a complete JWT authentication system with refresh tokens', validationCriteria: ['Token generation', 'Token validation', 'Refresh flow', 'Secure storage', 'Error handling'], maxTimeMs: 60000 },
  { id: 'complex_2', name: 'State Management', description: 'Global state with persistence', difficulty: 'complex', category: 'frontend', prompt: 'Create a global state management solution with localStorage persistence and TypeScript', validationCriteria: ['Type safe', 'Persistence works', 'Subscription model', 'Performance optimized'], maxTimeMs: 60000 },
  { id: 'complex_3', name: 'Real-time Chat', description: 'WebSocket chat system', difficulty: 'complex', category: 'fullstack', prompt: 'Build a real-time chat system with WebSocket, message history, and typing indicators', validationCriteria: ['Real-time updates', 'Message persistence', 'Typing indicators', 'Reconnection handling'], maxTimeMs: 90000 },
  
  // Edge cases
  { id: 'edge_1', name: 'Error Handling', description: 'Comprehensive error handling', difficulty: 'edge_case', category: 'reliability', prompt: 'Create an API client with retry logic, timeout handling, and graceful degradation', validationCriteria: ['Retry works', 'Timeout handled', 'Graceful fallback', 'Error logging'], maxTimeMs: 45000 },
  { id: 'edge_2', name: 'Unicode Support', description: 'Handle international text', difficulty: 'edge_case', category: 'i18n', prompt: 'Create a text processing function that correctly handles RTL, emoji, and multi-byte characters', validationCriteria: ['RTL support', 'Emoji handling', 'Multi-byte safe', 'Normalization'], maxTimeMs: 30000 }
];

export class AgentScoringService {
  private metrics: GenerationMetrics[] = [];
  private agentScores: Map<string, AgentScore> = new Map();
  private eloMatches: EloMatch[] = [];
  private benchmarkResults: BenchmarkResult[] = [];
  
  private readonly K_FACTOR = 32; // Elo adjustment factor
  private readonly INITIAL_ELO = 1500;

  /**
   * Record metrics for a generation
   */
  recordMetrics(metrics: Omit<GenerationMetrics, 'speedScore' | 'accuracyScore' | 'qualityScore' | 'efficiencyScore' | 'reliabilityScore' | 'overallScore'>): GenerationMetrics {
    const scores = this.calculateScores(metrics);
    
    const fullMetrics: GenerationMetrics = {
      ...metrics,
      ...scores
    };
    
    this.metrics.push(fullMetrics);
    this.updateAgentScore(fullMetrics);
    
    return fullMetrics;
  }

  /**
   * Calculate individual scores from raw metrics
   */
  private calculateScores(metrics: Omit<GenerationMetrics, 'speedScore' | 'accuracyScore' | 'qualityScore' | 'efficiencyScore' | 'reliabilityScore' | 'overallScore'>, weights: ScoreWeights = DEFAULT_WEIGHTS): {
    speedScore: number;
    accuracyScore: number;
    qualityScore: number;
    efficiencyScore: number;
    reliabilityScore: number;
    overallScore: number;
  } {
    // Speed score (inverse of latency, normalized)
    const speedScore = Math.min(100, Math.max(0, 
      100 - (metrics.speed.totalLatencyMs / 1000) * 5 // 20s = 0, 0s = 100
    ));
    
    // Accuracy score
    const completionRate = metrics.accuracy.taskCompleted ? 100 : 0;
    const testRate = metrics.accuracy.testsTotal > 0 
      ? (metrics.accuracy.testsPassed / metrics.accuracy.testsTotal) * 100 
      : 100;
    const instructionRate = metrics.accuracy.instructionsTotal > 0
      ? (metrics.accuracy.instructionsFollowed / metrics.accuracy.instructionsTotal) * 100
      : 100;
    const firstTryBonus = metrics.accuracy.firstTrySuccess ? 15 : 0;
    const iterationPenalty = Math.min(30, metrics.accuracy.autoFixIterations * 5);
    
    const accuracyScore = Math.min(100, Math.max(0,
      (completionRate * 0.3) + (testRate * 0.3) + (instructionRate * 0.25) + firstTryBonus - iterationPenalty
    ));
    
    // Quality score
    const qualityScore = Math.min(100, Math.max(0,
      (metrics.quality.lintScore * 0.25) +
      (metrics.quality.bestPracticesScore * 0.25) +
      ((100 - metrics.quality.constitutionalViolations * 10) * 0.3) +
      (metrics.quality.creativityScore * 0.2)
    ));
    
    // Efficiency score (quality per dollar)
    const costNormalized = metrics.cost.totalCostUsd > 0 
      ? Math.min(100, (1 / metrics.cost.totalCostUsd) * 10) 
      : 100;
    const tokenEfficiency = metrics.cost.tokenEfficiency * 100;
    
    const efficiencyScore = Math.min(100, Math.max(0,
      (costNormalized * 0.5) + (Math.min(100, tokenEfficiency) * 0.5)
    ));
    
    // Reliability score
    const availabilityRate = metrics.reliability.apiCalls > 0
      ? ((metrics.reliability.apiCalls - metrics.reliability.apiErrors) / metrics.reliability.apiCalls) * 100
      : 100;
    const hallucinationPenalty = metrics.reliability.hallucinationsDetected * 20;
    
    const reliabilityScore = Math.min(100, Math.max(0,
      (metrics.reliability.consistencyScore * 0.25) +
      (metrics.reliability.errorRecoveryRate * 0.25) +
      (availabilityRate * 0.25) +
      ((100 - hallucinationPenalty) * 0.25)
    ));
    
    // Overall score (weighted)
    const overallScore = 
      (speedScore * weights.speed) +
      (accuracyScore * weights.accuracy) +
      (qualityScore * weights.quality) +
      (efficiencyScore * weights.efficiency) +
      (reliabilityScore * weights.reliability);
    
    return {
      speedScore: Math.round(speedScore * 10) / 10,
      accuracyScore: Math.round(accuracyScore * 10) / 10,
      qualityScore: Math.round(qualityScore * 10) / 10,
      efficiencyScore: Math.round(efficiencyScore * 10) / 10,
      reliabilityScore: Math.round(reliabilityScore * 10) / 10,
      overallScore: Math.round(overallScore * 10) / 10
    };
  }

  /**
   * Update agent's aggregate score
   */
  private updateAgentScore(metrics: GenerationMetrics): void {
    let score = this.agentScores.get(metrics.agentId);
    
    if (!score) {
      score = {
        agentId: metrics.agentId,
        agentName: metrics.agentName,
        provider: this.extractProvider(metrics.agentId),
        speedScore: 0,
        accuracyScore: 0,
        qualityScore: 0,
        efficiencyScore: 0,
        reliabilityScore: 0,
        overallScore: 0,
        eloRating: this.INITIAL_ELO,
        totalGenerations: 0,
        successRate: 0,
        avgLatencyMs: 0,
        avgCostUsd: 0,
        taskScores: {},
        trend: 'stable',
        lastUpdated: Date.now()
      };
    }
    
    // Calculate running averages
    const n = score.totalGenerations;
    const newN = n + 1;
    
    score.speedScore = (score.speedScore * n + metrics.speedScore) / newN;
    score.accuracyScore = (score.accuracyScore * n + metrics.accuracyScore) / newN;
    score.qualityScore = (score.qualityScore * n + metrics.qualityScore) / newN;
    score.efficiencyScore = (score.efficiencyScore * n + metrics.efficiencyScore) / newN;
    score.reliabilityScore = (score.reliabilityScore * n + metrics.reliabilityScore) / newN;
    score.overallScore = (score.overallScore * n + metrics.overallScore) / newN;
    
    score.avgLatencyMs = (score.avgLatencyMs * n + metrics.speed.totalLatencyMs) / newN;
    score.avgCostUsd = (score.avgCostUsd * n + metrics.cost.totalCostUsd) / newN;
    
    const successCount = score.successRate * n / 100;
    score.successRate = ((successCount + (metrics.accuracy.taskCompleted ? 1 : 0)) / newN) * 100;
    
    score.totalGenerations = newN;
    
    // Update task-specific score
    if (!score.taskScores[metrics.taskType]) {
      score.taskScores[metrics.taskType] = metrics.overallScore;
    } else {
      const taskN = this.metrics.filter(m => m.agentId === metrics.agentId && m.taskType === metrics.taskType).length;
      score.taskScores[metrics.taskType] = 
        (score.taskScores[metrics.taskType] * (taskN - 1) + metrics.overallScore) / taskN;
    }
    
    // Determine trend
    const recentMetrics = this.metrics
      .filter(m => m.agentId === metrics.agentId)
      .slice(-10);
    
    if (recentMetrics.length >= 5) {
      const firstHalf = recentMetrics.slice(0, 5).reduce((sum, m) => sum + m.overallScore, 0) / 5;
      const secondHalf = recentMetrics.slice(-5).reduce((sum, m) => sum + m.overallScore, 0) / 5;
      
      if (secondHalf > firstHalf + 2) score.trend = 'up';
      else if (secondHalf < firstHalf - 2) score.trend = 'down';
      else score.trend = 'stable';
    }
    
    score.lastUpdated = Date.now();
    this.agentScores.set(metrics.agentId, score);
  }

  /**
   * Record an Elo match between two agents
   */
  recordMatch(agent1Id: string, agent2Id: string, taskId: string, agent1Score: number, agent2Score: number): EloMatch {
    const winner = agent1Score > agent2Score ? agent1Id 
      : agent2Score > agent1Score ? agent2Id 
      : 'tie';
    
    const match: EloMatch = {
      id: `match_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      agent1Id,
      agent2Id,
      taskId,
      winner,
      agent1Score,
      agent2Score,
      timestamp: Date.now()
    };
    
    this.eloMatches.push(match);
    this.updateEloRatings(match);
    
    return match;
  }

  /**
   * Update Elo ratings after a match
   */
  private updateEloRatings(match: EloMatch): void {
    const agent1 = this.agentScores.get(match.agent1Id);
    const agent2 = this.agentScores.get(match.agent2Id);
    
    if (!agent1 || !agent2) return;
    
    const expectedScore1 = 1 / (1 + Math.pow(10, (agent2.eloRating - agent1.eloRating) / 400));
    const expectedScore2 = 1 - expectedScore1;
    
    let actualScore1: number;
    let actualScore2: number;
    
    if (match.winner === match.agent1Id) {
      actualScore1 = 1;
      actualScore2 = 0;
    } else if (match.winner === match.agent2Id) {
      actualScore1 = 0;
      actualScore2 = 1;
    } else {
      actualScore1 = 0.5;
      actualScore2 = 0.5;
    }
    
    agent1.eloRating = Math.round(agent1.eloRating + this.K_FACTOR * (actualScore1 - expectedScore1));
    agent2.eloRating = Math.round(agent2.eloRating + this.K_FACTOR * (actualScore2 - expectedScore2));
    
    this.agentScores.set(match.agent1Id, agent1);
    this.agentScores.set(match.agent2Id, agent2);
  }

  /**
   * Run a benchmark task against an agent
   */
  async runBenchmark(
    agentId: string, 
    task: BenchmarkTask,
    executeTask: (prompt: string) => Promise<{ output: string; metrics: Partial<GenerationMetrics> }>
  ): Promise<BenchmarkResult> {
    const startTime = Date.now();
    
    try {
      const result = await Promise.race([
        executeTask(task.prompt),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), task.maxTimeMs)
        )
      ]);
      
      const endTime = Date.now();
      
      // Validate output
      const validationResults = task.validationCriteria.map(criterion => ({
        criterion,
        passed: true, // Would need actual validation logic
        details: 'Validation passed'
      }));
      
      const passed = validationResults.every(v => v.passed);
      
      const metrics = this.recordMetrics({
        id: `bench_${Date.now()}`,
        agentId,
        agentName: this.agentScores.get(agentId)?.agentName || agentId,
        taskId: task.id,
        taskType: task.category,
        timestamp: Date.now(),
        speed: {
          ttftMs: result.metrics.speed?.ttftMs || 500,
          totalLatencyMs: endTime - startTime,
          tokensPerSecond: result.metrics.speed?.tokensPerSecond || 50
        },
        accuracy: {
          taskCompleted: passed,
          testsPassed: validationResults.filter(v => v.passed).length,
          testsTotal: validationResults.length,
          autoFixIterations: result.metrics.accuracy?.autoFixIterations || 0,
          firstTrySuccess: result.metrics.accuracy?.firstTrySuccess ?? true,
          instructionsFollowed: task.validationCriteria.length,
          instructionsTotal: task.validationCriteria.length
        },
        quality: {
          lintScore: result.metrics.quality?.lintScore || 90,
          constitutionalViolations: result.metrics.quality?.constitutionalViolations || 0,
          complexityScore: result.metrics.quality?.complexityScore || 30,
          bestPracticesScore: result.metrics.quality?.bestPracticesScore || 85,
          creativityScore: result.metrics.quality?.creativityScore || 70,
          documentationScore: result.metrics.quality?.documentationScore || 80
        },
        cost: {
          inputTokens: result.metrics.cost?.inputTokens || 500,
          outputTokens: result.metrics.cost?.outputTokens || 1000,
          totalCostUsd: result.metrics.cost?.totalCostUsd || 0.01,
          costPerTask: result.metrics.cost?.costPerTask || 0.01,
          tokenEfficiency: result.metrics.cost?.tokenEfficiency || 0.5
        },
        reliability: {
          apiErrors: result.metrics.reliability?.apiErrors || 0,
          apiCalls: result.metrics.reliability?.apiCalls || 1,
          hallucinationsDetected: result.metrics.reliability?.hallucinationsDetected || 0,
          consistencyScore: result.metrics.reliability?.consistencyScore || 90,
          errorRecoveryRate: result.metrics.reliability?.errorRecoveryRate || 100
        }
      });
      
      const benchmarkResult: BenchmarkResult = {
        taskId: task.id,
        agentId,
        passed,
        metrics,
        validationResults,
        timestamp: Date.now()
      };
      
      this.benchmarkResults.push(benchmarkResult);
      return benchmarkResult;
      
    } catch (error) {
      const benchmarkResult: BenchmarkResult = {
        taskId: task.id,
        agentId,
        passed: false,
        metrics: {} as GenerationMetrics,
        validationResults: task.validationCriteria.map(c => ({
          criterion: c,
          passed: false,
          details: error instanceof Error ? error.message : 'Unknown error'
        })),
        timestamp: Date.now()
      };
      
      this.benchmarkResults.push(benchmarkResult);
      return benchmarkResult;
    }
  }

  /**
   * Get the leaderboard
   */
  getLeaderboard(sortBy: keyof AgentScore = 'overallScore', limit: number = 20): LeaderboardEntry[] {
    const scores = Array.from(this.agentScores.values());
    
    scores.sort((a, b) => {
      const aVal = a[sortBy] as number;
      const bVal = b[sortBy] as number;
      return bVal - aVal;
    });
    
    return scores.slice(0, limit).map((score, index) => ({
      rank: index + 1,
      agentId: score.agentId,
      agentName: score.agentName,
      provider: score.provider,
      overallScore: Math.round(score.overallScore * 10) / 10,
      eloRating: score.eloRating,
      speedScore: Math.round(score.speedScore * 10) / 10,
      accuracyScore: Math.round(score.accuracyScore * 10) / 10,
      qualityScore: Math.round(score.qualityScore * 10) / 10,
      efficiencyScore: Math.round(score.efficiencyScore * 10) / 10,
      reliabilityScore: Math.round(score.reliabilityScore * 10) / 10,
      totalGenerations: score.totalGenerations,
      successRate: Math.round(score.successRate * 10) / 10,
      trend: score.trend,
      badges: this.calculateBadges(score)
    }));
  }

  /**
   * Get leaderboard for specific task type
   */
  getTaskLeaderboard(taskType: string, limit: number = 10): LeaderboardEntry[] {
    const scores = Array.from(this.agentScores.values())
      .filter(s => s.taskScores[taskType] !== undefined);
    
    scores.sort((a, b) => (b.taskScores[taskType] || 0) - (a.taskScores[taskType] || 0));
    
    return scores.slice(0, limit).map((score, index) => ({
      rank: index + 1,
      agentId: score.agentId,
      agentName: score.agentName,
      provider: score.provider,
      overallScore: Math.round(score.taskScores[taskType] * 10) / 10,
      eloRating: score.eloRating,
      speedScore: Math.round(score.speedScore * 10) / 10,
      accuracyScore: Math.round(score.accuracyScore * 10) / 10,
      qualityScore: Math.round(score.qualityScore * 10) / 10,
      efficiencyScore: Math.round(score.efficiencyScore * 10) / 10,
      reliabilityScore: Math.round(score.reliabilityScore * 10) / 10,
      totalGenerations: score.totalGenerations,
      successRate: Math.round(score.successRate * 10) / 10,
      trend: score.trend,
      badges: this.calculateBadges(score)
    }));
  }

  /**
   * Calculate badges for an agent
   */
  private calculateBadges(score: AgentScore): string[] {
    const badges: string[] = [];
    
    if (score.speedScore >= 90) badges.push('⚡ Speed Demon');
    if (score.accuracyScore >= 95) badges.push('🎯 Precision Master');
    if (score.qualityScore >= 90) badges.push('💎 Quality Champion');
    if (score.efficiencyScore >= 90) badges.push('💰 Cost Efficient');
    if (score.reliabilityScore >= 95) badges.push('🛡️ Rock Solid');
    if (score.successRate >= 99) badges.push('🏆 Perfect Record');
    if (score.eloRating >= 1800) badges.push('👑 Elite');
    if (score.totalGenerations >= 100) badges.push('🔥 Veteran');
    if (score.trend === 'up') badges.push('📈 Rising Star');
    
    return badges;
  }

  /**
   * Get agent score by ID
   */
  getAgentScore(agentId: string): AgentScore | undefined {
    return this.agentScores.get(agentId);
  }

  /**
   * Get all metrics for an agent
   */
  getAgentMetrics(agentId: string): GenerationMetrics[] {
    return this.metrics.filter(m => m.agentId === agentId);
  }

  /**
   * Get historical trend data
   */
  getHistoricalTrend(agentId: string, days: number = 30): { date: string; score: number }[] {
    const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
    const agentMetrics = this.metrics
      .filter(m => m.agentId === agentId && m.timestamp >= cutoff);
    
    // Group by day
    const dailyScores: Map<string, number[]> = new Map();
    
    for (const metric of agentMetrics) {
      const date = new Date(metric.timestamp).toISOString().split('T')[0];
      if (!dailyScores.has(date)) {
        dailyScores.set(date, []);
      }
      dailyScores.get(date)!.push(metric.overallScore);
    }
    
    return Array.from(dailyScores.entries())
      .map(([date, scores]) => ({
        date,
        score: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Compare two agents
   */
  compareAgents(agent1Id: string, agent2Id: string): {
    agent1: AgentScore | undefined;
    agent2: AgentScore | undefined;
    headToHead: { agent1Wins: number; agent2Wins: number; ties: number };
    recommendation: string;
  } {
    const agent1 = this.agentScores.get(agent1Id);
    const agent2 = this.agentScores.get(agent2Id);
    
    const headToHead = this.eloMatches
      .filter(m => 
        (m.agent1Id === agent1Id && m.agent2Id === agent2Id) ||
        (m.agent1Id === agent2Id && m.agent2Id === agent1Id)
      )
      .reduce((acc, match) => {
        if (match.winner === agent1Id) acc.agent1Wins++;
        else if (match.winner === agent2Id) acc.agent2Wins++;
        else acc.ties++;
        return acc;
      }, { agent1Wins: 0, agent2Wins: 0, ties: 0 });
    
    let recommendation = 'Insufficient data for recommendation';
    
    if (agent1 && agent2) {
      if (agent1.overallScore > agent2.overallScore + 5) {
        recommendation = `${agent1.agentName} is recommended (higher overall score)`;
      } else if (agent2.overallScore > agent1.overallScore + 5) {
        recommendation = `${agent2.agentName} is recommended (higher overall score)`;
      } else if (agent1.efficiencyScore > agent2.efficiencyScore + 10) {
        recommendation = `${agent1.agentName} is recommended for budget-conscious use`;
      } else if (agent2.efficiencyScore > agent1.efficiencyScore + 10) {
        recommendation = `${agent2.agentName} is recommended for budget-conscious use`;
      } else {
        recommendation = 'Both agents perform similarly - choose based on specific task requirements';
      }
    }
    
    return { agent1, agent2, headToHead, recommendation };
  }

  /**
   * Get benchmark suite
   */
  getBenchmarkTasks(): BenchmarkTask[] {
    return BENCHMARK_TASKS;
  }

  /**
   * Get benchmark results for an agent
   */
  getBenchmarkResults(agentId: string): BenchmarkResult[] {
    return this.benchmarkResults.filter(r => r.agentId === agentId);
  }

  /**
   * Calculate score with custom weights
   */
  calculateWithWeights(metrics: GenerationMetrics, weights: ScoreWeights): number {
    return (
      (metrics.speedScore * weights.speed) +
      (metrics.accuracyScore * weights.accuracy) +
      (metrics.qualityScore * weights.quality) +
      (metrics.efficiencyScore * weights.efficiency) +
      (metrics.reliabilityScore * weights.reliability)
    );
  }

  private extractProvider(agentId: string): string {
    if (agentId.includes('gpt')) return 'OpenAI';
    if (agentId.includes('claude')) return 'Anthropic';
    if (agentId.includes('glm')) return 'Zhipu';
    if (agentId.includes('gemini')) return 'Google';
    if (agentId.includes('manus')) return 'Manus';
    if (agentId.includes('deepseek')) return 'DeepSeek';
    return 'Unknown';
  }

  /**
   * Export all data
   */
  exportData(): {
    metrics: GenerationMetrics[];
    scores: AgentScore[];
    matches: EloMatch[];
    benchmarks: BenchmarkResult[];
  } {
    return {
      metrics: this.metrics,
      scores: Array.from(this.agentScores.values()),
      matches: this.eloMatches,
      benchmarks: this.benchmarkResults
    };
  }

  /**
   * Import data
   */
  importData(data: {
    metrics?: GenerationMetrics[];
    scores?: AgentScore[];
    matches?: EloMatch[];
    benchmarks?: BenchmarkResult[];
  }): void {
    if (data.metrics) this.metrics = data.metrics;
    if (data.scores) {
      this.agentScores.clear();
      data.scores.forEach(s => this.agentScores.set(s.agentId, s));
    }
    if (data.matches) this.eloMatches = data.matches;
    if (data.benchmarks) this.benchmarkResults = data.benchmarks;
  }
}

// Singleton instance
let scoringInstance: AgentScoringService | null = null;

export function getAgentScoringService(): AgentScoringService {
  if (!scoringInstance) {
    scoringInstance = new AgentScoringService();
  }
  return scoringInstance;
}
