/**
 * Test script to trigger AUTH_DENIED audit log
 * This simulates a user who is authenticated but NOT on the allowlist
 */
import { logAuthDenied } from '../server/_core/auditLog';

async function main() {
  console.log('=== Triggering AUTH_DENIED audit log ===');
  
  // Simulate a denied auth attempt for a non-allowlisted user
  const fakeReq = {
    ip: '192.168.1.100',
    headers: {
      'user-agent': 'Gate3-Test-Script/1.0',
      'x-forwarded-for': '203.0.113.50'
    }
  } as any;
  
  await logAuthDenied(
    'fake_user_not_on_allowlist_12345',
    'Access denied. Zidni Forge is a private internal tool.',
    fakeReq
  );
  
  console.log('AUTH_DENIED audit log written successfully');
}

main().catch(console.error);
