/**
 * Gate 6 Full Proof Script
 * Retention policy, export correctness, and index performance
 */

import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';
import {
  RETENTION_DAYS,
  getRetentionCutoffDate,
  getRetentionStats,
  cleanupAuditLogs,
  verifyRetentionSafety,
  isOutsideRetentionWindow,
} from '../server/_core/auditRetention';
import {
  exportAuditLogs,
  getAuditStats,
  validateAdminAccess,
} from '../server/_core/auditExport';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log('========================================');
  console.log('GATE 6 FULL PROOF - RETENTION + EXPORT');
  console.log('========================================');

  // ============================================
  // SECTION 1: RETENTION POLICY
  // ============================================
  console.log('\n========================================');
  console.log('SECTION 1: RETENTION POLICY (90 DAYS)');
  console.log('========================================');

  console.log('\n--- Retention Configuration ---');
  console.log('RETENTION_DAYS:', RETENTION_DAYS);
  console.log('Cutoff Date:', getRetentionCutoffDate().toISOString());

  console.log('\n--- Retention Stats ---');
  const stats = await getRetentionStats();
  console.log(JSON.stringify(stats, null, 2));

  console.log('\n--- Retention Safety Verification ---');
  const safety = await verifyRetentionSafety();
  console.log(JSON.stringify(safety, null, 2));

  console.log('\n--- Dry Run Cleanup (no deletion) ---');
  const dryRunResult = await cleanupAuditLogs(true);
  console.log(JSON.stringify(dryRunResult, null, 2));

  console.log('\n--- Proof: Recent logs are preserved ---');
  // Query logs from last 7 days
  const recentLogs = await db.execute(sql`
    SELECT COUNT(*) as count, MIN(timestamp) as oldest, MAX(timestamp) as newest
    FROM audit_logs
    WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 7 DAY)
  `);
  console.log('Recent logs (last 7 days):', JSON.stringify((recentLogs[0] as any[])[0]));

  // Verify isOutsideRetentionWindow function
  console.log('\n--- isOutsideRetentionWindow Tests ---');
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  
  console.log('1 day ago:', dayAgo.toISOString(), '-> outside retention?', isOutsideRetentionWindow(dayAgo));
  console.log('30 days ago:', monthAgo.toISOString(), '-> outside retention?', isOutsideRetentionWindow(monthAgo));
  console.log('365 days ago:', yearAgo.toISOString(), '-> outside retention?', isOutsideRetentionWindow(yearAgo));

  // ============================================
  // SECTION 2: EXPORT CORRECTNESS
  // ============================================
  console.log('\n========================================');
  console.log('SECTION 2: EXPORT CORRECTNESS');
  console.log('========================================');

  const ownerOpenId = process.env.OWNER_OPEN_ID || '';

  console.log('\n--- Role Check: Owner ---');
  const ownerCheck = validateAdminAccess(ownerOpenId);
  console.log('Owner access:', JSON.stringify(ownerCheck));

  console.log('\n--- Role Check: Non-admin ---');
  const nonAdminCheck = validateAdminAccess('fake_user_id');
  console.log('Non-admin access:', JSON.stringify(nonAdminCheck));

  console.log('\n--- Role Check: Anonymous ---');
  const anonCheck = validateAdminAccess('');
  console.log('Anonymous access:', JSON.stringify(anonCheck));

  console.log('\n--- Export with no filters ---');
  const exportAll = await exportAuditLogs(ownerOpenId, {});
  console.log('Export result: success=' + exportAll.success + ', count=' + exportAll.count);

  console.log('\n--- Export with action filter (AUTH_LOGIN) ---');
  const exportLogin = await exportAuditLogs(ownerOpenId, { action: 'AUTH_LOGIN' });
  console.log('Export result: success=' + exportLogin.success + ', count=' + exportLogin.count);

  console.log('\n--- Export with status filter (fail) ---');
  const exportFail = await exportAuditLogs(ownerOpenId, { status: 'fail' });
  console.log('Export result: success=' + exportFail.success + ', count=' + exportFail.count);

  console.log('\n--- Export with days filter (7 days) ---');
  const export7Days = await exportAuditLogs(ownerOpenId, { days: 7 });
  console.log('Export result: success=' + export7Days.success + ', count=' + export7Days.count);

  console.log('\n--- Export with combined filters ---');
  const exportCombined = await exportAuditLogs(ownerOpenId, { 
    action: 'AUTH_DENIED', 
    status: 'fail',
    days: 30 
  });
  console.log('Export result: success=' + exportCombined.success + ', count=' + exportCombined.count);

  console.log('\n--- Export denied for non-admin ---');
  const exportDenied = await exportAuditLogs('fake_user_id', {});
  console.log('Export result: success=' + exportDenied.success + ', error=' + exportDenied.error);

  console.log('\n--- Audit Stats ---');
  const auditStats = await getAuditStats(ownerOpenId);
  console.log(JSON.stringify(auditStats, null, 2));

  // ============================================
  // SECTION 3: INDEX PERFORMANCE
  // ============================================
  console.log('\n========================================');
  console.log('SECTION 3: INDEX PERFORMANCE');
  console.log('========================================');

  console.log('\n--- Show Indexes on audit_logs ---');
  const indexes = await db.execute(sql`SHOW INDEX FROM audit_logs`);
  console.log('Indexes:');
  (indexes[0] as any[]).forEach((idx: any) => {
    console.log(`  - ${idx.Key_name}: ${idx.Column_name} (${idx.Index_type})`);
  });

  console.log('\n--- EXPLAIN: Query by timestamp ---');
  const explainTimestamp = await db.execute(sql`
    EXPLAIN SELECT * FROM audit_logs 
    WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    ORDER BY timestamp DESC
    LIMIT 100
  `);
  console.log(JSON.stringify((explainTimestamp[0] as any[])[0], null, 2));

  console.log('\n--- EXPLAIN: Query by userId + timestamp ---');
  const explainUserTimestamp = await db.execute(sql`
    EXPLAIN SELECT * FROM audit_logs 
    WHERE userId = 1 AND timestamp >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    ORDER BY timestamp DESC
    LIMIT 100
  `);
  console.log(JSON.stringify((explainUserTimestamp[0] as any[])[0], null, 2));

  console.log('\n--- EXPLAIN: Query by requestId ---');
  const explainRequestId = await db.execute(sql`
    EXPLAIN SELECT * FROM audit_logs 
    WHERE requestId = 'test-request-id'
  `);
  console.log(JSON.stringify((explainRequestId[0] as any[])[0], null, 2));

  console.log('\n--- EXPLAIN: Query by action + timestamp ---');
  const explainActionTimestamp = await db.execute(sql`
    EXPLAIN SELECT * FROM audit_logs 
    WHERE auditAction = 'AUTH_LOGIN' AND timestamp >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    ORDER BY timestamp DESC
    LIMIT 100
  `);
  console.log(JSON.stringify((explainActionTimestamp[0] as any[])[0], null, 2));

  console.log('\n--- Timing: Query by timestamp (7 days) ---');
  const startTime1 = Date.now();
  await db.execute(sql`
    SELECT * FROM audit_logs 
    WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    ORDER BY timestamp DESC
    LIMIT 100
  `);
  console.log('Execution time:', Date.now() - startTime1, 'ms');

  console.log('\n--- Timing: Query by userId + timestamp ---');
  const startTime2 = Date.now();
  await db.execute(sql`
    SELECT * FROM audit_logs 
    WHERE userId = 1 AND timestamp >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    ORDER BY timestamp DESC
    LIMIT 100
  `);
  console.log('Execution time:', Date.now() - startTime2, 'ms');

  console.log('\n--- Timing: Query by requestId ---');
  const startTime3 = Date.now();
  await db.execute(sql`
    SELECT * FROM audit_logs 
    WHERE requestId = 'gate5-auth-denied-1766747603339'
    LIMIT 1
  `);
  console.log('Execution time:', Date.now() - startTime3, 'ms');

  console.log('\n--- Timing: Count by action ---');
  const startTime4 = Date.now();
  await db.execute(sql`
    SELECT auditAction, COUNT(*) as count 
    FROM audit_logs 
    GROUP BY auditAction
  `);
  console.log('Execution time:', Date.now() - startTime4, 'ms');

  // ============================================
  // SUMMARY
  // ============================================
  console.log('\n========================================');
  console.log('GATE 6 PROOF SUMMARY');
  console.log('========================================');
  console.log('');
  console.log('RETENTION POLICY:');
  console.log('  - Retention period:', RETENTION_DAYS, 'days');
  console.log('  - Total logs:', stats.totalLogs);
  console.log('  - Logs within retention:', stats.logsWithinRetention);
  console.log('  - Logs outside retention:', stats.logsOutsideRetention);
  console.log('  - Safety check passed:', safety.safe);
  console.log('');
  console.log('EXPORT CORRECTNESS:');
  console.log('  - Owner access:', ownerCheck.allowed);
  console.log('  - Non-admin denied:', !nonAdminCheck.allowed);
  console.log('  - Anonymous denied:', !anonCheck.allowed);
  console.log('  - Export all count:', exportAll.count);
  console.log('  - Export AUTH_LOGIN count:', exportLogin.count);
  console.log('  - Export fail count:', exportFail.count);
  console.log('');
  console.log('INDEX PERFORMANCE:');
  console.log('  - Indexes present:', (indexes[0] as any[]).length);

  await connection.end();
}

main().catch(console.error);
