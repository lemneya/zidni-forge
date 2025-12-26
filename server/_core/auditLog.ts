/**
 * Audit Logging Service
 * Gate 3: Complete audit trail for forensic recovery
 * 
 * Rules:
 * - NEVER store secrets, raw tokens, or API keys
 * - Store only masked openId (first 6-8 chars + "...")
 * - Every entry has requestId for correlation
 */

import { getDb } from "../db";
import { auditLogs, type InsertAuditLog } from "../../drizzle/schema";
import { getRequestId } from "./requestId";
import type { Request } from "express";

// Action types matching schema enum
export type AuditAction =
  | "AUTH_LOGIN"
  | "AUTH_DENIED"
  | "AUTH_LOGOUT"
  | "PROJECT_CREATE"
  | "PROJECT_UPDATE"
  | "PROJECT_DELETE"
  | "PROJECT_GET"
  | "GENERATION_REQUEST"
  | "GENERATION_RESULT"
  | "GENERATION_FAILED"
  | "SETTINGS_UPDATE"
  | "ALLOWLIST_CHANGE"
  | "API_KEY_CHANGE";

// Resource types matching schema enum
export type ResourceType =
  | "auth"
  | "project"
  | "generation"
  | "settings"
  | "allowlist"
  | "api_key"
  | "system";

// Role types matching schema enum
export type AuditRole = "owner" | "admin" | "staff" | "readonly" | "none";

// Status types
export type AuditStatus = "success" | "fail";

/**
 * Mask an openId for safe storage
 * Shows first 6-8 characters + "..."
 */
export function maskOpenId(openId: string | null | undefined): string | null {
  if (!openId) return null;
  const showChars = Math.min(8, Math.floor(openId.length / 2));
  return openId.substring(0, showChars) + "...";
}

/**
 * Extract IP address from request
 * Handles proxied requests (x-forwarded-for)
 */
export function extractIp(req: Request): string | null {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded.split(",")[0];
    return ips.trim();
  }
  return req.ip || req.socket?.remoteAddress || null;
}

/**
 * Extract user agent from request
 */
export function extractUserAgent(req: Request): string | null {
  return req.headers["user-agent"] || null;
}

/**
 * Redact sensitive information from error messages
 * Removes tokens, keys, passwords, etc.
 */
export function redactErrorMessage(message: string | null | undefined): string | null {
  if (!message) return null;
  
  // Patterns to redact
  const patterns = [
    /Bearer\s+[A-Za-z0-9\-_]+/gi,           // Bearer tokens
    /api[_-]?key[=:]\s*['"]?[A-Za-z0-9\-_]+['"]?/gi,  // API keys
    /password[=:]\s*['"]?[^\s'"]+['"]?/gi,   // Passwords
    /secret[=:]\s*['"]?[^\s'"]+['"]?/gi,     // Secrets
    /token[=:]\s*['"]?[A-Za-z0-9\-_]+['"]?/gi,  // Tokens
    /sk-[A-Za-z0-9]+/g,                       // OpenAI-style keys
    /[A-Za-z0-9]{32,}/g,                      // Long alphanumeric strings (potential keys)
  ];
  
  let redacted = message;
  for (const pattern of patterns) {
    redacted = redacted.replace(pattern, "[REDACTED]");
  }
  
  return redacted;
}

/**
 * Sanitize metadata object to remove any potential secrets
 */
export function sanitizeMetadata(meta: Record<string, unknown> | null | undefined): Record<string, unknown> | null {
  if (!meta) return null;
  
  const sensitiveKeys = [
    "password", "secret", "token", "key", "apiKey", "api_key",
    "authorization", "auth", "credential", "bearer"
  ];
  
  const sanitized: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(meta)) {
    const lowerKey = key.toLowerCase();
    
    // Skip sensitive keys entirely
    if (sensitiveKeys.some(sk => lowerKey.includes(sk))) {
      sanitized[key] = "[REDACTED]";
      continue;
    }
    
    // Recursively sanitize nested objects
    if (value && typeof value === "object" && !Array.isArray(value)) {
      sanitized[key] = sanitizeMetadata(value as Record<string, unknown>);
    } else if (typeof value === "string") {
      // Redact string values that look like secrets
      sanitized[key] = redactErrorMessage(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

export interface AuditLogParams {
  userId?: number | null;
  openId?: string | null;
  role?: AuditRole;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId?: string | number | null;
  requestId?: string;  // Optional - will use getRequestId() if not provided
  ip?: string | null;
  userAgent?: string | null;
  meta?: Record<string, unknown> | null;
  status: AuditStatus;
  errorCode?: string | null;
  errorMessage?: string | null;
}

/**
 * Write an audit log entry
 * This is the main function for logging all auditable events
 */
export async function writeAuditLog(params: AuditLogParams): Promise<void> {
  try {
    const entry: InsertAuditLog = {
      userId: params.userId ?? null,
      openIdMasked: maskOpenId(params.openId),
      role: params.role || "none",
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId?.toString() ?? null,
      requestId: params.requestId || getRequestId(),
      ip: params.ip ?? null,
      userAgent: params.userAgent ?? null,
      metaJson: sanitizeMetadata(params.meta),
      status: params.status,
      errorCode: params.errorCode ?? null,
      errorMessage: redactErrorMessage(params.errorMessage),
    };
    
    const db = await getDb();
    if (db) {
      await db.insert(auditLogs).values(entry);
    }
    
    // Also log to console for immediate visibility (with requestId)
    console.log(JSON.stringify({
      type: "AUDIT_LOG",
      timestamp: new Date().toISOString(),
      requestId: entry.requestId,
      action: entry.action,
      resourceType: entry.resourceType,
      resourceId: entry.resourceId,
      status: entry.status,
      userId: entry.userId,
      openIdMasked: entry.openIdMasked,
      role: entry.role,
    }));
  } catch (error) {
    // Audit logging should never crash the application
    // Log error but don't throw
    console.error(JSON.stringify({
      type: "AUDIT_LOG_ERROR",
      timestamp: new Date().toISOString(),
      requestId: params.requestId || getRequestId(),
      error: error instanceof Error ? error.message : "Unknown error",
    }));
  }
}

// ============================================
// Convenience functions for specific events
// ============================================

/**
 * Log successful authentication (allowlist allowed)
 */
export async function logAuthSuccess(
  userId: number,
  openId: string,
  role: AuditRole,
  req: Request
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "AUTH_LOGIN",
    resourceType: "auth",
    ip: extractIp(req),
    userAgent: extractUserAgent(req),
    status: "success",
    meta: { endpoint: req.path },
  });
}

/**
 * Log denied authentication (allowlist denied - 403)
 */
export async function logAuthDenied(
  openId: string,
  reason: string,
  req: Request
): Promise<void> {
  await writeAuditLog({
    openId,
    role: "none",
    action: "AUTH_DENIED",
    resourceType: "auth",
    ip: extractIp(req),
    userAgent: extractUserAgent(req),
    status: "fail",
    errorCode: "403",
    errorMessage: reason,
    meta: { endpoint: req.path, reason },
  });
}

/**
 * Log project creation
 */
export async function logProjectCreate(
  userId: number,
  openId: string,
  role: AuditRole,
  projectId: number,
  projectName: string,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "PROJECT_CREATE",
    resourceType: "project",
    resourceId: projectId,
    requestId,
    status: "success",
    meta: { projectName },
  });
}

/**
 * Log project update
 */
export async function logProjectUpdate(
  userId: number,
  openId: string,
  role: AuditRole,
  projectId: number,
  changes: Record<string, unknown>,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "PROJECT_UPDATE",
    resourceType: "project",
    resourceId: projectId,
    requestId,
    status: "success",
    meta: { changes },
  });
}

/**
 * Log project deletion
 */
export async function logProjectDelete(
  userId: number,
  openId: string,
  role: AuditRole,
  projectId: number,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "PROJECT_DELETE",
    resourceType: "project",
    resourceId: projectId,
    requestId,
    status: "success",
  });
}

/**
 * Log project get/view
 */
export async function logProjectGet(
  userId: number,
  openId: string,
  role: AuditRole,
  projectId: number,
  requestId: string,
  found: boolean
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "PROJECT_GET",
    resourceType: "project",
    resourceId: projectId,
    requestId,
    status: found ? "success" : "fail",
    errorCode: found ? null : "NOT_FOUND",
    errorMessage: found ? null : "Project not found or access denied",
  });
}

/**
 * Log project update failure
 */
export async function logProjectUpdateFailed(
  userId: number,
  openId: string,
  role: AuditRole,
  projectId: number,
  errorCode: string,
  errorMessage: string,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "PROJECT_UPDATE",
    resourceType: "project",
    resourceId: projectId,
    requestId,
    status: "fail",
    errorCode,
    errorMessage,
  });
}

/**
 * Log project delete failure
 */
export async function logProjectDeleteFailed(
  userId: number,
  openId: string,
  role: AuditRole,
  projectId: number,
  errorCode: string,
  errorMessage: string,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "PROJECT_DELETE",
    resourceType: "project",
    resourceId: projectId,
    requestId,
    status: "fail",
    errorCode,
    errorMessage,
  });
}

/**
 * Log generation request
 */
export async function logGenerationRequest(
  userId: number,
  openId: string,
  role: AuditRole,
  generationId: number,
  projectId: number,
  promptLength: number,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "GENERATION_REQUEST",
    resourceType: "generation",
    resourceId: generationId,
    requestId,
    status: "success",
    meta: { projectId, promptLength },
  });
}

/**
 * Log generation completion (success)
 */
export async function logGenerationResult(
  userId: number,
  openId: string,
  role: AuditRole,
  generationId: number,
  outputSize: number,
  durationMs: number,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "GENERATION_RESULT",
    resourceType: "generation",
    resourceId: generationId,
    requestId,
    status: "success",
    meta: { outputSize, durationMs },
  });
}

/**
 * Log generation failure
 */
export async function logGenerationFailed(
  userId: number,
  openId: string,
  role: AuditRole,
  generationId: number,
  errorCode: string,
  errorMessage: string,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "GENERATION_FAILED",
    resourceType: "generation",
    resourceId: generationId,
    requestId,
    status: "fail",
    errorCode,
    errorMessage,
  });
}

/**
 * Log settings update
 */
export async function logSettingsUpdate(
  userId: number,
  openId: string,
  role: AuditRole,
  settingType: string,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "SETTINGS_UPDATE",
    resourceType: "settings",
    requestId,
    status: "success",
    meta: { settingType, changed: true },  // Never log the actual value
  });
}

/**
 * Log allowlist change (add/remove staff)
 */
export async function logAllowlistChange(
  userId: number,
  openId: string,
  role: AuditRole,
  changeType: "add" | "remove",
  targetOpenIdMasked: string,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "ALLOWLIST_CHANGE",
    resourceType: "allowlist",
    requestId,
    status: "success",
    meta: { changeType, targetOpenIdMasked },
  });
}

/**
 * Log API key change (never log the key itself)
 */
export async function logApiKeyChange(
  userId: number,
  openId: string,
  role: AuditRole,
  provider: string,
  changeType: "add" | "update" | "delete",
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "API_KEY_CHANGE",
    resourceType: "api_key",
    requestId,
    status: "success",
    meta: { provider, changeType },  // Never log the key value
  });
}

/**
 * Log audit export access (audit the auditors)
 */
export async function logAuditExport(
  userId: number,
  openId: string,
  role: AuditRole,
  filters: Record<string, unknown>,
  resultCount: number,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role,
    action: "SETTINGS_UPDATE",  // Using SETTINGS_UPDATE for audit export access
    resourceType: "system",
    requestId,
    status: "success",
    meta: { action: "AUDIT_EXPORT", filters, resultCount },
  });
}

/**
 * Log audit export denial
 */
export async function logAuditExportDenied(
  userId: number | null,
  openId: string | null,
  reason: string,
  requestId: string
): Promise<void> {
  await writeAuditLog({
    userId,
    openId,
    role: "none",
    action: "SETTINGS_UPDATE",  // Using SETTINGS_UPDATE for audit export access
    resourceType: "system",
    requestId,
    status: "fail",
    errorCode: "FORBIDDEN",
    errorMessage: reason,
    meta: { action: "AUDIT_EXPORT_DENIED" },
  });
}
