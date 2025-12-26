import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log('=== END-TO-END CORRELATION PROOF ===');
  console.log('\n--- 1. PROJECT_CREATE audit log (requestId: 1c2d3701-95eb-466c-910d-b141c13e5850) ---');
  
  const auditRow = await db.execute(sql`
    SELECT id, timestamp, userId, auditAction, resourceType, resourceId, requestId, auditStatus
    FROM audit_logs 
    WHERE requestId = '1c2d3701-95eb-466c-910d-b141c13e5850' AND auditAction = 'PROJECT_CREATE'
  `);
  console.log(JSON.stringify((auditRow[0] as any[])[0], null, 2));
  
  console.log('\n--- 2. Matching project row (id: 30001) ---');
  const projectRow = await db.execute(sql`
    SELECT id, name, description, stack, status, userId, createdAt
    FROM projects 
    WHERE id = 30001
  `);
  console.log(JSON.stringify((projectRow[0] as any[])[0], null, 2));
  
  console.log('\n--- 3. GENERATION chain (requestId: 9804e450-6897-4047-891e-9227ae83c7c2) ---');
  const genRows = await db.execute(sql`
    SELECT id, timestamp, auditAction, resourceType, resourceId, requestId, auditStatus
    FROM audit_logs 
    WHERE requestId = '9804e450-6897-4047-891e-9227ae83c7c2'
    ORDER BY id ASC
  `);
  for (const row of genRows[0] as any[]) {
    console.log(JSON.stringify(row));
  }
  
  console.log('\n--- 4. Matching generation row ---');
  const genHistRow = await db.execute(sql`
    SELECT id, projectId, prompt, status, createdAt
    FROM generation_history 
    WHERE projectId = 30001
    ORDER BY id DESC
    LIMIT 1
  `);
  console.log(JSON.stringify((genHistRow[0] as any[])[0], null, 2));

  await connection.end();
}

main().catch(console.error);
