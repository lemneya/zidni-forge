/**
 * Collaborative Mode Service
 * Enables real-time collaboration between user and agent with thought visibility
 */

import * as memoryService from './agentMemoryService';

// Types
export interface CollaborativeSession {
  id: string;
  userId: number;
  status: 'active' | 'paused' | 'completed';
  mode: 'autonomous' | 'collaborative' | 'supervised';
  currentTaskId?: string;
  startedAt: Date;
  pausedAt?: Date;
}

export interface ThoughtUpdate {
  thoughtId: number;
  type: string;
  content: string;
  progress: number;
  confidence?: number;
  status: 'active' | 'completed' | 'cancelled' | 'paused';
  requiresApproval: boolean;
  suggestedAction?: string;
}

export interface UserIntervention {
  type: 'approve' | 'reject' | 'modify' | 'redirect' | 'pause' | 'resume' | 'stop';
  thoughtId?: number;
  taskId?: string;
  message?: string;
  modification?: string;
}

export interface CollaborativeContext {
  session: CollaborativeSession;
  activeThoughts: memoryService.ThoughtStreamItem[];
  recentMessages: memoryService.ConversationMessage[];
  preferences: Record<string, Record<string, string>>;
  pendingApprovals: ThoughtUpdate[];
}

// In-memory session storage (in production, use Redis or database)
const activeSessions = new Map<string, CollaborativeSession>();
const pendingApprovals = new Map<string, ThoughtUpdate[]>();

/**
 * Start a collaborative session
 */
export function startCollaborativeSession(
  userId: number,
  mode: 'autonomous' | 'collaborative' | 'supervised' = 'collaborative'
): CollaborativeSession {
  const sessionId = `collab_${userId}_${Date.now()}`;
  
  const session: CollaborativeSession = {
    id: sessionId,
    userId,
    status: 'active',
    mode,
    startedAt: new Date()
  };
  
  activeSessions.set(sessionId, session);
  pendingApprovals.set(sessionId, []);
  
  return session;
}

/**
 * Get active session for user
 */
export function getActiveSession(userId: number): CollaborativeSession | null {
  const sessions = Array.from(activeSessions.values());
  for (const session of sessions) {
    if (session.userId === userId && session.status === 'active') {
      return session;
    }
  }
  return null;
}

/**
 * Get session by ID
 */
export function getSession(sessionId: string): CollaborativeSession | null {
  return activeSessions.get(sessionId) || null;
}

/**
 * Update session mode
 */
export function updateSessionMode(
  sessionId: string,
  mode: 'autonomous' | 'collaborative' | 'supervised'
): CollaborativeSession | null {
  const session = activeSessions.get(sessionId);
  if (!session) return null;
  
  session.mode = mode;
  activeSessions.set(sessionId, session);
  return session;
}

/**
 * Pause session
 */
export function pauseSession(sessionId: string): CollaborativeSession | null {
  const session = activeSessions.get(sessionId);
  if (!session) return null;
  
  session.status = 'paused';
  session.pausedAt = new Date();
  activeSessions.set(sessionId, session);
  return session;
}

/**
 * Resume session
 */
export function resumeSession(sessionId: string): CollaborativeSession | null {
  const session = activeSessions.get(sessionId);
  if (!session) return null;
  
  session.status = 'active';
  session.pausedAt = undefined;
  activeSessions.set(sessionId, session);
  return session;
}

/**
 * End session
 */
export function endSession(sessionId: string): CollaborativeSession | null {
  const session = activeSessions.get(sessionId);
  if (!session) return null;
  
  session.status = 'completed';
  activeSessions.set(sessionId, session);
  
  // Clean up after a delay
  setTimeout(() => {
    activeSessions.delete(sessionId);
    pendingApprovals.delete(sessionId);
  }, 60000); // Keep for 1 minute for final retrieval
  
  return session;
}

/**
 * Set current task for session
 */
export function setCurrentTask(sessionId: string, taskId: string): void {
  const session = activeSessions.get(sessionId);
  if (session) {
    session.currentTaskId = taskId;
    activeSessions.set(sessionId, session);
  }
}

/**
 * Add thought that requires approval
 */
export function addPendingApproval(
  sessionId: string,
  thought: ThoughtUpdate
): void {
  const approvals = pendingApprovals.get(sessionId) || [];
  approvals.push(thought);
  pendingApprovals.set(sessionId, approvals);
}

/**
 * Get pending approvals for session
 */
export function getPendingApprovals(sessionId: string): ThoughtUpdate[] {
  return pendingApprovals.get(sessionId) || [];
}

/**
 * Clear pending approval
 */
export function clearPendingApproval(sessionId: string, thoughtId: number): void {
  const approvals = pendingApprovals.get(sessionId) || [];
  const filtered = approvals.filter(a => a.thoughtId !== thoughtId);
  pendingApprovals.set(sessionId, filtered);
}

/**
 * Process user intervention
 */
export async function processIntervention(
  sessionId: string,
  intervention: UserIntervention
): Promise<{
  success: boolean;
  message: string;
  sessionStatus?: string;
}> {
  const session = activeSessions.get(sessionId);
  if (!session) {
    return { success: false, message: 'Session not found' };
  }
  
  switch (intervention.type) {
    case 'approve':
      if (intervention.thoughtId) {
        await memoryService.recordThoughtFeedback(
          intervention.thoughtId,
          'accepted',
          intervention.message
        );
        clearPendingApproval(sessionId, intervention.thoughtId);
      }
      return { success: true, message: 'Action approved' };
      
    case 'reject':
      if (intervention.thoughtId) {
        await memoryService.recordThoughtFeedback(
          intervention.thoughtId,
          'rejected',
          intervention.message
        );
        await memoryService.completeThought(intervention.thoughtId, 'cancelled');
        clearPendingApproval(sessionId, intervention.thoughtId);
      }
      return { success: true, message: 'Action rejected' };
      
    case 'modify':
      if (intervention.thoughtId && intervention.modification) {
        await memoryService.recordThoughtFeedback(
          intervention.thoughtId,
          'modified',
          intervention.modification
        );
        clearPendingApproval(sessionId, intervention.thoughtId);
      }
      return { success: true, message: 'Modification recorded' };
      
    case 'redirect':
      // Store the redirect instruction
      await memoryService.storeMessage(
        session.userId,
        sessionId,
        {
          role: 'user',
          content: intervention.message || 'Redirect requested',
          command: 'redirect',
          taskId: intervention.taskId
        }
      );
      return { success: true, message: 'Task redirected' };
      
    case 'pause':
      pauseSession(sessionId);
      return { success: true, message: 'Session paused', sessionStatus: 'paused' };
      
    case 'resume':
      resumeSession(sessionId);
      return { success: true, message: 'Session resumed', sessionStatus: 'active' };
      
    case 'stop':
      endSession(sessionId);
      return { success: true, message: 'Session ended', sessionStatus: 'completed' };
      
    default:
      return { success: false, message: 'Unknown intervention type' };
  }
}

/**
 * Get full collaborative context for UI
 */
export async function getCollaborativeContext(
  sessionId: string
): Promise<CollaborativeContext | null> {
  const session = activeSessions.get(sessionId);
  if (!session) return null;
  
  const activeThoughts = await memoryService.getActiveThoughts(
    session.userId,
    sessionId
  );
  
  const recentMessages = await memoryService.getSessionHistory(
    session.userId,
    sessionId,
    20
  );
  
  const preferences = await memoryService.getPreferenceSummary(session.userId);
  
  const pending = getPendingApprovals(sessionId);
  
  return {
    session,
    activeThoughts,
    recentMessages,
    preferences,
    pendingApprovals: pending
  };
}

/**
 * Determine if an action requires approval based on session mode
 */
export function requiresApproval(
  sessionId: string,
  actionType: string
): boolean {
  const session = activeSessions.get(sessionId);
  if (!session) return true;
  
  // In autonomous mode, only critical actions need approval
  if (session.mode === 'autonomous') {
    const criticalActions = [
      'delete_file',
      'deploy',
      'external_api_call',
      'database_migration',
      'payment'
    ];
    return criticalActions.includes(actionType);
  }
  
  // In supervised mode, all actions need approval
  if (session.mode === 'supervised') {
    return true;
  }
  
  // In collaborative mode, significant actions need approval
  const significantActions = [
    'create_file',
    'modify_file',
    'delete_file',
    'install_package',
    'run_command',
    'deploy',
    'external_api_call',
    'database_migration',
    'payment',
    'council_decision'
  ];
  return significantActions.includes(actionType);
}

/**
 * Stream thought to user (placeholder for WebSocket/SSE implementation)
 */
export function streamThought(
  sessionId: string,
  thought: ThoughtUpdate
): void {
  // In a real implementation, this would push to WebSocket or SSE
  // For now, we store in pending if it requires approval
  if (thought.requiresApproval) {
    addPendingApproval(sessionId, thought);
  }
  
  // Log for debugging
  console.log(`[Collaborative] Session ${sessionId}: ${thought.type} - ${thought.content.substring(0, 50)}...`);
}

/**
 * Create a thought and optionally stream it
 */
export async function createAndStreamThought(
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
  const thoughtId = await memoryService.startThought(
    userId,
    sessionId,
    taskId,
    thought
  );
  
  const needsApproval = requiresApproval(sessionId, thought.type);
  
  const update: ThoughtUpdate = {
    thoughtId,
    type: thought.type,
    content: thought.content,
    progress: 0,
    confidence: thought.confidence,
    status: 'active',
    requiresApproval: needsApproval
  };
  
  streamThought(sessionId, update);
  
  return thoughtId;
}

/**
 * Update thought progress and stream update
 */
export async function updateAndStreamProgress(
  sessionId: string,
  thoughtId: number,
  progress: number,
  content?: string
): Promise<void> {
  await memoryService.updateThoughtProgress(thoughtId, progress, content);
  
  const update: ThoughtUpdate = {
    thoughtId,
    type: 'progress',
    content: content || '',
    progress,
    status: progress >= 100 ? 'completed' : 'active',
    requiresApproval: false
  };
  
  streamThought(sessionId, update);
}

/**
 * Complete thought and stream final update
 */
export async function completeAndStreamThought(
  sessionId: string,
  thoughtId: number,
  status: 'completed' | 'cancelled' = 'completed'
): Promise<void> {
  await memoryService.completeThought(thoughtId, status);
  
  const update: ThoughtUpdate = {
    thoughtId,
    type: 'completion',
    content: status === 'completed' ? 'Task completed successfully' : 'Task cancelled',
    progress: status === 'completed' ? 100 : 0,
    status,
    requiresApproval: false
  };
  
  streamThought(sessionId, update);
}

/**
 * Get session statistics
 */
export function getSessionStats(): {
  activeSessions: number;
  totalPendingApprovals: number;
  sessionsByMode: Record<string, number>;
} {
  let totalPending = 0;
  const byMode: Record<string, number> = {
    autonomous: 0,
    collaborative: 0,
    supervised: 0
  };
  
  const entries = Array.from(activeSessions.entries());
  for (const [sessionId, session] of entries) {
    if (session.status === 'active') {
      byMode[session.mode]++;
      totalPending += (pendingApprovals.get(sessionId) || []).length;
    }
  }
  
  return {
    activeSessions: Array.from(activeSessions.values()).filter(s => s.status === 'active').length,
    totalPendingApprovals: totalPending,
    sessionsByMode: byMode
  };
}
