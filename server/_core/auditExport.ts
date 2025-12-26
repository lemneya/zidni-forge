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
