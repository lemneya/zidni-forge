/**
 * Audit Log Export Service
 * Gate 3: Admin-only export endpoint for audit logs
 * 
 * Supports:
 * - Filter by userId, action, status, date range
 * - Export as JSON or CSV
 * - Admin-only access
 */

import { getDb } from "../db";
import { auditLogs, type AuditLog } from "../../drizzle/schema";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";
import { hasAdminAccess, isOwner } from "./allowlist";

export interface AuditExportFilters {
  userId?: number;
  action?: string;
  status?: "success" | "fail";
  from?: Date;
  to?: Date;
  days?: number;
}

export interface AuditExportResult {
  success: boolean;
  count: number;
  data: AuditLog[];
  filters: AuditExportFilters;
  exportedAt: string;
  error?: string;
}

/**
 * Validate that the requester has admin access
 */
export function validateAdminAccess(openId: string): { allowed: boolean; reason?: string } {
  if (!openId) {
    return { allowed: false, reason: "Authentication required" };
  }
  
  // Only owner and admin can export audit logs
  if (!isOwner(openId) && !hasAdminAccess(openId)) {
    return { allowed: false, reason: "Admin access required for audit export" };
  }
  
  return { allowed: true };
}

/**
 * Export audit logs with filters (admin-only)
 */
export async function exportAuditLogs(
  requesterOpenId: string,
  filters: AuditExportFilters
): Promise<AuditExportResult> {
  // Validate admin access
  const accessCheck = validateAdminAccess(requesterOpenId);
  if (!accessCheck.allowed) {
    return {
      success: false,
      count: 0,
      data: [],
      filters,
      exportedAt: new Date().toISOString(),
      error: accessCheck.reason,
    };
  }
  
  const db = await getDb();
  if (!db) {
    return {
      success: false,
      count: 0,
      data: [],
      filters,
      exportedAt: new Date().toISOString(),
      error: "Database not available",
    };
  }
  
  try {
    // Build conditions array
    const conditions: ReturnType<typeof eq>[] = [];
    
    // Filter by userId
    if (filters.userId !== undefined) {
      conditions.push(eq(auditLogs.userId, filters.userId));
    }
    
    // Filter by action
    if (filters.action) {
      conditions.push(eq(auditLogs.action, filters.action as any));
    }
    
    // Filter by status
    if (filters.status) {
      conditions.push(eq(auditLogs.status, filters.status));
    }
    
    // Calculate date range
    let fromDate: Date | undefined;
    let toDate: Date | undefined;
    
    if (filters.days) {
      fromDate = new Date(Date.now() - filters.days * 24 * 60 * 60 * 1000);
      toDate = new Date();
    } else {
      fromDate = filters.from;
      toDate = filters.to;
    }
    
    // Filter by date range
    if (fromDate) {
      conditions.push(gte(auditLogs.timestamp, fromDate));
    }
    if (toDate) {
      conditions.push(lte(auditLogs.timestamp, toDate));
    }
    
    // Execute query
    let query;
    if (conditions.length > 0) {
      query = db.select()
        .from(auditLogs)
        .where(and(...conditions))
        .orderBy(desc(auditLogs.timestamp))
        .limit(10000);  // Safety limit
    } else {
      query = db.select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.timestamp))
        .limit(10000);
    }
    
    const results = await query;
    
    return {
      success: true,
      count: results.length,
      data: results,
      filters,
      exportedAt: new Date().toISOString(),
    };
  } catch (error) {
    return {
      success: false,
      count: 0,
      data: [],
      filters,
      exportedAt: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Convert audit logs to CSV format
 */
export function auditLogsToCSV(logs: AuditLog[]): string {
  const headers = [
    "id",
    "timestamp",
    "userId",
    "openIdMasked",
    "role",
    "action",
    "resourceType",
    "resourceId",
    "requestId",
    "ip",
    "userAgent",
    "status",
    "errorCode",
    "errorMessage",
  ];
  
  const rows = logs.map(log => [
    log.id,
    log.timestamp?.toISOString() || "",
    log.userId || "",
    log.openIdMasked || "",
    log.role,
    log.action,
    log.resourceType,
    log.resourceId || "",
    log.requestId,
    log.ip || "",
    `"${(log.userAgent || "").replace(/"/g, '""')}"`,  // Escape quotes in user agent
    log.status,
    log.errorCode || "",
    `"${(log.errorMessage || "").replace(/"/g, '""')}"`,
  ]);
  
  return [
    headers.join(","),
    ...rows.map(row => row.join(",")),
  ].join("\n");
}

/**
 * Get audit log statistics (admin-only)
 */
/**
 * Get audit logs with pagination for viewer (admin-only)
 */
export interface AuditViewerFilters {
  action?: string;
  status?: "success" | "fail";
  userId?: number;
  openIdMasked?: string;
  requestId?: string;
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
}

export interface AuditViewerResult {
  success: boolean;
  logs: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  error?: string;
}

export async function getAuditLogsForViewer(
  requesterOpenId: string,
  filters: AuditViewerFilters
): Promise<AuditViewerResult> {
  const accessCheck = validateAdminAccess(requesterOpenId);
  if (!accessCheck.allowed) {
    return {
      success: false,
      logs: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
      error: accessCheck.reason,
    };
  }

  const db = await getDb();
  if (!db) {
    return {
      success: false,
      logs: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
      error: "Database not available",
    };
  }

  try {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 50, 100);
    const offset = (page - 1) * limit;

    // Build conditions
    const conditions: ReturnType<typeof eq>[] = [];

    if (filters.action) {
      conditions.push(eq(auditLogs.action, filters.action as any));
    }
    if (filters.status) {
      conditions.push(eq(auditLogs.status, filters.status));
    }
    if (filters.userId !== undefined) {
      conditions.push(eq(auditLogs.userId, filters.userId));
    }
    if (filters.openIdMasked) {
      conditions.push(eq(auditLogs.openIdMasked, filters.openIdMasked));
    }
    if (filters.requestId) {
      conditions.push(eq(auditLogs.requestId, filters.requestId));
    }
    if (filters.from) {
      conditions.push(gte(auditLogs.timestamp, filters.from));
    }
    if (filters.to) {
      conditions.push(lte(auditLogs.timestamp, filters.to));
    }

    // Get total count
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    const countResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(auditLogs)
      .where(whereClause);
    const total = Number(countResult[0]?.count || 0);

    // Get paginated logs
    const logs = whereClause
      ? await db.select()
          .from(auditLogs)
          .where(whereClause)
          .orderBy(desc(auditLogs.timestamp))
          .limit(limit)
          .offset(offset)
      : await db.select()
          .from(auditLogs)
          .orderBy(desc(auditLogs.timestamp))
          .limit(limit)
          .offset(offset);

    return {
      success: true,
      logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  } catch (error) {
    return {
      success: false,
      logs: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Get correlation chain by requestId (admin-only)
 */
export interface CorrelationChainResult {
  success: boolean;
  requestId: string;
  chain: AuditLog[];
  summary: {
    totalEvents: number;
    actions: string[];
    startTime: string | null;
    endTime: string | null;
    userId: number | null;
    openIdMasked: string | null;
    hasFailures: boolean;
  };
  error?: string;
}

export async function getCorrelationChain(
  requesterOpenId: string,
  requestId: string
): Promise<CorrelationChainResult> {
  const accessCheck = validateAdminAccess(requesterOpenId);
  if (!accessCheck.allowed) {
    return {
      success: false,
      requestId,
      chain: [],
      summary: {
        totalEvents: 0,
        actions: [],
        startTime: null,
        endTime: null,
        userId: null,
        openIdMasked: null,
        hasFailures: false,
      },
      error: accessCheck.reason,
    };
  }

  const db = await getDb();
  if (!db) {
    return {
      success: false,
      requestId,
      chain: [],
      summary: {
        totalEvents: 0,
        actions: [],
        startTime: null,
        endTime: null,
        userId: null,
        openIdMasked: null,
        hasFailures: false,
      },
      error: "Database not available",
    };
  }

  try {
    const logs = await db.select()
      .from(auditLogs)
      .where(eq(auditLogs.requestId, requestId))
      .orderBy(auditLogs.timestamp);

    const actions = Array.from(new Set(logs.map(l => l.action)));
    const timestamps = logs.map(l => l.timestamp).filter(Boolean) as Date[];

    return {
      success: true,
      requestId,
      chain: logs,
      summary: {
        totalEvents: logs.length,
        actions,
        startTime: timestamps.length > 0 ? timestamps[0].toISOString() : null,
        endTime: timestamps.length > 0 ? timestamps[timestamps.length - 1].toISOString() : null,
        userId: logs[0]?.userId || null,
        openIdMasked: logs[0]?.openIdMasked || null,
        hasFailures: logs.some(l => l.status === "fail"),
      },
    };
  } catch (error) {
    return {
      success: false,
      requestId,
      chain: [],
      summary: {
        totalEvents: 0,
        actions: [],
        startTime: null,
        endTime: null,
        userId: null,
        openIdMasked: null,
        hasFailures: false,
      },
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Get distinct action types for filter dropdown
 */
export function getAuditActionTypes(): string[] {
  return [
    'AUTH_LOGIN',
    'AUTH_DENIED',
    'AUTH_LOGOUT',
    'PROJECT_CREATE',
    'PROJECT_UPDATE',
    'PROJECT_DELETE',
    'PROJECT_GET',
    'GENERATION_REQUEST',
    'GENERATION_RESULT',
    'GENERATION_FAILED',
    'SETTINGS_UPDATE',
    'ALLOWLIST_CHANGE',
    'API_KEY_CHANGE',
  ];
}

export async function getAuditStats(
  requesterOpenId: string,
  days: number = 7
): Promise<{
  success: boolean;
  stats?: {
    totalLogs: number;
    successCount: number;
    failCount: number;
    byAction: Record<string, number>;
    byResourceType: Record<string, number>;
  };
  error?: string;
}> {
  const accessCheck = validateAdminAccess(requesterOpenId);
  if (!accessCheck.allowed) {
    return { success: false, error: accessCheck.reason };
  }
  
  const db = await getDb();
  if (!db) {
    return { success: false, error: "Database not available" };
  }
  
  try {
    const fromDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    const logs = await db.select()
      .from(auditLogs)
      .where(gte(auditLogs.timestamp, fromDate));
    
    const stats = {
      totalLogs: logs.length,
      successCount: logs.filter(l => l.status === "success").length,
      failCount: logs.filter(l => l.status === "fail").length,
      byAction: {} as Record<string, number>,
      byResourceType: {} as Record<string, number>,
    };
    
    for (const log of logs) {
      stats.byAction[log.action] = (stats.byAction[log.action] || 0) + 1;
      stats.byResourceType[log.resourceType] = (stats.byResourceType[log.resourceType] || 0) + 1;
    }
    
    return { success: true, stats };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
