import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log('========================================');
  console.log('GATE 3 RAW PROOF - AUDIT_LOGS DB QUERY');
  console.log('========================================\n');

  // AUTH_DENIED
  console.log('--- AUTH_DENIED rows ---');
  const denied = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode 
    FROM audit_logs WHERE auditAction = 'AUTH_DENIED' ORDER BY id DESC LIMIT 3
  `);
  for (const row of denied[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // PROJECT_CREATE
  console.log('\n--- PROJECT_CREATE rows ---');
  const projCreate = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode 
    FROM audit_logs WHERE auditAction = 'PROJECT_CREATE' ORDER BY id DESC LIMIT 3
  `);
  for (const row of projCreate[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // GENERATION_REQUEST
  console.log('\n--- GENERATION_REQUEST rows ---');
  const genReq = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode 
    FROM audit_logs WHERE auditAction = 'GENERATION_REQUEST' ORDER BY id DESC LIMIT 3
  `);
  for (const row of genReq[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // GENERATION_RESULT
  console.log('\n--- GENERATION_RESULT rows ---');
  const genRes = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode 
    FROM audit_logs WHERE auditAction = 'GENERATION_RESULT' ORDER BY id DESC LIMIT 3
  `);
  for (const row of genRes[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // End-to-end correlation chain
  console.log('\n========================================');
  console.log('END-TO-END CORRELATION CHAIN');
  console.log('requestId: 9804e450-6897-4047-891e-9227ae83c7c2');
  console.log('========================================');
  const chain = await db.execute(sql`
    SELECT id, timestamp, auditAction, resourceType, resourceId, requestId, auditStatus 
    FROM audit_logs WHERE requestId = '9804e450-6897-4047-891e-9227ae83c7c2' ORDER BY id ASC
  `);
  for (const row of chain[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  // Matching project row
  console.log('\n--- Matching project row (resourceId: 30001) ---');
  const proj = await db.execute(sql`
    SELECT id, name, stack, status, userId, createdAt FROM projects WHERE id = 30001
  `);
  for (const row of proj[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  await connection.end();
}

main().catch(console.error);
