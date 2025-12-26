/**
 * Agent-Council Integration Service
 * 
 * Connects the Autonomous Agent to the Council of Five for oversight,
 * approval workflows, and collaborative decision-making.
 */

import { 
  AgentSession, 
  TaskPlan, 
  TaskStep, 
  CouncilDecision 
} from './autonomousAgentService';
import {
  AgentType,
  CouncilOfFive,
  CouncilDecision as CouncilOfFiveDecision,
  runCouncilReview
} from './councilOfFive';

export interface CouncilReviewRequest {
  sessionId: string;
  agentSessionId: string;
  type: 'plan_approval' | 'step_approval' | 'code_review' | 'architecture_decision' | 'deployment';
  context: {
    goal?: string;
    plan?: TaskPlan;
    step?: TaskStep;
    code?: string;
    decision?: string;
    riskLevel?: string;
  };
  urgency: 'low' | 'normal' | 'high' | 'critical';
  requestedAt: Date;
}

export interface CouncilReviewResult {
  requestId: string;
  decision: CouncilDecision;
  debateHighlights: string[];
  modifications: string[];
  conditions: string[];
  reviewDuration: number;
  completedAt: Date;
}

// Pending review requests
const pendingReviews = new Map<string, CouncilReviewRequest>();
const completedReviews = new Map<string, CouncilReviewResult>();

/**
 * Request Council review for a plan or decision
 */
export async function requestCouncilReview(
  agentSession: AgentSession,
  type: CouncilReviewRequest['type'],
  context: CouncilReviewRequest['context'],
  urgency: CouncilReviewRequest['urgency'] = 'normal'
): Promise<CouncilReviewRequest> {
  const request: CouncilReviewRequest = {
    sessionId: `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    agentSessionId: agentSession.id,
    type,
    context,
    urgency,
    requestedAt: new Date()
  };

  pendingReviews.set(request.sessionId, request);
  return request;
}

/**
 * Conduct Council review and get decision
 */
interface CouncilReviewConfig {
  maxDebateRounds?: number;
  votingMode?: 'majority' | 'unanimous' | 'weighted';
}

export async function conductCouncilReview(
  request: CouncilReviewRequest,
  config?: Partial<CouncilReviewConfig>
): Promise<CouncilReviewResult> {
  const startTime = Date.now();

  // Format the review topic based on type
  const topic = formatReviewTopic(request);

  // Create Council and run session
  const council = new CouncilOfFive(0); // Use 0 for agent-initiated reviews
  const councilResult = await council.runFullSession({
    proposal: topic,
    context: JSON.stringify(request.context),
    projectId: 0,
    generationId: Date.now()
  });

  // Extract debate highlights
  const debateHighlights: string[] = councilResult.debateRounds
    .flatMap(round => round.arguments)
    .filter(arg => arg.confidence > 0.8)
    .slice(0, 5)
    .map(arg => `${arg.agentType}: ${arg.argument.substring(0, 100)}...`);

  // Format decision
  const decision: CouncilDecision = {
    approved: councilResult.decision === 'approved' || councilResult.decision === 'approved_with_changes',
    votes: councilResult.votes.map(v => ({
      agentId: v.agentType,
      vote: (v.vote === 'approve' || v.vote === 'approve_with_changes') ? 'approve' as const : 'reject' as const,
      reason: v.reasoning
    })),
    modifications: councilResult.requiredChanges || [],
    reason: councilResult.finalRecommendation
  };

  // Create result
  const result: CouncilReviewResult = {
    requestId: request.sessionId,
    decision,
    debateHighlights: debateHighlights.slice(0, 5),
    modifications: decision.modifications || [],
    conditions: [],
    reviewDuration: Date.now() - startTime,
    completedAt: new Date()
  };

  // Store completed review
  completedReviews.set(request.sessionId, result);
  pendingReviews.delete(request.sessionId);

  return result;
}

/**
 * Format review topic based on request type
 */
function formatReviewTopic(request: CouncilReviewRequest): string {
  switch (request.type) {
    case 'plan_approval':
      return `Review and approve task plan:\n\n` +
        `Goal: ${request.context.goal}\n` +
        `Risk Level: ${request.context.riskLevel}\n` +
        `Steps: ${request.context.plan?.steps.length || 0}\n\n` +
        `Plan Details:\n${request.context.plan?.steps.map((s, i) => 
          `${i + 1}. ${s.description} (${s.action})`
        ).join('\n')}`;

    case 'step_approval':
      return `Review and approve execution step:\n\n` +
        `Action: ${request.context.step?.action}\n` +
        `Description: ${request.context.step?.description}\n` +
        `Inputs: ${JSON.stringify(request.context.step?.inputs || {})}\n` +
        `Expected Outputs: ${request.context.step?.expectedOutputs?.join(', ')}`;

    case 'code_review':
      return `Review generated code:\n\n` +
        `Context: ${request.context.decision}\n\n` +
        `\`\`\`\n${request.context.code?.substring(0, 2000)}\n\`\`\`\n\n` +
        `Evaluate for: correctness, security, best practices, maintainability`;

    case 'architecture_decision':
      return `Review architecture decision:\n\n` +
        `Decision: ${request.context.decision}\n` +
        `Context: ${request.context.goal}\n` +
        `Risk Level: ${request.context.riskLevel}\n\n` +
        `Evaluate for: scalability, maintainability, security, cost`;

    case 'deployment':
      return `Review deployment request:\n\n` +
        `Project: ${request.context.goal}\n` +
        `Risk Level: ${request.context.riskLevel}\n\n` +
        `Verify: all tests pass, security checks complete, rollback plan exists`;

    default:
      return `Review request: ${request.type}\n\n${JSON.stringify(request.context, null, 2)}`;
  }
}

/**
 * Extract modifications from vote result
 */
// Helper functions removed - using CouncilOfFive directly

/**
 * Check if a task requires Council approval
 */
export function requiresCouncilApproval(
  action: string,
  context: Record<string, unknown>
): { required: boolean; reason: string; urgency: CouncilReviewRequest['urgency'] } {
  // Actions that always require approval
  const alwaysRequireApproval = [
    'create_project',
    'delete_file',
    'install_dna',
    'deploy'
  ];

  if (alwaysRequireApproval.includes(action)) {
    return {
      required: true,
      reason: `Action "${action}" always requires Council approval`,
      urgency: action === 'deploy' ? 'high' : 'normal'
    };
  }

  // Code generation over threshold
  if (action === 'generate_code') {
    const linesEstimate = (context.prompt as string)?.length / 50 || 0;
    if (linesEstimate > 100) {
      return {
        required: true,
        reason: 'Large code generation (>100 lines estimated) requires review',
        urgency: 'normal'
      };
    }
  }

  // High-risk modifications
  if (action === 'modify_file') {
    const criticalFiles = ['package.json', 'tsconfig.json', '.env', 'schema.ts'];
    const filePath = context.path as string || '';
    if (criticalFiles.some(f => filePath.includes(f))) {
      return {
        required: true,
        reason: `Modifying critical file "${filePath}" requires approval`,
        urgency: 'high'
      };
    }
  }

  return {
    required: false,
    reason: 'Standard action, no approval needed',
    urgency: 'low'
  };
}

/**
 * Get pending reviews for an agent session
 */
export function getPendingReviews(agentSessionId: string): CouncilReviewRequest[] {
  return Array.from(pendingReviews.values())
    .filter(r => r.agentSessionId === agentSessionId);
}

/**
 * Get completed reviews for an agent session
 */
export function getCompletedReviews(agentSessionId: string): CouncilReviewResult[] {
  return Array.from(completedReviews.values())
    .filter(r => {
      const request = pendingReviews.get(r.requestId) || 
        Array.from(pendingReviews.values()).find(p => p.sessionId === r.requestId);
      return request?.agentSessionId === agentSessionId;
    });
}

/**
 * Override Council decision (user authority)
 */
export function overrideCouncilDecision(
  requestId: string,
  override: 'approve' | 'reject',
  reason: string
): CouncilReviewResult | null {
  const existingResult = completedReviews.get(requestId);
  
  if (existingResult) {
    const overriddenResult: CouncilReviewResult = {
      ...existingResult,
      decision: {
        ...existingResult.decision,
        approved: override === 'approve',
        reason: `USER OVERRIDE: ${reason}`
      },
      completedAt: new Date()
    };
    
    completedReviews.set(requestId, overriddenResult);
    return overriddenResult;
  }

  return null;
}

/**
 * Get Council review statistics
 */
export function getReviewStatistics(): {
  totalReviews: number;
  approved: number;
  rejected: number;
  averageDuration: number;
  byType: Record<string, { total: number; approved: number }>;
} {
  const reviews = Array.from(completedReviews.values());
  
  const stats = {
    totalReviews: reviews.length,
    approved: reviews.filter(r => r.decision.approved).length,
    rejected: reviews.filter(r => !r.decision.approved).length,
    averageDuration: reviews.length > 0 
      ? reviews.reduce((sum, r) => sum + r.reviewDuration, 0) / reviews.length 
      : 0,
    byType: {} as Record<string, { total: number; approved: number }>
  };

  // Group by type (would need to track type in result)
  // For now, return empty byType
  
  return stats;
}
