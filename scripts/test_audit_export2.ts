/**
 * Test audit export endpoint - admin-only access verification
 */
import { exportAuditLogs, getAuditStats, validateAdminAccess } from '../server/_core/auditExport';
import { isOwner, hasAdminAccess, getStaffMember } from '../server/_core/allowlist';
import { ENV } from '../server/_core/env';

async function main() {
  console.log('=== AUDIT EXPORT ADMIN-ONLY VERIFICATION ===\n');
  
  // Check owner open ID
  console.log('--- Environment Check ---');
  console.log(`OWNER_OPEN_ID from ENV: ${ENV.ownerOpenId}`);
  console.log(`process.env.OWNER_OPEN_ID: ${process.env.OWNER_OPEN_ID}`);
  
  const ownerOpenId = ENV.ownerOpenId || process.env.OWNER_OPEN_ID || '';
  console.log(`Using ownerOpenId: ${ownerOpenId}`);
  console.log(`isOwner check: ${isOwner(ownerOpenId)}`);
  console.log(`hasAdminAccess check: ${hasAdminAccess(ownerOpenId)}`);
  console.log(`getStaffMember: ${JSON.stringify(getStaffMember(ownerOpenId))}`);
  
  // Test 1: Owner access (should succeed)
  console.log('\n--- Test 1: Owner access ---');
  const ownerResult = await exportAuditLogs(ownerOpenId, { days: 7 });
  console.log(`Success: ${ownerResult.success}`);
  console.log(`Count: ${ownerResult.count}`);
  console.log(`Error: ${ownerResult.error || 'none'}`);
  if (ownerResult.success && ownerResult.data.length > 0) {
    console.log(`Sample row: ${JSON.stringify(ownerResult.data[0])}`);
  }
  
  // Test 2: Non-admin access (should fail with 403)
  console.log('\n--- Test 2: Non-admin access (fake_staff_user) ---');
  const staffResult = await exportAuditLogs('fake_staff_user_not_admin', { days: 7 });
  console.log(`Success: ${staffResult.success}`);
  console.log(`Count: ${staffResult.count}`);
  console.log(`Error: ${staffResult.error || 'none'}`);
  
  // Test 3: Anonymous access (should fail)
  console.log('\n--- Test 3: Anonymous access (empty openId) ---');
  const anonResult = await exportAuditLogs('', { days: 7 });
  console.log(`Success: ${anonResult.success}`);
  console.log(`Count: ${anonResult.count}`);
  console.log(`Error: ${anonResult.error || 'none'}`);
  
  // Test 4: Stats endpoint (owner)
  console.log('\n--- Test 4: Audit stats (owner) ---');
  const statsResult = await getAuditStats(ownerOpenId, 7);
  console.log(`Success: ${statsResult.success}`);
  if (statsResult.stats) {
    console.log(`Total logs: ${statsResult.stats.totalLogs}`);
    console.log(`Success count: ${statsResult.stats.successCount}`);
    console.log(`Fail count: ${statsResult.stats.failCount}`);
    console.log(`By action:`, JSON.stringify(statsResult.stats.byAction));
  }
  console.log(`Error: ${statsResult.error || 'none'}`);
  
  // Test 5: Stats endpoint (non-admin)
  console.log('\n--- Test 5: Audit stats (non-admin) ---');
  const statsResult2 = await getAuditStats('fake_staff_user', 7);
  console.log(`Success: ${statsResult2.success}`);
  console.log(`Error: ${statsResult2.error || 'none'}`);
  
  console.log('\n=== VERIFICATION COMPLETE ===');
}

main().catch(console.error);
