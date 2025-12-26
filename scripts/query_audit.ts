import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  const rows = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode 
    FROM audit_logs 
    ORDER BY id DESC 
    LIMIT 20
  `);

  console.log('=== AUDIT_LOGS TABLE DUMP (20 most recent) ===');
  for (const row of rows[0] as any[]) {
    console.log(JSON.stringify(row));
  }

  await connection.end();
}

main().catch(console.error);
