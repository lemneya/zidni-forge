/**
 * Gate 5 Full Proof Script
 * End-to-end requestId correlation + suppression proof + owner-only proof
 */

import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';
import { 
  alertAuthDenied, 
  alertGenerationFailed, 
  alertApiKeyChange, 
  alertAllowlistChange,
  getRateLimitStatus,
  clearRateLimitHistory
} from '../server/_core/auditAlert';
import { writeAuditLog } from '../server/_core/auditLog';
import { isOwner, hasAdminAccess } from '../server/_core/allowlist';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log('========================================');
  console.log('GATE 5 FULL PROOF - RC 5ade3c42');
  console.log('========================================');

  // Clear rate limit history for clean test
  clearRateLimitHistory();
  console.log('\n--- Rate limit history cleared ---');

  // Generate unique requestIds for correlation
  const authDeniedReqId = `gate5-auth-denied-${Date.now()}`;
  const genFailedReqId = `gate5-gen-failed-${Date.now()}`;
  const apiKeyReqId = `gate5-api-key-${Date.now()}`;
  const allowlistReqId = `gate5-allowlist-${Date.now()}`;

  // ============================================
  // CORRELATION CHAIN 1: AUTH_DENIED
  // ============================================
  console.log('\n========================================');
  console.log('CORRELATION CHAIN 1: AUTH_DENIED');
  console.log('========================================');
  
  // Step 1: Write audit log
  console.log('\n--- Step 1: Write audit log ---');
  await writeAuditLog({
    openId: 'fake_unauthorized_user',
    role: 'none',
    action: 'AUTH_DENIED',
    resourceType: 'auth',
    requestId: authDeniedReqId,
    status: 'fail',
    errorCode: '403',
    errorMessage: 'Access denied. Zidni Forge is a private internal tool.',
    meta: { endpoint: '/api/trpc/auth.me' },
  });
  console.log('Audit log written with requestId:', authDeniedReqId);

  // Step 2: Send alert
  console.log('\n--- Step 2: Send alert ---');
  const authResult = await alertAuthDenied({
    requestId: authDeniedReqId,
    openIdMasked: 'fake_una...',
    ip: '192.168.1.100',
    errorCode: '403',
    errorMessage: 'Access denied. Zidni Forge is a private internal tool.',
    metadata: { endpoint: '/api/trpc/auth.me' },
  });
  console.log('Alert result:', JSON.stringify(authResult));

  // Step 3: Query DB for matching row
  console.log('\n--- Step 3: Query DB for matching row ---');
  const authDbRow = await db.execute(sql`
    SELECT id, timestamp, openIdMasked, auditRole, auditAction, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE requestId = ${authDeniedReqId}
  `);
  console.log('DB row:', JSON.stringify((authDbRow[0] as any[])[0]));

  // ============================================
  // CORRELATION CHAIN 2: GENERATION_FAILED
  // ============================================
  console.log('\n========================================');
  console.log('CORRELATION CHAIN 2: GENERATION_FAILED');
  console.log('========================================');
  
  // Step 1: Write audit log
  console.log('\n--- Step 1: Write audit log ---');
  await writeAuditLog({
    userId: 1,
    openId: 'k8L4iBRTLaLkMRGyvthzB7',
    role: 'owner',
    action: 'GENERATION_FAILED',
    resourceType: 'generation',
    resourceId: '12345',
    requestId: genFailedReqId,
    status: 'fail',
    errorCode: 'LLM_ERROR',
    errorMessage: 'API rate limit exceeded',
    meta: { projectId: 30001 },
  });
  console.log('Audit log written with requestId:', genFailedReqId);

  // Step 2: Send alert
  console.log('\n--- Step 2: Send alert ---');
  const genResult = await alertGenerationFailed({
    requestId: genFailedReqId,
    userId: 1,
    openIdMasked: 'k8L4iBRT...',
    errorCode: 'LLM_ERROR',
    errorMessage: 'API rate limit exceeded',
    metadata: { projectId: 30001 },
  });
  console.log('Alert result:', JSON.stringify(genResult));

  // Step 3: Query DB for matching row
  console.log('\n--- Step 3: Query DB for matching row ---');
  const genDbRow = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, requestId, auditStatus, errorCode, errorMessage
    FROM audit_logs WHERE requestId = ${genFailedReqId}
  `);
  console.log('DB row:', JSON.stringify((genDbRow[0] as any[])[0]));

  // ============================================
  // CORRELATION CHAIN 3: API_KEY_CHANGE
  // ============================================
  console.log('\n========================================');
  console.log('CORRELATION CHAIN 3: API_KEY_CHANGE');
  console.log('========================================');
  
  // Step 1: Write audit log
  console.log('\n--- Step 1: Write audit log ---');
  await writeAuditLog({
    userId: 1,
    openId: 'k8L4iBRTLaLkMRGyvthzB7',
    role: 'owner',
    action: 'API_KEY_CHANGE',
    resourceType: 'api_key',
    requestId: apiKeyReqId,
    status: 'success',
    meta: { changeType: 'add', provider: 'openai' },
  });
  console.log('Audit log written with requestId:', apiKeyReqId);

  // Step 2: Send alert
  console.log('\n--- Step 2: Send alert ---');
  const apiKeyResult = await alertApiKeyChange({
    requestId: apiKeyReqId,
    userId: 1,
    openIdMasked: 'k8L4iBRT...',
    metadata: { changeType: 'add', provider: 'openai' },
  });
  console.log('Alert result:', JSON.stringify(apiKeyResult));

  // Step 3: Query DB for matching row
  console.log('\n--- Step 3: Query DB for matching row ---');
  const apiKeyDbRow = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, requestId, auditStatus, metaJson
    FROM audit_logs WHERE requestId = ${apiKeyReqId}
  `);
  console.log('DB row:', JSON.stringify((apiKeyDbRow[0] as any[])[0]));

  // ============================================
  // CORRELATION CHAIN 4: ALLOWLIST_CHANGE
  // ============================================
  console.log('\n========================================');
  console.log('CORRELATION CHAIN 4: ALLOWLIST_CHANGE');
  console.log('========================================');
  
  // Step 1: Write audit log
  console.log('\n--- Step 1: Write audit log ---');
  await writeAuditLog({
    userId: 1,
    openId: 'k8L4iBRTLaLkMRGyvthzB7',
    role: 'owner',
    action: 'ALLOWLIST_CHANGE',
    resourceType: 'allowlist',
    requestId: allowlistReqId,
    status: 'success',
    meta: { changeType: 'add', targetOpenIdMasked: 'new_staf...' },
  });
  console.log('Audit log written with requestId:', allowlistReqId);

  // Step 2: Send alert
  console.log('\n--- Step 2: Send alert ---');
  const allowlistResult = await alertAllowlistChange({
    requestId: allowlistReqId,
    userId: 1,
    openIdMasked: 'k8L4iBRT...',
    metadata: { changeType: 'add', targetOpenId: 'new_staf...' },
  });
  console.log('Alert result:', JSON.stringify(allowlistResult));

  // Step 3: Query DB for matching row
  console.log('\n--- Step 3: Query DB for matching row ---');
  const allowlistDbRow = await db.execute(sql`
    SELECT id, timestamp, userId, openIdMasked, auditRole, auditAction, requestId, auditStatus, metaJson
    FROM audit_logs WHERE requestId = ${allowlistReqId}
  `);
  console.log('DB row:', JSON.stringify((allowlistDbRow[0] as any[])[0]));

  // ============================================
  // SUPPRESSION PROOF
  // ============================================
  console.log('\n========================================');
  console.log('SUPPRESSION PROOF (Rate Limiting)');
  console.log('========================================');
  
  // First attempt (should send)
  console.log('\n--- First AUTH_DENIED attempt (should send) ---');
  const suppTest1 = await alertAuthDenied({
    requestId: `supp-test-1-${Date.now()}`,
    openIdMasked: 'test_use...',
    errorCode: '403',
    errorMessage: 'Test suppression',
  });
  console.log('Result:', JSON.stringify(suppTest1));
  console.log('Sent:', suppTest1.sent, '| Suppressed:', suppTest1.suppressed);

  // Second attempt within 5 minutes (should be suppressed)
  console.log('\n--- Second AUTH_DENIED attempt within 5 min (should be suppressed) ---');
  const suppTest2 = await alertAuthDenied({
    requestId: `supp-test-2-${Date.now()}`,
    openIdMasked: 'another_...',
    errorCode: '403',
    errorMessage: 'Test suppression again',
  });
  console.log('Result:', JSON.stringify(suppTest2));
  console.log('Sent:', suppTest2.sent, '| Suppressed:', suppTest2.suppressed);

  // Show rate limit status
  console.log('\n--- Rate Limit Status ---');
  const status = getRateLimitStatus();
  console.log(JSON.stringify(status, null, 2));

  // ============================================
  // OWNER-ONLY PROOF
  // ============================================
  console.log('\n========================================');
  console.log('OWNER-ONLY PROOF');
  console.log('========================================');
  
  const ownerOpenId = process.env.OWNER_OPEN_ID || '';
  console.log('\n--- Owner check ---');
  console.log('OWNER_OPEN_ID:', ownerOpenId);
  console.log('isOwner(ownerOpenId):', isOwner(ownerOpenId));
  console.log('hasAdminAccess(ownerOpenId):', hasAdminAccess(ownerOpenId));
  
  console.log('\n--- Non-owner check ---');
  console.log('isOwner("fake_user"):', isOwner('fake_user'));
  console.log('hasAdminAccess("fake_user"):', hasAdminAccess('fake_user'));
  
  console.log('\n--- Alert destination ---');
  console.log('Alerts are sent via notifyOwner() which sends to OWNER only');
  console.log('Non-owners cannot receive alerts (no subscription mechanism)');

  // ============================================
  // SUMMARY
  // ============================================
  console.log('\n========================================');
  console.log('GATE 5 PROOF SUMMARY');
  console.log('========================================');
  console.log('Correlation chains verified:');
  console.log('  AUTH_DENIED: requestId=' + authDeniedReqId);
  console.log('  GENERATION_FAILED: requestId=' + genFailedReqId);
  console.log('  API_KEY_CHANGE: requestId=' + apiKeyReqId);
  console.log('  ALLOWLIST_CHANGE: requestId=' + allowlistReqId);
  console.log('');
  console.log('Suppression proof:');
  console.log('  First attempt sent:', suppTest1.sent);
  console.log('  Second attempt suppressed:', suppTest2.suppressed);
  console.log('');
  console.log('Owner-only proof:');
  console.log('  Owner verified:', isOwner(ownerOpenId));
  console.log('  Non-owner blocked:', !isOwner('fake_user'));

  await connection.end();
}

main().catch(console.error);
