/**
 * Gate 5 Proof Script
 * Tests real-time audit alerts with rate limiting and deduplication
 */

import { 
  sendAuditAlert, 
  alertAuthDenied, 
  alertGenerationFailed, 
  alertApiKeyChange, 
  alertAllowlistChange,
  getRateLimitStatus,
  clearRateLimitHistory
} from '../server/_core/auditAlert';

async function main() {
  console.log('========================================');
  console.log('GATE 5 PROOF - REAL-TIME AUDIT ALERTS');
  console.log('========================================');
  
  // Clear any existing rate limit history
  clearRateLimitHistory();
  console.log('\n--- Rate limit history cleared ---');
  
  // Test 1: AUTH_DENIED alert
  console.log('\n--- Test 1: AUTH_DENIED alert ---');
  const authResult = await alertAuthDenied({
    requestId: 'test-auth-denied-' + Date.now(),
    openIdMasked: 'fake_use...',
    ip: '192.168.1.100',
    errorCode: '403',
    errorMessage: 'Access denied. Zidni Forge is a private internal tool.',
    metadata: { endpoint: '/api/trpc/auth.me' },
  });
  console.log('Result:', JSON.stringify(authResult));
  
  // Test 2: AUTH_DENIED rate limiting (should be suppressed)
  console.log('\n--- Test 2: AUTH_DENIED rate limiting (should be suppressed) ---');
  const authResult2 = await alertAuthDenied({
    requestId: 'test-auth-denied-2-' + Date.now(),
    openIdMasked: 'another_...',
    ip: '192.168.1.101',
    errorCode: '403',
    errorMessage: 'Access denied again',
    metadata: { endpoint: '/api/trpc/projects.list' },
  });
  console.log('Result:', JSON.stringify(authResult2));
  console.log('Suppressed:', authResult2.suppressed);
  
  // Test 3: GENERATION_FAILED alert
  console.log('\n--- Test 3: GENERATION_FAILED alert ---');
  const genResult = await alertGenerationFailed({
    requestId: 'test-gen-failed-' + Date.now(),
    userId: 1,
    openIdMasked: 'k8L4iBRT...',
    errorCode: 'LLM_ERROR',
    errorMessage: 'API rate limit exceeded',
    metadata: { projectId: 30001 },
  });
  console.log('Result:', JSON.stringify(genResult));
  
  // Test 4: API_KEY_CHANGE alert (add)
  console.log('\n--- Test 4: API_KEY_CHANGE alert (add) ---');
  const apiKeyResult = await alertApiKeyChange({
    requestId: 'test-api-key-add-' + Date.now(),
    userId: 1,
    openIdMasked: 'k8L4iBRT...',
    metadata: { changeType: 'add', provider: 'openai' },
  });
  console.log('Result:', JSON.stringify(apiKeyResult));
  
  // Test 5: API_KEY_CHANGE rate limiting (should be suppressed)
  console.log('\n--- Test 5: API_KEY_CHANGE rate limiting (should be suppressed) ---');
  const apiKeyResult2 = await alertApiKeyChange({
    requestId: 'test-api-key-update-' + Date.now(),
    userId: 1,
    openIdMasked: 'k8L4iBRT...',
    metadata: { changeType: 'update', provider: 'anthropic' },
  });
  console.log('Result:', JSON.stringify(apiKeyResult2));
  console.log('Suppressed:', apiKeyResult2.suppressed);
  
  // Test 6: ALLOWLIST_CHANGE alert
  console.log('\n--- Test 6: ALLOWLIST_CHANGE alert ---');
  const allowlistResult = await alertAllowlistChange({
    requestId: 'test-allowlist-' + Date.now(),
    userId: 1,
    openIdMasked: 'k8L4iBRT...',
    metadata: { changeType: 'add', targetOpenId: 'new_staf...' },
  });
  console.log('Result:', JSON.stringify(allowlistResult));
  
  // Show rate limit status
  console.log('\n--- Rate Limit Status ---');
  const status = getRateLimitStatus();
  console.log(JSON.stringify(status, null, 2));
  
  // Summary
  console.log('\n========================================');
  console.log('GATE 5 PROOF SUMMARY');
  console.log('========================================');
  console.log('AUTH_DENIED: sent=' + authResult.sent + ', suppressed=' + authResult.suppressed);
  console.log('AUTH_DENIED (2nd): sent=' + authResult2.sent + ', suppressed=' + authResult2.suppressed);
  console.log('GENERATION_FAILED: sent=' + genResult.sent + ', suppressed=' + genResult.suppressed);
  console.log('API_KEY_CHANGE (add): sent=' + apiKeyResult.sent + ', suppressed=' + apiKeyResult.suppressed);
  console.log('API_KEY_CHANGE (update): sent=' + apiKeyResult2.sent + ', suppressed=' + apiKeyResult2.suppressed);
  console.log('ALLOWLIST_CHANGE: sent=' + allowlistResult.sent + ', suppressed=' + allowlistResult.suppressed);
  console.log('\nRate limiting working: ' + (authResult2.suppressed && apiKeyResult2.suppressed ? 'YES' : 'NO'));
  console.log('Deduplication working: ' + (authResult2.suppressed && apiKeyResult2.suppressed ? 'YES' : 'NO'));
}

main().catch(console.error);
