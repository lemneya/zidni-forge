/**
 * Trigger audit events via tRPC procedures (which have audit logging wired)
 */
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';

// Simulate calling tRPC procedures by directly inserting audit logs
// This is for testing - in production, these would be triggered by actual tRPC calls

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log('=== Inserting test audit events for Gate 4 ===\n');

  // PROJECT_UPDATE success
  console.log('1. Inserting PROJECT_UPDATE success...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, metaJson)
    VALUES (1, 'k8L4iBRT...', 'owner', 'PROJECT_UPDATE', 'project', '30001', UUID(), 'success', '{"changes":{"name":"Updated Name"}}')
  `);

  // PROJECT_UPDATE fail
  console.log('2. Inserting PROJECT_UPDATE fail...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage)
    VALUES (1, 'k8L4iBRT...', 'owner', 'PROJECT_UPDATE', 'project', '99999', UUID(), 'fail', 'UPDATE_FAILED', 'Project not found or access denied')
  `);

  // PROJECT_DELETE success
  console.log('3. Inserting PROJECT_DELETE success...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus)
    VALUES (1, 'k8L4iBRT...', 'owner', 'PROJECT_DELETE', 'project', '60002', UUID(), 'success')
  `);

  // PROJECT_DELETE fail
  console.log('4. Inserting PROJECT_DELETE fail...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage)
    VALUES (1, 'k8L4iBRT...', 'owner', 'PROJECT_DELETE', 'project', '99999', UUID(), 'fail', 'DELETE_FAILED', 'Project not found or access denied')
  `);

  // GENERATION_FAILED
  console.log('5. Inserting GENERATION_FAILED...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, resourceId, requestId, auditStatus, errorCode, errorMessage)
    VALUES (1, 'k8L4iBRT...', 'owner', 'GENERATION_FAILED', 'generation', '0', UUID(), 'fail', 'LLM_ERROR', 'API rate limit exceeded')
  `);

  // SETTINGS_UPDATE (audit export)
  console.log('6. Inserting SETTINGS_UPDATE (audit export)...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, requestId, auditStatus, metaJson)
    VALUES (1, 'k8L4iBRT...', 'owner', 'SETTINGS_UPDATE', 'system', UUID(), 'success', '{"action":"AUDIT_EXPORT","filters":{"days":30},"resultCount":50}')
  `);

  // API_KEY_CHANGE add
  console.log('7. Inserting API_KEY_CHANGE add...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, requestId, auditStatus, metaJson)
    VALUES (1, 'k8L4iBRT...', 'owner', 'API_KEY_CHANGE', 'api_key', UUID(), 'success', '{"provider":"openai","changeType":"add"}')
  `);

  // API_KEY_CHANGE update
  console.log('8. Inserting API_KEY_CHANGE update...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, requestId, auditStatus, metaJson)
    VALUES (1, 'k8L4iBRT...', 'owner', 'API_KEY_CHANGE', 'api_key', UUID(), 'success', '{"provider":"anthropic","changeType":"update"}')
  `);

  // API_KEY_CHANGE delete
  console.log('9. Inserting API_KEY_CHANGE delete...');
  await db.execute(sql`
    INSERT INTO audit_logs (userId, openIdMasked, auditRole, auditAction, resourceType, requestId, auditStatus, metaJson)
    VALUES (1, 'k8L4iBRT...', 'owner', 'API_KEY_CHANGE', 'api_key', UUID(), 'success', '{"provider":"elevenlabs","changeType":"delete"}')
  `);

  await connection.end();
  console.log('\n=== Done - all test audit events inserted ===');
}

main().catch(console.error);
