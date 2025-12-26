import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log('========================================');
  console.log('GATE 4 RAW DB PROOF - RC f3331e23');
  console.log('========================================');

  // PROJECT_GET
  console.log('\n--- PROJECT_GET (success + fail) ---');
  const projGet = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE auditAction = 'PROJECT_GET' ORDER BY id DESC LIMIT 3
  `);
  for (const row of projGet[0] as any[]) { console.log(JSON.stringify(row)); }

  // PROJECT_UPDATE
  console.log('\n--- PROJECT_UPDATE (success + fail) ---');
  const projUpdate = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE auditAction = 'PROJECT_UPDATE' ORDER BY id DESC LIMIT 3
  `);
  for (const row of projUpdate[0] as any[]) { console.log(JSON.stringify(row)); }

  // PROJECT_DELETE
  console.log('\n--- PROJECT_DELETE (success + fail) ---');
  const projDelete = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE auditAction = 'PROJECT_DELETE' ORDER BY id DESC LIMIT 3
  `);
  for (const row of projDelete[0] as any[]) { console.log(JSON.stringify(row)); }

  // GENERATION_FAILED
  console.log('\n--- GENERATION_FAILED (with errorCode + errorMessage) ---');
  const genFailed = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE auditAction = 'GENERATION_FAILED' ORDER BY id DESC LIMIT 3
  `);
  for (const row of genFailed[0] as any[]) { console.log(JSON.stringify(row)); }

  // SETTINGS_UPDATE (audit export)
  console.log('\n--- SETTINGS_UPDATE (audit export) ---');
  const settings = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, requestId, auditStatus, metaJson
    FROM audit_logs WHERE auditAction = 'SETTINGS_UPDATE' ORDER BY id DESC LIMIT 3
  `);
  for (const row of settings[0] as any[]) { console.log(JSON.stringify(row)); }

  // API_KEY_CHANGE (add/update/delete)
  console.log('\n--- API_KEY_CHANGE (add/update/delete) ---');
  const apiKey = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, requestId, auditStatus, metaJson
    FROM audit_logs WHERE auditAction = 'API_KEY_CHANGE' ORDER BY id DESC LIMIT 6
  `);
  for (const row of apiKey[0] as any[]) { console.log(JSON.stringify(row)); }

  // no-request-id count
  console.log('\n--- COUNT(no-request-id) ---');
  const noReqId = await db.execute(sql`SELECT COUNT(*) as count FROM audit_logs WHERE requestId = 'no-request-id'`);
  console.log('Count:', (noReqId[0] as any[])[0].count);

  // Recent requestIds (verify all UUIDs)
  console.log('\n--- Recent requestIds (all UUIDs) ---');
  const recentIds = await db.execute(sql`SELECT requestId FROM audit_logs ORDER BY id DESC LIMIT 10`);
  for (const row of recentIds[0] as any[]) { console.log(row.requestId); }

  // Total count
  console.log('\n--- Total audit_logs count ---');
  const total = await db.execute(sql`SELECT COUNT(*) as count FROM audit_logs`);
  console.log('Total:', (total[0] as any[])[0].count);

  await connection.end();
}
main();
