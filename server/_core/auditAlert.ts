/**
 * Audit Alert Service
 * Gate 5: Real-time notifications for high-signal security events
 * 
 * Features:
 * - Owner-only notifications
 * - Rate limiting (max 1 alert per event type per 5 minutes)
 * - Deduplication (same event type within window is suppressed)
 * - High-signal events: AUTH_DENIED, GENERATION_FAILED, API_KEY_CHANGE, ALLOWLIST_CHANGE
 */

import { notifyOwner } from "./notification";

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ALERTS_PER_WINDOW = 1; // Max 1 alert per event type per window

// In-memory rate limit tracking (per event type)
const alertHistory: Map<string, { count: number; windowStart: number; lastRequestId: string }> = new Map();

// Supported alert event types
export type AlertEventType = 
  | "AUTH_DENIED"
  | "GENERATION_FAILED"
  | "API_KEY_CHANGE"
  | "ALLOWLIST_CHANGE";

export interface AlertContext {
  requestId: string;
  userId?: number;
  openIdMasked?: string;
  ip?: string;
  errorCode?: string;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

interface AlertResult {
  sent: boolean;
  suppressed: boolean;
  reason?: string;
  requestId: string;
}

/**
 * Check if alert should be rate-limited
 */
function shouldRateLimit(eventType: AlertEventType, requestId: string): { limited: boolean; reason?: string } {
  const now = Date.now();
  const history = alertHistory.get(eventType);
  
  if (!history) {
    // First alert for this event type
    alertHistory.set(eventType, { count: 1, windowStart: now, lastRequestId: requestId });
    return { limited: false };
  }
  
  // Check if window has expired
  if (now - history.windowStart > RATE_LIMIT_WINDOW_MS) {
    // Reset window
    alertHistory.set(eventType, { count: 1, windowStart: now, lastRequestId: requestId });
    return { limited: false };
  }
  
  // Check if within rate limit
  if (history.count >= MAX_ALERTS_PER_WINDOW) {
    return { 
      limited: true, 
      reason: `Rate limited: ${eventType} alert already sent within ${RATE_LIMIT_WINDOW_MS / 1000}s window (last requestId: ${history.lastRequestId})` 
    };
  }
  
  // Increment count
  history.count++;
  history.lastRequestId = requestId;
  return { limited: false };
}

/**
 * Format alert title based on event type
 */
function formatAlertTitle(eventType: AlertEventType): string {
  switch (eventType) {
    case "AUTH_DENIED":
      return "🚨 Security Alert: Authentication Denied";
    case "GENERATION_FAILED":
      return "⚠️ Generation Failed";
    case "API_KEY_CHANGE":
      return "🔑 API Key Changed";
    case "ALLOWLIST_CHANGE":
      return "👥 Allowlist Changed";
    default:
      return `🔔 Audit Alert: ${eventType}`;
  }
}

/**
 * Format alert content with context
 */
function formatAlertContent(eventType: AlertEventType, context: AlertContext): string {
  const lines: string[] = [];
  
  lines.push(`**Event:** ${eventType}`);
  lines.push(`**Request ID:** ${context.requestId}`);
  lines.push(`**Time:** ${new Date().toISOString()}`);
  
  if (context.userId) {
    lines.push(`**User ID:** ${context.userId}`);
  }
  if (context.openIdMasked) {
    lines.push(`**OpenID:** ${context.openIdMasked}`);
  }
  if (context.ip) {
    lines.push(`**IP:** ${context.ip}`);
  }
  if (context.errorCode) {
    lines.push(`**Error Code:** ${context.errorCode}`);
  }
  if (context.errorMessage) {
    // Sanitize error message - no tokens, no secrets
    const sanitized = context.errorMessage
      .replace(/Bearer\s+[A-Za-z0-9\-._~+\/]+=*/gi, "[REDACTED_TOKEN]")
      .replace(/api[_-]?key[=:]\s*[A-Za-z0-9\-._~+\/]+/gi, "[REDACTED_KEY]")
      .replace(/password[=:]\s*\S+/gi, "[REDACTED_PASSWORD]")
      .substring(0, 500); // Limit length
    lines.push(`**Error:** ${sanitized}`);
  }
  
  if (context.metadata && Object.keys(context.metadata).length > 0) {
    lines.push(`**Details:** ${JSON.stringify(context.metadata)}`);
  }
  
  return lines.join("\n");
}

/**
 * Send audit alert to owner (rate-limited and deduplicated)
 */
export async function sendAuditAlert(
  eventType: AlertEventType,
  context: AlertContext
): Promise<AlertResult> {
  // Log the alert attempt
  console.log(JSON.stringify({
    type: "AUDIT_ALERT_ATTEMPT",
    timestamp: new Date().toISOString(),
    requestId: context.requestId,
    eventType,
    userId: context.userId,
    openIdMasked: context.openIdMasked,
  }));
  
  // Check rate limit
  const rateLimitCheck = shouldRateLimit(eventType, context.requestId);
  if (rateLimitCheck.limited) {
    console.log(JSON.stringify({
      type: "AUDIT_ALERT_SUPPRESSED",
      timestamp: new Date().toISOString(),
      requestId: context.requestId,
      eventType,
      reason: rateLimitCheck.reason,
    }));
    
    return {
      sent: false,
      suppressed: true,
      reason: rateLimitCheck.reason,
      requestId: context.requestId,
    };
  }
  
  // Format and send alert
  const title = formatAlertTitle(eventType);
  const content = formatAlertContent(eventType, context);
  
  try {
    const sent = await notifyOwner({ title, content });
    
    console.log(JSON.stringify({
      type: "AUDIT_ALERT_SENT",
      timestamp: new Date().toISOString(),
      requestId: context.requestId,
      eventType,
      sent,
    }));
    
    return {
      sent,
      suppressed: false,
      requestId: context.requestId,
    };
  } catch (error) {
    console.error(JSON.stringify({
      type: "AUDIT_ALERT_ERROR",
      timestamp: new Date().toISOString(),
      requestId: context.requestId,
      eventType,
      error: error instanceof Error ? error.message : "Unknown error",
    }));
    
    return {
      sent: false,
      suppressed: false,
      reason: error instanceof Error ? error.message : "Unknown error",
      requestId: context.requestId,
    };
  }
}

/**
 * Send AUTH_DENIED alert
 */
export async function alertAuthDenied(context: AlertContext): Promise<AlertResult> {
  return sendAuditAlert("AUTH_DENIED", context);
}

/**
 * Send GENERATION_FAILED alert
 */
export async function alertGenerationFailed(context: AlertContext): Promise<AlertResult> {
  return sendAuditAlert("GENERATION_FAILED", context);
}

/**
 * Send API_KEY_CHANGE alert
 */
export async function alertApiKeyChange(context: AlertContext): Promise<AlertResult> {
  return sendAuditAlert("API_KEY_CHANGE", context);
}

/**
 * Send ALLOWLIST_CHANGE alert
 */
export async function alertAllowlistChange(context: AlertContext): Promise<AlertResult> {
  return sendAuditAlert("ALLOWLIST_CHANGE", context);
}

/**
 * Get current rate limit status (for testing/debugging)
 */
export function getRateLimitStatus(): Record<string, { count: number; windowStart: number; lastRequestId: string }> {
  const status: Record<string, { count: number; windowStart: number; lastRequestId: string }> = {};
  alertHistory.forEach((value, key) => {
    status[key] = { ...value };
  });
  return status;
}

/**
 * Clear rate limit history (for testing)
 */
export function clearRateLimitHistory(): void {
  alertHistory.clear();
}
