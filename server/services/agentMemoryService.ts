/**
 * Agent Memory Service
 * Handles conversation history, preferences, and context persistence
 */

import { getDb } from '../db';
import { 
  agentMemory, agentPreferences, agentContext, agentThoughts,
  InsertAgentMemory, InsertAgentPreference, InsertAgentContext, InsertAgentThought
} from '../../drizzle/schema';
import { eq, and, desc, sql, like, gte, lte } from 'drizzle-orm';

// Types
export interface ConversationMessage {
  id: number;
  role: 'user' | 'agent' | 'council' | 'system';
  content: string;
  command?: string;
  taskId?: string;
  confidence?: number;
  createdAt: Date;
}

export interface UserPreference {
  category: string;
  key: string;
  value: string;
  confidence: number;
  occurrences: number;
}

export interface ContextItem {
  id: number;
  type: string;
  title: string;
  content: string;
  importance: string;
  tags: string[];
  createdAt: Date;
}

export interface ThoughtStreamItem {
  id: number;
  type: string;
  content: string;
  status: string;
  confidence?: number;
  progress: number | null;
  userFeedback?: string;
  startedAt: Date;
  completedAt?: Date;
}

// Memory Operations

/**
 * Store a conversation message
 */
export async function storeMessage(
  userId: number,
  sessionId: string,
  message: {
    role: 'user' | 'agent' | 'council' | 'system';
    content: string;
    command?: string;
    taskId?: string;
    stepId?: string;
    confidence?: number;
    metadata?: Record<string, unknown>;
  }
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(agentMemory).values({
    userId,
    sessionId,
    role: message.role,
    content: message.content,
    command: message.command,
    taskId: message.taskId,
    stepId: message.stepId,
    confidence: message.confidence?.toString(),
    metadata: message.metadata
  });
  
  return Number((result as any)[0]?.insertId || 0);
}

/**
 * Get conversation history for a session
 */
export async function getSessionHistory(
  userId: number,
  sessionId: string,
  limit: number = 50
): Promise<ConversationMessage[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const messages = await db.select()
    .from(agentMemory)
    .where(and(
      eq(agentMemory.userId, userId),
      eq(agentMemory.sessionId, sessionId)
    ))
    .orderBy(desc(agentMemory.createdAt))
    .limit(limit);
  
  return messages.map(m => ({
    id: m.id,
    role: m.role,
    content: m.content,
    command: m.command || undefined,
    taskId: m.taskId || undefined,
    confidence: m.confidence ? parseFloat(m.confidence) : undefined,
    createdAt: m.createdAt
  })).reverse();
}

/**
 * Get recent conversation context across sessions
 */
export async function getRecentContext(
  userId: number,
  limit: number = 20
): Promise<ConversationMessage[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const messages = await db.select()
    .from(agentMemory)
    .where(eq(agentMemory.userId, userId))
    .orderBy(desc(agentMemory.createdAt))
    .limit(limit);
  
  return messages.map(m => ({
    id: m.id,
    role: m.role,
    content: m.content,
    command: m.command || undefined,
    taskId: m.taskId || undefined,
    confidence: m.confidence ? parseFloat(m.confidence) : undefined,
    createdAt: m.createdAt
  })).reverse();
}

/**
 * Search conversation history
 */
export async function searchMemory(
  userId: number,
  query: string,
  limit: number = 20
): Promise<ConversationMessage[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const messages = await db.select()
    .from(agentMemory)
    .where(and(
      eq(agentMemory.userId, userId),
      like(agentMemory.content, `%${query}%`)
    ))
    .orderBy(desc(agentMemory.createdAt))
    .limit(limit);
  
  return messages.map(m => ({
    id: m.id,
    role: m.role,
    content: m.content,
    command: m.command || undefined,
    taskId: m.taskId || undefined,
    confidence: m.confidence ? parseFloat(m.confidence) : undefined,
    createdAt: m.createdAt
  }));
}

// Preference Operations

/**
 * Learn or update a user preference
 */
export async function learnPreference(
  userId: number,
  preference: {
    category: 'coding_style' | 'framework' | 'language' | 'architecture' | 
              'ui_preference' | 'communication' | 'workflow' | 'tools';
    key: string;
    value: string;
    source?: 'explicit' | 'inferred' | 'default';
    confidence?: number;
  }
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  // Check if preference exists
  const existing = await db.select()
    .from(agentPreferences)
    .where(and(
      eq(agentPreferences.userId, userId),
      eq(agentPreferences.category, preference.category),
      eq(agentPreferences.key, preference.key)
    ))
    .limit(1);
  
  if (existing.length > 0) {
    // Update existing preference
    const currentConfidence = parseFloat(existing[0].confidence);
    const newConfidence = preference.confidence || 0.5;
    
    // Increase confidence with each occurrence
    const updatedConfidence = Math.min(1, currentConfidence + (newConfidence * 0.1));
    
    await db.update(agentPreferences)
      .set({
        value: preference.value,
        confidence: updatedConfidence.toString(),
        occurrences: existing[0].occurrences + 1,
        lastUsed: new Date(),
        source: preference.source || existing[0].source
      })
      .where(eq(agentPreferences.id, existing[0].id));
  } else {
    // Create new preference
    await db.insert(agentPreferences).values({
      userId,
      category: preference.category,
      key: preference.key,
      value: preference.value,
      confidence: (preference.confidence || 0.5).toString(),
      occurrences: 1,
      source: preference.source || 'inferred'
    });
  }
}

/**
 * Get user preferences by category
 */
export async function getPreferences(
  userId: number,
  category?: string
): Promise<UserPreference[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  let query = db.select()
    .from(agentPreferences)
    .where(eq(agentPreferences.userId, userId));
  
  if (category) {
    query = db.select()
      .from(agentPreferences)
      .where(and(
        eq(agentPreferences.userId, userId),
        eq(agentPreferences.category, category as any)
      ));
  }
  
  const prefs = await query.orderBy(desc(agentPreferences.confidence));
  
  return prefs.map(p => ({
    category: p.category,
    key: p.key,
    value: p.value,
    confidence: parseFloat(p.confidence),
    occurrences: p.occurrences
  }));
}

/**
 * Get all preferences as a summary for context
 */
export async function getPreferenceSummary(userId: number): Promise<Record<string, Record<string, string>>> {
  const prefs = await getPreferences(userId);
  
  const summary: Record<string, Record<string, string>> = {};
  
  for (const pref of prefs) {
    if (!summary[pref.category]) {
      summary[pref.category] = {};
    }
    // Only include high-confidence preferences
    if (pref.confidence >= 0.6) {
      summary[pref.category][pref.key] = pref.value;
    }
  }
  
  return summary;
}

// Context Operations

/**
 * Store important context for future recall
 */
export async function storeContext(
  userId: number,
  context: {
    type: 'project_info' | 'code_snippet' | 'decision' | 'error_fix' |
          'user_feedback' | 'successful_pattern' | 'failed_pattern';
    title: string;
    content: string;
    importance?: 'low' | 'medium' | 'high' | 'critical';
    tags?: string[];
    projectId?: number;
    sessionId?: string;
    expiresAt?: Date;
  }
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(agentContext).values({
    userId,
    contextType: context.type,
    title: context.title,
    content: context.content,
    importance: context.importance || 'medium',
    tags: context.tags || [],
    projectId: context.projectId,
    sessionId: context.sessionId,
    expiresAt: context.expiresAt
  });
  
  return Number((result as any)[0]?.insertId || 0);
}

/**
 * Recall relevant context
 */
export async function recallContext(
  userId: number,
  options: {
    type?: string;
    tags?: string[];
    projectId?: number;
    importance?: string;
    limit?: number;
  } = {}
): Promise<ContextItem[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const conditions = [eq(agentContext.userId, userId)];
  
  if (options.type) {
    conditions.push(eq(agentContext.contextType, options.type as any));
  }
  
  if (options.projectId) {
    conditions.push(eq(agentContext.projectId, options.projectId));
  }
  
  if (options.importance) {
    conditions.push(eq(agentContext.importance, options.importance as any));
  }
  
  const items = await db.select()
    .from(agentContext)
    .where(and(...conditions))
    .orderBy(desc(agentContext.createdAt))
    .limit(options.limit || 20);
  
  return items.map(item => ({
    id: item.id,
    type: item.contextType,
    title: item.title,
    content: item.content,
    importance: item.importance,
    tags: (item.tags as string[]) || [],
    createdAt: item.createdAt
  }));
}

/**
 * Search context by tags or content
 */
export async function searchContext(
  userId: number,
  query: string,
  limit: number = 10
): Promise<ContextItem[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const items = await db.select()
    .from(agentContext)
    .where(and(
      eq(agentContext.userId, userId),
      sql`(${agentContext.title} LIKE ${`%${query}%`} OR ${agentContext.content} LIKE ${`%${query}%`})`
    ))
    .orderBy(desc(agentContext.createdAt))
    .limit(limit);
  
  return items.map(item => ({
    id: item.id,
    type: item.contextType,
    title: item.title,
    content: item.content,
    importance: item.importance,
    tags: (item.tags as string[]) || [],
    createdAt: item.createdAt
  }));
}

// Thought Stream Operations (Collaborative Mode)

/**
 * Start a new thought
 */
export async function startThought(
  userId: number,
  sessionId: string,
  taskId: string,
  thought: {
    type: 'planning' | 'reasoning' | 'researching' | 'coding' |
          'debugging' | 'validating' | 'waiting' | 'asking';
    content: string;
    confidence?: number;
  }
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(agentThoughts).values({
    userId,
    sessionId,
    taskId,
    thoughtType: thought.type,
    content: thought.content,
    status: 'active',
    confidence: thought.confidence?.toString(),
    progress: 0
  });
  
  return Number((result as any)[0]?.insertId || 0);
}

/**
 * Update thought progress
 */
export async function updateThoughtProgress(
  thoughtId: number,
  progress: number,
  content?: string
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const updates: Record<string, unknown> = { progress };
  if (content) {
    updates.content = content;
  }
  
  await db.update(agentThoughts)
    .set(updates)
    .where(eq(agentThoughts.id, thoughtId));
}

/**
 * Complete a thought
 */
export async function completeThought(
  thoughtId: number,
  status: 'completed' | 'cancelled' = 'completed'
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.update(agentThoughts)
    .set({
      status,
      progress: status === 'completed' ? 100 : undefined,
      completedAt: new Date()
    })
    .where(eq(agentThoughts.id, thoughtId));
}

/**
 * Record user feedback on a thought
 */
export async function recordThoughtFeedback(
  thoughtId: number,
  feedback: 'accepted' | 'rejected' | 'modified',
  comment?: string
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.update(agentThoughts)
    .set({
      userFeedback: feedback,
      userComment: comment
    })
    .where(eq(agentThoughts.id, thoughtId));
}

/**
 * Get thought stream for a task
 */
export async function getThoughtStream(
  userId: number,
  sessionId: string,
  taskId: string
): Promise<ThoughtStreamItem[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const thoughts = await db.select()
    .from(agentThoughts)
    .where(and(
      eq(agentThoughts.userId, userId),
      eq(agentThoughts.sessionId, sessionId),
      eq(agentThoughts.taskId, taskId)
    ))
    .orderBy(agentThoughts.startedAt);
  
  return thoughts.map(t => ({
    id: t.id,
    type: t.thoughtType,
    content: t.content,
    status: t.status,
    confidence: t.confidence ? parseFloat(t.confidence) : undefined,
    progress: t.progress,
    userFeedback: t.userFeedback || undefined,
    startedAt: t.startedAt,
    completedAt: t.completedAt || undefined
  }));
}

/**
 * Get active thoughts (for real-time updates)
 */
export async function getActiveThoughts(
  userId: number,
  sessionId: string
): Promise<ThoughtStreamItem[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const thoughts = await db.select()
    .from(agentThoughts)
    .where(and(
      eq(agentThoughts.userId, userId),
      eq(agentThoughts.sessionId, sessionId),
      eq(agentThoughts.status, 'active')
    ))
    .orderBy(agentThoughts.startedAt);
  
  return thoughts.map(t => ({
    id: t.id,
    type: t.thoughtType,
    content: t.content,
    status: t.status,
    confidence: t.confidence ? parseFloat(t.confidence) : undefined,
    progress: t.progress,
    userFeedback: t.userFeedback || undefined,
    startedAt: t.startedAt,
    completedAt: t.completedAt || undefined
  }));
}

// Memory Statistics

/**
 * Get memory statistics for a user
 */
export async function getMemoryStats(userId: number): Promise<{
  totalMessages: number;
  totalPreferences: number;
  totalContextItems: number;
  totalThoughts: number;
  sessionsCount: number;
  topPreferenceCategories: { category: string; count: number }[];
}> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const [messagesResult] = await db.select({ count: sql<number>`count(*)` })
    .from(agentMemory)
    .where(eq(agentMemory.userId, userId));
  
  const [prefsResult] = await db.select({ count: sql<number>`count(*)` })
    .from(agentPreferences)
    .where(eq(agentPreferences.userId, userId));
  
  const [contextResult] = await db.select({ count: sql<number>`count(*)` })
    .from(agentContext)
    .where(eq(agentContext.userId, userId));
  
  const [thoughtsResult] = await db.select({ count: sql<number>`count(*)` })
    .from(agentThoughts)
    .where(eq(agentThoughts.userId, userId));
  
  const sessionsResult = await db.selectDistinct({ sessionId: agentMemory.sessionId })
    .from(agentMemory)
    .where(eq(agentMemory.userId, userId));
  
  const prefCategories = await db.select({
    category: agentPreferences.category,
    count: sql<number>`count(*)`
  })
    .from(agentPreferences)
    .where(eq(agentPreferences.userId, userId))
    .groupBy(agentPreferences.category)
    .orderBy(desc(sql`count(*)`))
    .limit(5);
  
  return {
    totalMessages: Number(messagesResult?.count || 0),
    totalPreferences: Number(prefsResult?.count || 0),
    totalContextItems: Number(contextResult?.count || 0),
    totalThoughts: Number(thoughtsResult?.count || 0),
    sessionsCount: sessionsResult.length,
    topPreferenceCategories: prefCategories.map(p => ({
      category: p.category,
      count: Number(p.count)
    }))
  };
}

/**
 * Build context for a new conversation
 * Retrieves relevant memories, preferences, and context for the agent
 */
export async function buildConversationContext(
  userId: number,
  currentSessionId: string,
  options: {
    includeRecentHistory?: boolean;
    includePreferences?: boolean;
    includeContext?: boolean;
    projectId?: number;
  } = {}
): Promise<{
  recentMessages: ConversationMessage[];
  preferences: Record<string, Record<string, string>>;
  relevantContext: ContextItem[];
}> {
  const result: {
    recentMessages: ConversationMessage[];
    preferences: Record<string, Record<string, string>>;
    relevantContext: ContextItem[];
  } = {
    recentMessages: [],
    preferences: {},
    relevantContext: []
  };
  
  // Get recent history from current session
  if (options.includeRecentHistory !== false) {
    result.recentMessages = await getSessionHistory(userId, currentSessionId, 10);
    
    // If current session is empty, get some context from previous sessions
    if (result.recentMessages.length === 0) {
      result.recentMessages = await getRecentContext(userId, 5);
    }
  }
  
  // Get user preferences
  if (options.includePreferences !== false) {
    result.preferences = await getPreferenceSummary(userId);
  }
  
  // Get relevant context
  if (options.includeContext !== false) {
    result.relevantContext = await recallContext(userId, {
      projectId: options.projectId,
      importance: 'high',
      limit: 5
    });
    
    // Also get recent successful patterns
    const patterns = await recallContext(userId, {
      type: 'successful_pattern',
      limit: 3
    });
    
    result.relevantContext = [...result.relevantContext, ...patterns];
  }
  
  return result;
}
