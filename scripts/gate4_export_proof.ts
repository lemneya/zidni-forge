/**
 * Gate 4 Export Endpoint Proof
 * Tests: owner OK, non-admin 403, anon denied
 */
import { isOwner, hasAdminAccess, getStaffMember } from '../server/_core/allowlist';
import { validateAdminAccess, exportAuditLogs, getAuditStats } from '../server/_core/auditExport';

async function main() {
  console.log('========================================');
  console.log('GATE 4 EXPORT ENDPOINT PROOF');
  console.log('========================================');

  const ownerOpenId = process.env.OWNER_OPEN_ID || '';
  
  console.log('\n--- Environment Check ---');
  console.log('OWNER_OPEN_ID from ENV:', ownerOpenId);
  console.log('isOwner check:', isOwner(ownerOpenId));
  console.log('hasAdminAccess check:', hasAdminAccess(ownerOpenId));
  console.log('getStaffMember:', JSON.stringify(getStaffMember(ownerOpenId)));

  // Test 1: Owner access (should succeed)
  console.log('\n--- Test 1: Owner access ---');
  const ownerAccess = validateAdminAccess(ownerOpenId);
  console.log('validateAdminAccess result:', JSON.stringify(ownerAccess));
  if (ownerAccess.allowed) {
    const result = await exportAuditLogs(ownerOpenId, { days: 1 });
    console.log('Success:', result.success);
    console.log('Count:', result.count);
    if (result.data.length > 0) {
      console.log('Sample row:', JSON.stringify({
        id: result.data[0].id,
        timestamp: result.data[0].timestamp,
        action: result.data[0].action,
        status: result.data[0].status
      }));
    }
    console.log('Error:', result.error || 'none');
  }

  // Test 2: Non-admin access (should fail with 403)
  console.log('\n--- Test 2: Non-admin access (fake_staff_user) ---');
  const nonAdminResult = await exportAuditLogs('fake_staff_user', { days: 1 });
  console.log('Success:', nonAdminResult.success);
  console.log('Count:', nonAdminResult.count);
  console.log('Error:', nonAdminResult.error || 'none');

  // Test 3: Anonymous access (should fail)
  console.log('\n--- Test 3: Anonymous access (empty openId) ---');
  const anonResult = await exportAuditLogs('', { days: 1 });
  console.log('Success:', anonResult.success);
  console.log('Count:', anonResult.count);
  console.log('Error:', anonResult.error || 'none');

  // Test 4: Audit stats (owner)
  console.log('\n--- Test 4: Audit stats (owner) ---');
  const statsResult = await getAuditStats(ownerOpenId, 7);
  console.log('Success:', statsResult.success);
  if (statsResult.stats) {
    console.log('Total logs:', statsResult.stats.totalLogs);
    console.log('Success count:', statsResult.stats.successCount);
    console.log('Fail count:', statsResult.stats.failCount);
    console.log('By action:', JSON.stringify(statsResult.stats.byAction));
  }
  console.log('Error:', statsResult.error || 'none');

  // Test 5: Audit stats (non-admin)
  console.log('\n--- Test 5: Audit stats (non-admin) ---');
  const statsNonAdmin = await getAuditStats('fake_staff_user', 7);
  console.log('Success:', statsNonAdmin.success);
  console.log('Error:', statsNonAdmin.error || 'none');

  console.log('\n========================================');
  console.log('EXPORT ENDPOINT PROOF COMPLETE');
  console.log('========================================');
}

main().catch(console.error);
