/**
 * Audit Log Retention Service
 * Gate 6: 90-day retention policy with safety checks
 * 
 * Rules:
 * - NEVER delete logs younger than RETENTION_DAYS (90 days)
 * - Always verify age before deletion
 * - Log all cleanup operations
 * - Dry-run mode for testing
 */

import { getDb } from "../db";
import { auditLogs } from "../../drizzle/schema";
import { lt, sql, count } from "drizzle-orm";

// Retention period in days (90 days = ~3 months)
export const RETENTION_DAYS = 90;

// Minimum age in milliseconds (safety buffer)
const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

// Maximum records to delete per batch (prevent long-running transactions)
const BATCH_SIZE = 1000;

export interface RetentionResult {
  success: boolean;
  dryRun: boolean;
  cutoffDate: string;
  totalEligible: number;
  deleted: number;
  preserved: number;
  error?: string;
  executionTimeMs: number;
}

export interface RetentionStats {
  totalLogs: number;
  logsWithinRetention: number;
  logsOutsideRetention: number;
  oldestLogDate: string | null;
  newestLogDate: string | null;
  retentionDays: number;
  cutoffDate: string;
}

/**
 * Calculate the cutoff date for retention
 * Logs older than this date are eligible for deletion
 */
export function getRetentionCutoffDate(): Date {
  const now = new Date();
  return new Date(now.getTime() - RETENTION_MS);
}

/**
 * Verify a timestamp is outside the retention window
 * Returns true if the log is OLD ENOUGH to be deleted
 */
export function isOutsideRetentionWindow(timestamp: Date): boolean {
  const cutoff = getRetentionCutoffDate();
  return timestamp < cutoff;
}

/**
 * Get retention statistics without deleting anything
 */
export async function getRetentionStats(): Promise<RetentionStats> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const cutoffDate = getRetentionCutoffDate();

  // Get total count
  const totalResult = await db.select({ count: count() }).from(auditLogs);
  const totalLogs = totalResult[0]?.count || 0;

  // Get count within retention (should be preserved)
  const withinResult = await db
    .select({ count: count() })
    .from(auditLogs)
    .where(sql`${auditLogs.timestamp} >= ${cutoffDate}`);
  const logsWithinRetention = withinResult[0]?.count || 0;

  // Get count outside retention (eligible for deletion)
  const outsideResult = await db
    .select({ count: count() })
    .from(auditLogs)
    .where(sql`${auditLogs.timestamp} < ${cutoffDate}`);
  const logsOutsideRetention = outsideResult[0]?.count || 0;

  // Get oldest and newest log dates
  const oldestResult = await db
    .select({ timestamp: auditLogs.timestamp })
    .from(auditLogs)
    .orderBy(sql`${auditLogs.timestamp} ASC`)
    .limit(1);
  const oldestLogDate = oldestResult[0]?.timestamp?.toISOString() || null;

  const newestResult = await db
    .select({ timestamp: auditLogs.timestamp })
    .from(auditLogs)
    .orderBy(sql`${auditLogs.timestamp} DESC`)
    .limit(1);
  const newestLogDate = newestResult[0]?.timestamp?.toISOString() || null;

  return {
    totalLogs,
    logsWithinRetention,
    logsOutsideRetention,
    oldestLogDate,
    newestLogDate,
    retentionDays: RETENTION_DAYS,
    cutoffDate: cutoffDate.toISOString(),
  };
}

/**
 * Clean up audit logs older than retention period
 * 
 * @param dryRun - If true, only count eligible logs without deleting
 * @returns Result of the cleanup operation
 */
export async function cleanupAuditLogs(dryRun: boolean = true): Promise<RetentionResult> {
  const startTime = Date.now();
  const cutoffDate = getRetentionCutoffDate();

  try {
    const db = await getDb();
    if (!db) {
      return {
        success: false,
        dryRun,
        cutoffDate: cutoffDate.toISOString(),
        totalEligible: 0,
        deleted: 0,
        preserved: 0,
        error: "Database not available",
        executionTimeMs: Date.now() - startTime,
      };
    }

    // Count eligible logs (outside retention window)
    const eligibleResult = await db
      .select({ count: count() })
      .from(auditLogs)
      .where(sql`${auditLogs.timestamp} < ${cutoffDate}`);
    const totalEligible = eligibleResult[0]?.count || 0;

    // Count preserved logs (within retention window)
    const preservedResult = await db
      .select({ count: count() })
      .from(auditLogs)
      .where(sql`${auditLogs.timestamp} >= ${cutoffDate}`);
    const preserved = preservedResult[0]?.count || 0;

    // Log the operation
    console.log(JSON.stringify({
      type: "AUDIT_RETENTION",
      timestamp: new Date().toISOString(),
      dryRun,
      cutoffDate: cutoffDate.toISOString(),
      retentionDays: RETENTION_DAYS,
      totalEligible,
      preserved,
    }));

    if (dryRun) {
      return {
        success: true,
        dryRun: true,
        cutoffDate: cutoffDate.toISOString(),
        totalEligible,
        deleted: 0,
        preserved,
        executionTimeMs: Date.now() - startTime,
      };
    }

    // SAFETY CHECK: Double-verify cutoff date is at least RETENTION_DAYS ago
    const safetyCheck = new Date();
    safetyCheck.setDate(safetyCheck.getDate() - RETENTION_DAYS);
    if (cutoffDate > safetyCheck) {
      return {
        success: false,
        dryRun: false,
        cutoffDate: cutoffDate.toISOString(),
        totalEligible,
        deleted: 0,
        preserved,
        error: `Safety check failed: cutoff date ${cutoffDate.toISOString()} is not at least ${RETENTION_DAYS} days ago`,
        executionTimeMs: Date.now() - startTime,
      };
    }

    // Delete in batches to prevent long-running transactions
    let totalDeleted = 0;
    let batchDeleted = 0;

    do {
      // Delete a batch of old logs
      const deleteResult = await db
        .delete(auditLogs)
        .where(sql`${auditLogs.timestamp} < ${cutoffDate}`)
        .limit(BATCH_SIZE);

      // MySQL returns affected rows in the result
      batchDeleted = (deleteResult as any)[0]?.affectedRows || 0;
      totalDeleted += batchDeleted;

      if (batchDeleted > 0) {
        console.log(JSON.stringify({
          type: "AUDIT_RETENTION_BATCH",
          timestamp: new Date().toISOString(),
          batchDeleted,
          totalDeleted,
        }));
      }
    } while (batchDeleted === BATCH_SIZE);

    console.log(JSON.stringify({
      type: "AUDIT_RETENTION_COMPLETE",
      timestamp: new Date().toISOString(),
      totalDeleted,
      preserved,
      executionTimeMs: Date.now() - startTime,
    }));

    return {
      success: true,
      dryRun: false,
      cutoffDate: cutoffDate.toISOString(),
      totalEligible,
      deleted: totalDeleted,
      preserved,
      executionTimeMs: Date.now() - startTime,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(JSON.stringify({
      type: "AUDIT_RETENTION_ERROR",
      timestamp: new Date().toISOString(),
      error: errorMessage,
    }));

    return {
      success: false,
      dryRun,
      cutoffDate: cutoffDate.toISOString(),
      totalEligible: 0,
      deleted: 0,
      preserved: 0,
      error: errorMessage,
      executionTimeMs: Date.now() - startTime,
    };
  }
}

/**
 * Verify that no logs within retention window would be deleted
 * This is a safety check that should always pass
 */
export async function verifyRetentionSafety(): Promise<{
  safe: boolean;
  youngestEligibleLog: string | null;
  retentionCutoff: string;
  message: string;
}> {
  const db = await getDb();
  if (!db) {
    return {
      safe: false,
      youngestEligibleLog: null,
      retentionCutoff: getRetentionCutoffDate().toISOString(),
      message: "Database not available",
    };
  }

  const cutoffDate = getRetentionCutoffDate();

  // Find the youngest log that would be eligible for deletion
  const youngestEligible = await db
    .select({ timestamp: auditLogs.timestamp })
    .from(auditLogs)
    .where(sql`${auditLogs.timestamp} < ${cutoffDate}`)
    .orderBy(sql`${auditLogs.timestamp} DESC`)
    .limit(1);

  const youngestEligibleLog = youngestEligible[0]?.timestamp?.toISOString() || null;

  // Verify the youngest eligible log is actually outside the retention window
  if (youngestEligibleLog) {
    const youngestDate = new Date(youngestEligibleLog);
    if (!isOutsideRetentionWindow(youngestDate)) {
      return {
        safe: false,
        youngestEligibleLog,
        retentionCutoff: cutoffDate.toISOString(),
        message: `SAFETY VIOLATION: Log at ${youngestEligibleLog} is within retention window but marked for deletion`,
      };
    }
  }

  return {
    safe: true,
    youngestEligibleLog,
    retentionCutoff: cutoffDate.toISOString(),
    message: youngestEligibleLog
      ? `Safe: youngest eligible log (${youngestEligibleLog}) is ${Math.floor((cutoffDate.getTime() - new Date(youngestEligibleLog).getTime()) / (24 * 60 * 60 * 1000))} days older than cutoff`
      : "Safe: no logs eligible for deletion",
  };
}
