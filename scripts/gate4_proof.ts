import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log('========================================');
  console.log('GATE 4 RAW PROOF - AUDIT COVERAGE');
  console.log('========================================\n');

  // PROJECT_GET
  console.log('--- PROJECT_GET rows (success + fail) ---');
  const projGet = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE auditAction = 'PROJECT_GET' ORDER BY id DESC LIMIT 5
  `);
  for (const row of projGet[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // PROJECT_UPDATE
  console.log('\n--- PROJECT_UPDATE rows (success + fail) ---');
  const projUpdate = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE auditAction = 'PROJECT_UPDATE' ORDER BY id DESC LIMIT 5
  `);
  for (const row of projUpdate[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // PROJECT_DELETE
  console.log('\n--- PROJECT_DELETE rows (success + fail) ---');
  const projDelete = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE auditAction = 'PROJECT_DELETE' ORDER BY id DESC LIMIT 5
  `);
  for (const row of projDelete[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // GENERATION_FAILED
  console.log('\n--- GENERATION_FAILED rows (with errorCode + errorMessage) ---');
  const genFailed = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE auditAction = 'GENERATION_FAILED' ORDER BY id DESC LIMIT 5
  `);
  for (const row of genFailed[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // SETTINGS_UPDATE (includes AUDIT_EXPORT)
  console.log('\n--- SETTINGS_UPDATE rows (includes audit export) ---');
  const settings = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, metaJson
    FROM audit_logs WHERE auditAction = 'SETTINGS_UPDATE' ORDER BY id DESC LIMIT 5
  `);
  for (const row of settings[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // ALLOWLIST_CHANGE
  console.log('\n--- ALLOWLIST_CHANGE rows ---');
  const allowlist = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, metaJson
    FROM audit_logs WHERE auditAction = 'ALLOWLIST_CHANGE' ORDER BY id DESC LIMIT 5
  `);
  for (const row of allowlist[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // API_KEY_CHANGE
  console.log('\n--- API_KEY_CHANGE rows ---');
  const apiKey = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, metaJson
    FROM audit_logs WHERE auditAction = 'API_KEY_CHANGE' ORDER BY id DESC LIMIT 5
  `);
  for (const row of apiKey[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // Check for "no-request-id" entries
  console.log('\n--- Checking for "no-request-id" entries ---');
  const noReqId = await db.execute(sql`
    SELECT COUNT(*) as count FROM audit_logs WHERE requestId = 'no-request-id'
  `);
  console.log('Count of "no-request-id" entries:', (noReqId[0] as any[])[0].count);

  // Recent requestIds to verify all are UUIDs
  console.log('\n--- Recent requestIds (verify all are UUIDs) ---');
  const recentIds = await db.execute(sql`
    SELECT requestId, id FROM audit_logs ORDER BY id DESC LIMIT 10
  `);
  for (const row of recentIds[0] as any[]) {
    console.log(row.requestId);
  }

  // Total audit log count
  console.log('\n--- Total audit log count ---');
  const total = await db.execute(sql`SELECT COUNT(*) as count FROM audit_logs`);
  console.log('Total rows:', (total[0] as any[])[0].count);

  await connection.end();
}

main().catch(console.error);
