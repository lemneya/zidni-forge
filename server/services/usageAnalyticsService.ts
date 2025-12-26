/**
 * Usage Analytics Service
 * Track API calls, costs, and usage patterns
 */

import { getDb } from '../db';
import { usageAnalytics, dailyUsageSummary, type UsageAnalytics, type DailyUsageSummary } from '../../drizzle/schema';
import { eq, desc, and, gte, lte, sql, between } from 'drizzle-orm';

export type ProviderType = 'llm' | 'voice' | 'image' | 'video' | 'music' | 'execution';

export interface TrackUsageInput {
  userId: number;
  providerType: ProviderType;
  providerId: string;
  providerName: string;
  operation: string;
  inputTokens?: number;
  outputTokens?: number;
  durationMs?: number;
  costUsd: number;
  projectId?: number;
  generationId?: number;
  status?: 'success' | 'error' | 'pending';
  errorMessage?: string;
  metadata?: Record<string, any>;
}

export interface UsageStats {
  totalCalls: number;
  totalCost: number;
  totalTokens: number;
  byProvider: { providerId: string; providerName: string; calls: number; cost: number }[];
  byType: { type: ProviderType; calls: number; cost: number }[];
  recentActivity: UsageAnalytics[];
}

export interface DailyStats {
  date: string;
  llmCalls: number;
  voiceCalls: number;
  imageCalls: number;
  videoCalls: number;
  musicCalls: number;
  executionCalls: number;
  totalCost: number;
}

/**
 * Track a single API usage event
 */
export async function trackUsage(input: TrackUsageInput): Promise<UsageAnalytics> {
  const db = await getDb();
  
  const [result] = await db!.insert(usageAnalytics).values({
    userId: input.userId,
    providerType: input.providerType,
    providerId: input.providerId,
    providerName: input.providerName,
    operation: input.operation,
    inputTokens: input.inputTokens || null,
    outputTokens: input.outputTokens || null,
    durationMs: input.durationMs || null,
    costUsd: String(input.costUsd),
    projectId: input.projectId || null,
    generationId: input.generationId || null,
    status: input.status || 'success',
    errorMessage: input.errorMessage || null,
    metadata: input.metadata || null,
  });

  // Fetch and return the created record
  const [created] = await db!
    .select()
    .from(usageAnalytics)
    .where(eq(usageAnalytics.id, result.insertId))
    .limit(1);

  // Update daily summary
  await updateDailySummary(input.userId, input.providerType, input.costUsd);

  return created;
}

/**
 * Update daily usage summary (called after each usage event)
 */
async function updateDailySummary(userId: number, providerType: ProviderType, costUsd: number): Promise<void> {
  const db = await getDb();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Check if summary exists for today
  const [existing] = await db!
    .select()
    .from(dailyUsageSummary)
    .where(and(
      eq(dailyUsageSummary.userId, userId),
      eq(dailyUsageSummary.date, today)
    ))
    .limit(1);

  if (existing) {
    // Update existing summary
    const updates: Record<string, any> = {
      totalCostUsd: sql`${dailyUsageSummary.totalCostUsd} + ${costUsd}`,
    };

    // Increment the appropriate counter
    switch (providerType) {
      case 'llm':
        updates.llmCalls = sql`${dailyUsageSummary.llmCalls} + 1`;
        updates.llmCostUsd = sql`${dailyUsageSummary.llmCostUsd} + ${costUsd}`;
        break;
      case 'voice':
        updates.voiceCalls = sql`${dailyUsageSummary.voiceCalls} + 1`;
        updates.voiceCostUsd = sql`${dailyUsageSummary.voiceCostUsd} + ${costUsd}`;
        break;
      case 'image':
        updates.imageCalls = sql`${dailyUsageSummary.imageCalls} + 1`;
        updates.imageCostUsd = sql`${dailyUsageSummary.imageCostUsd} + ${costUsd}`;
        break;
      case 'video':
        updates.videoCalls = sql`${dailyUsageSummary.videoCalls} + 1`;
        updates.videoCostUsd = sql`${dailyUsageSummary.videoCostUsd} + ${costUsd}`;
        break;
      case 'music':
        updates.musicCalls = sql`${dailyUsageSummary.musicCalls} + 1`;
        updates.musicCostUsd = sql`${dailyUsageSummary.musicCostUsd} + ${costUsd}`;
        break;
      case 'execution':
        updates.executionCalls = sql`${dailyUsageSummary.executionCalls} + 1`;
        break;
    }

    await db!
      .update(dailyUsageSummary)
      .set(updates)
      .where(eq(dailyUsageSummary.id, existing.id));
  } else {
    // Create new summary for today
    const newSummary: any = {
      userId,
      date: today,
      llmCalls: providerType === 'llm' ? 1 : 0,
      voiceCalls: providerType === 'voice' ? 1 : 0,
      imageCalls: providerType === 'image' ? 1 : 0,
      videoCalls: providerType === 'video' ? 1 : 0,
      musicCalls: providerType === 'music' ? 1 : 0,
      executionCalls: providerType === 'execution' ? 1 : 0,
      llmCostUsd: providerType === 'llm' ? String(costUsd) : '0',
      voiceCostUsd: providerType === 'voice' ? String(costUsd) : '0',
      imageCostUsd: providerType === 'image' ? String(costUsd) : '0',
      videoCostUsd: providerType === 'video' ? String(costUsd) : '0',
      musicCostUsd: providerType === 'music' ? String(costUsd) : '0',
      totalCostUsd: String(costUsd),
      totalInputTokens: 0,
      totalOutputTokens: 0,
    };

    await db!.insert(dailyUsageSummary).values(newSummary);
  }
}

/**
 * Get usage statistics for a user
 */
export async function getUserUsageStats(
  userId: number,
  options?: {
    startDate?: Date;
    endDate?: Date;
    providerType?: ProviderType;
  }
): Promise<UsageStats> {
  const db = await getDb();
  
  // Build where conditions
  const conditions = [eq(usageAnalytics.userId, userId)];
  if (options?.startDate) {
    conditions.push(gte(usageAnalytics.createdAt, options.startDate));
  }
  if (options?.endDate) {
    conditions.push(lte(usageAnalytics.createdAt, options.endDate));
  }
  if (options?.providerType) {
    conditions.push(eq(usageAnalytics.providerType, options.providerType));
  }

  // Get totals
  const [totals] = await db!
    .select({
      totalCalls: sql<number>`count(*)`,
      totalCost: sql<number>`sum(${usageAnalytics.costUsd})`,
      totalTokens: sql<number>`sum(COALESCE(${usageAnalytics.inputTokens}, 0) + COALESCE(${usageAnalytics.outputTokens}, 0))`,
    })
    .from(usageAnalytics)
    .where(and(...conditions));

  // Get by provider
  const byProvider = await db!
    .select({
      providerId: usageAnalytics.providerId,
      providerName: usageAnalytics.providerName,
      calls: sql<number>`count(*)`,
      cost: sql<number>`sum(${usageAnalytics.costUsd})`,
    })
    .from(usageAnalytics)
    .where(and(...conditions))
    .groupBy(usageAnalytics.providerId, usageAnalytics.providerName)
    .orderBy(desc(sql`count(*)`))
    .limit(10);

  // Get by type
  const byType = await db!
    .select({
      type: usageAnalytics.providerType,
      calls: sql<number>`count(*)`,
      cost: sql<number>`sum(${usageAnalytics.costUsd})`,
    })
    .from(usageAnalytics)
    .where(and(...conditions))
    .groupBy(usageAnalytics.providerType);

  // Get recent activity
  const recentActivity = await db!
    .select()
    .from(usageAnalytics)
    .where(and(...conditions))
    .orderBy(desc(usageAnalytics.createdAt))
    .limit(20);

  return {
    totalCalls: Number(totals?.totalCalls || 0),
    totalCost: Number(totals?.totalCost || 0),
    totalTokens: Number(totals?.totalTokens || 0),
    byProvider: byProvider.map((p) => ({
      providerId: p.providerId,
      providerName: p.providerName,
      calls: Number(p.calls),
      cost: Number(p.cost),
    })),
    byType: byType.map((t) => ({
      type: t.type as ProviderType,
      calls: Number(t.calls),
      cost: Number(t.cost),
    })),
    recentActivity,
  };
}

/**
 * Get daily usage stats for charts
 */
export async function getDailyUsageStats(
  userId: number,
  days: number = 30
): Promise<DailyStats[]> {
  const db = await getDb();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  const summaries = await db!
    .select()
    .from(dailyUsageSummary)
    .where(and(
      eq(dailyUsageSummary.userId, userId),
      gte(dailyUsageSummary.date, startDate)
    ))
    .orderBy(dailyUsageSummary.date);

  return summaries.map((s) => ({
    date: s.date.toISOString().split('T')[0],
    llmCalls: s.llmCalls,
    voiceCalls: s.voiceCalls,
    imageCalls: s.imageCalls,
    videoCalls: s.videoCalls,
    musicCalls: s.musicCalls,
    executionCalls: s.executionCalls,
    totalCost: Number(s.totalCostUsd),
  }));
}

/**
 * Get spending breakdown by provider for a time period
 */
export async function getSpendingBreakdown(
  userId: number,
  startDate?: Date,
  endDate?: Date
): Promise<{ providerId: string; providerName: string; providerType: ProviderType; totalCost: number; percentage: number }[]> {
  const db = await getDb();
  
  const conditions = [eq(usageAnalytics.userId, userId)];
  if (startDate) conditions.push(gte(usageAnalytics.createdAt, startDate));
  if (endDate) conditions.push(lte(usageAnalytics.createdAt, endDate));

  const breakdown = await db!
    .select({
      providerId: usageAnalytics.providerId,
      providerName: usageAnalytics.providerName,
      providerType: usageAnalytics.providerType,
      totalCost: sql<number>`sum(${usageAnalytics.costUsd})`,
    })
    .from(usageAnalytics)
    .where(and(...conditions))
    .groupBy(usageAnalytics.providerId, usageAnalytics.providerName, usageAnalytics.providerType)
    .orderBy(desc(sql`sum(${usageAnalytics.costUsd})`));

  const totalSpending = breakdown.reduce((sum, b) => sum + Number(b.totalCost), 0);

  return breakdown.map((b) => ({
    providerId: b.providerId,
    providerName: b.providerName,
    providerType: b.providerType as ProviderType,
    totalCost: Number(b.totalCost),
    percentage: totalSpending > 0 ? (Number(b.totalCost) / totalSpending) * 100 : 0,
  }));
}

/**
 * Get total spending for current month
 */
export async function getCurrentMonthSpending(userId: number): Promise<number> {
  const db = await getDb();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [result] = await db!
    .select({
      total: sql<number>`sum(${usageAnalytics.costUsd})`,
    })
    .from(usageAnalytics)
    .where(and(
      eq(usageAnalytics.userId, userId),
      gte(usageAnalytics.createdAt, startOfMonth)
    ));

  return Number(result?.total || 0);
}

/**
 * Export usage data as JSON
 */
export async function exportUsageData(
  userId: number,
  startDate?: Date,
  endDate?: Date
): Promise<UsageAnalytics[]> {
  const db = await getDb();
  
  const conditions = [eq(usageAnalytics.userId, userId)];
  if (startDate) conditions.push(gte(usageAnalytics.createdAt, startDate));
  if (endDate) conditions.push(lte(usageAnalytics.createdAt, endDate));

  return db!
    .select()
    .from(usageAnalytics)
    .where(and(...conditions))
    .orderBy(desc(usageAnalytics.createdAt));
}
