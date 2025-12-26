/**
 * LLM Metrics Tracking Service
 * Tracks real-time performance metrics for LLM generations
 */

export interface GenerationMetrics {
  id: string;
  agentId: string;
  agentName: string;
  provider: string;
  model: string;
  
  // Timing metrics
  startTime: number;
  firstTokenTime: number | null;
  endTime: number | null;
  ttft: number | null; // Time to First Token (ms)
  totalLatency: number | null; // Total generation time (ms)
  
  // Token metrics
  inputTokens: number;
  outputTokens: number;
  tokensPerSecond: number | null;
  
  // Cost metrics
  inputCost: number;
  outputCost: number;
  totalCost: number;
  
  // Quality metrics
  success: boolean;
  errorType: string | null;
  errorMessage: string | null;
  
  // Task context
  taskType: string;
  taskDescription: string;
  sessionId: string | null;
  
  // Metadata
  timestamp: number;
}

export interface AggregatedMetrics {
  agentId: string;
  agentName: string;
  provider: string;
  
  // Averages
  avgTtft: number;
  avgLatency: number;
  avgTps: number;
  avgCostPerTask: number;
  
  // Totals
  totalGenerations: number;
  totalTokens: number;
  totalCost: number;
  
  // Success rates
  successRate: number;
  firstTrySuccessRate: number;
  
  // Trends
  recentTrend: 'up' | 'down' | 'stable';
  last7DaysGenerations: number;
  
  // Rankings
  speedRank: number;
  accuracyRank: number;
  efficiencyRank: number;
}

export interface MetricsSnapshot {
  timestamp: number;
  metrics: GenerationMetrics;
}

// Provider pricing (per 1M tokens)
const PROVIDER_PRICING: Record<string, { input: number; output: number }> = {
  'gpt-4o': { input: 2.50, output: 10.00 },
  'gpt-4o-mini': { input: 0.15, output: 0.60 },
  'claude-sonnet': { input: 3.00, output: 15.00 },
  'claude-haiku': { input: 0.25, output: 1.25 },
  'glm-4': { input: 0.10, output: 0.10 },
  'glm-4-flash': { input: 0.01, output: 0.01 },
  'deepseek-v3': { input: 0.14, output: 0.28 },
  'gemini-pro': { input: 0.50, output: 1.50 },
  'manus': { input: 0, output: 0 }, // Free built-in
};

class LLMMetricsService {
  private metrics: GenerationMetrics[] = [];
  private activeGenerations: Map<string, GenerationMetrics> = new Map();
  private listeners: Set<(metrics: GenerationMetrics) => void> = new Set();
  private storageKey = 'zidni_llm_metrics';

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Start tracking a new generation
   */
  startGeneration(params: {
    agentId: string;
    agentName: string;
    provider: string;
    model: string;
    taskType: string;
    taskDescription: string;
    sessionId?: string;
    inputTokens?: number;
  }): string {
    const id = `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const metrics: GenerationMetrics = {
      id,
      agentId: params.agentId,
      agentName: params.agentName,
      provider: params.provider,
      model: params.model,
      startTime: Date.now(),
      firstTokenTime: null,
      endTime: null,
      ttft: null,
      totalLatency: null,
      inputTokens: params.inputTokens || 0,
      outputTokens: 0,
      tokensPerSecond: null,
      inputCost: 0,
      outputCost: 0,
      totalCost: 0,
      success: false,
      errorType: null,
      errorMessage: null,
      taskType: params.taskType,
      taskDescription: params.taskDescription,
      sessionId: params.sessionId || null,
      timestamp: Date.now()
    };

    this.activeGenerations.set(id, metrics);
    return id;
  }

  /**
   * Record first token received
   */
  recordFirstToken(generationId: string): void {
    const metrics = this.activeGenerations.get(generationId);
    if (metrics && !metrics.firstTokenTime) {
      metrics.firstTokenTime = Date.now();
      metrics.ttft = metrics.firstTokenTime - metrics.startTime;
    }
  }

  /**
   * Update token count during streaming
   */
  updateTokens(generationId: string, outputTokens: number): void {
    const metrics = this.activeGenerations.get(generationId);
    if (metrics) {
      metrics.outputTokens = outputTokens;
      
      // Calculate TPS if we have timing data
      if (metrics.firstTokenTime) {
        const elapsed = (Date.now() - metrics.firstTokenTime) / 1000;
        if (elapsed > 0) {
          metrics.tokensPerSecond = outputTokens / elapsed;
        }
      }
    }
  }

  /**
   * Complete a generation (success)
   */
  completeGeneration(generationId: string, params: {
    outputTokens: number;
    inputTokens?: number;
  }): GenerationMetrics | null {
    const metrics = this.activeGenerations.get(generationId);
    if (!metrics) return null;

    metrics.endTime = Date.now();
    metrics.totalLatency = metrics.endTime - metrics.startTime;
    metrics.outputTokens = params.outputTokens;
    if (params.inputTokens) metrics.inputTokens = params.inputTokens;
    metrics.success = true;

    // Calculate final TPS
    if (metrics.firstTokenTime && metrics.outputTokens > 0) {
      const streamTime = (metrics.endTime - metrics.firstTokenTime) / 1000;
      if (streamTime > 0) {
        metrics.tokensPerSecond = metrics.outputTokens / streamTime;
      }
    }

    // Calculate costs
    const pricing = PROVIDER_PRICING[metrics.model] || PROVIDER_PRICING['manus'];
    metrics.inputCost = (metrics.inputTokens / 1_000_000) * pricing.input;
    metrics.outputCost = (metrics.outputTokens / 1_000_000) * pricing.output;
    metrics.totalCost = metrics.inputCost + metrics.outputCost;

    this.finalizeGeneration(generationId, metrics);
    return metrics;
  }

  /**
   * Record a failed generation
   */
  failGeneration(generationId: string, error: {
    type: string;
    message: string;
  }): GenerationMetrics | null {
    const metrics = this.activeGenerations.get(generationId);
    if (!metrics) return null;

    metrics.endTime = Date.now();
    metrics.totalLatency = metrics.endTime - metrics.startTime;
    metrics.success = false;
    metrics.errorType = error.type;
    metrics.errorMessage = error.message;

    this.finalizeGeneration(generationId, metrics);
    return metrics;
  }

  private finalizeGeneration(generationId: string, metrics: GenerationMetrics): void {
    this.activeGenerations.delete(generationId);
    this.metrics.push(metrics);
    this.saveToStorage();
    this.notifyListeners(metrics);
  }

  /**
   * Get aggregated metrics for an agent
   */
  getAgentMetrics(agentId: string): AggregatedMetrics | null {
    const agentMetrics = this.metrics.filter(m => m.agentId === agentId);
    if (agentMetrics.length === 0) return null;

    const successfulMetrics = agentMetrics.filter(m => m.success);
    const last7Days = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentMetrics = agentMetrics.filter(m => m.timestamp > last7Days);

    // Calculate averages from successful generations
    const avgTtft = successfulMetrics.length > 0
      ? successfulMetrics.reduce((sum, m) => sum + (m.ttft || 0), 0) / successfulMetrics.length
      : 0;
    
    const avgLatency = successfulMetrics.length > 0
      ? successfulMetrics.reduce((sum, m) => sum + (m.totalLatency || 0), 0) / successfulMetrics.length
      : 0;

    const avgTps = successfulMetrics.length > 0
      ? successfulMetrics.reduce((sum, m) => sum + (m.tokensPerSecond || 0), 0) / successfulMetrics.length
      : 0;

    const totalCost = agentMetrics.reduce((sum, m) => sum + m.totalCost, 0);
    const avgCostPerTask = agentMetrics.length > 0 ? totalCost / agentMetrics.length : 0;

    // Calculate trends
    const previousPeriod = agentMetrics.filter(
      m => m.timestamp > last7Days - 7 * 24 * 60 * 60 * 1000 && m.timestamp <= last7Days
    );
    
    let recentTrend: 'up' | 'down' | 'stable' = 'stable';
    if (recentMetrics.length > previousPeriod.length * 1.1) {
      recentTrend = 'up';
    } else if (recentMetrics.length < previousPeriod.length * 0.9) {
      recentTrend = 'down';
    }

    return {
      agentId,
      agentName: agentMetrics[0]?.agentName || agentId,
      provider: agentMetrics[0]?.provider || 'unknown',
      avgTtft,
      avgLatency,
      avgTps,
      avgCostPerTask,
      totalGenerations: agentMetrics.length,
      totalTokens: agentMetrics.reduce((sum, m) => sum + m.inputTokens + m.outputTokens, 0),
      totalCost,
      successRate: agentMetrics.length > 0 
        ? (successfulMetrics.length / agentMetrics.length) * 100 
        : 0,
      firstTrySuccessRate: this.calculateFirstTrySuccessRate(agentId),
      recentTrend,
      last7DaysGenerations: recentMetrics.length,
      speedRank: 0, // Will be calculated in getLeaderboardData
      accuracyRank: 0,
      efficiencyRank: 0
    };
  }

  private calculateFirstTrySuccessRate(agentId: string): number {
    // Group by session and check if first attempt was successful
    const agentMetrics = this.metrics.filter(m => m.agentId === agentId);
    const sessions = new Map<string, GenerationMetrics[]>();
    
    for (const m of agentMetrics) {
      const sessionId = m.sessionId || m.id;
      if (!sessions.has(sessionId)) {
        sessions.set(sessionId, []);
      }
      sessions.get(sessionId)!.push(m);
    }

    let firstTrySuccesses = 0;
    Array.from(sessions.values()).forEach(sessionMetrics => {
      const sorted = sessionMetrics.sort((a: GenerationMetrics, b: GenerationMetrics) => a.timestamp - b.timestamp);
      if (sorted[0]?.success) firstTrySuccesses++;
    });

    return sessions.size > 0 ? (firstTrySuccesses / sessions.size) * 100 : 0;
  }

  /**
   * Get leaderboard data with rankings
   */
  getLeaderboardData(): AggregatedMetrics[] {
    const agentIds = Array.from(new Set(this.metrics.map(m => m.agentId)));
    const aggregated = agentIds
      .map(id => this.getAgentMetrics(id))
      .filter((m): m is AggregatedMetrics => m !== null);

    // Calculate rankings
    const bySpeed = [...aggregated].sort((a, b) => a.avgLatency - b.avgLatency);
    const byAccuracy = [...aggregated].sort((a, b) => b.successRate - a.successRate);
    const byEfficiency = [...aggregated].sort((a, b) => a.avgCostPerTask - b.avgCostPerTask);

    for (let i = 0; i < aggregated.length; i++) {
      const agent = aggregated[i];
      agent.speedRank = bySpeed.findIndex(a => a.agentId === agent.agentId) + 1;
      agent.accuracyRank = byAccuracy.findIndex(a => a.agentId === agent.agentId) + 1;
      agent.efficiencyRank = byEfficiency.findIndex(a => a.agentId === agent.agentId) + 1;
    }

    return aggregated;
  }

  /**
   * Get recent metrics for display
   */
  getRecentMetrics(limit: number = 50): GenerationMetrics[] {
    return [...this.metrics]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Get metrics summary for dashboard
   */
  getSummary(): {
    totalGenerations: number;
    successfulGenerations: number;
    totalTokens: number;
    totalCost: number;
    avgLatency: number;
    avgTps: number;
  } {
    const successful = this.metrics.filter(m => m.success);
    
    return {
      totalGenerations: this.metrics.length,
      successfulGenerations: successful.length,
      totalTokens: this.metrics.reduce((sum, m) => sum + m.inputTokens + m.outputTokens, 0),
      totalCost: this.metrics.reduce((sum, m) => sum + m.totalCost, 0),
      avgLatency: successful.length > 0
        ? successful.reduce((sum, m) => sum + (m.totalLatency || 0), 0) / successful.length
        : 0,
      avgTps: successful.length > 0
        ? successful.reduce((sum, m) => sum + (m.tokensPerSecond || 0), 0) / successful.length
        : 0
    };
  }

  /**
   * Subscribe to metric updates
   */
  subscribe(callback: (metrics: GenerationMetrics) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners(metrics: GenerationMetrics): void {
    this.listeners.forEach(listener => listener(metrics));
  }

  /**
   * Clear all metrics
   */
  clearMetrics(): void {
    this.metrics = [];
    this.activeGenerations.clear();
    this.saveToStorage();
  }

  /**
   * Export metrics as JSON
   */
  exportMetrics(): string {
    return JSON.stringify({
      exportedAt: Date.now(),
      version: '1.0.0',
      metrics: this.metrics,
      summary: this.getSummary()
    }, null, 2);
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const data = JSON.parse(stored);
        this.metrics = data.metrics || [];
      }
    } catch (e) {
      console.error('Failed to load metrics from storage:', e);
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        metrics: this.metrics.slice(-1000) // Keep last 1000 metrics
      }));
    } catch (e) {
      console.error('Failed to save metrics to storage:', e);
    }
  }
}

// Singleton instance
let metricsServiceInstance: LLMMetricsService | null = null;

export function getLLMMetricsService(): LLMMetricsService {
  if (!metricsServiceInstance) {
    metricsServiceInstance = new LLMMetricsService();
  }
  return metricsServiceInstance;
}

export { LLMMetricsService };
