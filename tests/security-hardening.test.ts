import crypto from 'node:crypto';
import { handleWorkerRequest } from '../src/server/workerHandler';
import { handleApiRoute } from '../src/server/api';
import {
  registerUser,
  loginUser,
  verifyEmail,
  syncClientUser,
  deleteUserAccount,
  getUserByToken,
  forgotPassword,
  resetPassword
} from '../src/server/userStore';
import { fetchCompleteBookText } from '../src/server/bookContentService';
import {
  generateTotpSecret,
  verifyTotpCode,
  isSafeExternalUrl,
  safePathJoin,
  isAllowedOrigin,
  checkRateLimit,
  maskEmail,
  sanitizeLogValue,
  verifyAdminKey
} from '../src/server/security';

async function runSecurityHardeningSuite() {
  console.log('=== NeoNova Comprehensive Security Hardening Verification ===');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, name: string) {
    total++;
    if (condition) {
      console.log(`✓ [PASS] ${name}`);
      passed++;
    } else {
      console.error(`✗ [FAIL] ${name}`);
      process.exitCode = 1;
    }
  }

  const seed = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const victimEmail = `victim_${seed}@test.edu`;
  const victimUser = `victim_${seed}`;
  const attackerEmail = `attacker_${seed}@test.edu`;
  const attackerUser = `attacker_${seed}`;
  const strongPass = 'Str0ng!Pass#2027';

  const victim = registerUser({
    email: victimEmail,
    username: victimUser,
    password: strongPass,
    confirmPassword: strongPass,
    grade: 'Grade 10',
    studentName: 'Victim Student'
  });
  const attacker = registerUser({
    email: attackerEmail,
    username: attackerUser,
    password: strongPass,
    confirmPassword: strongPass,
    grade: 'Grade 9',
    studentName: 'Attacker Student'
  });

  assert(victim.success && !!victim.token, 'Setup: victim account registered');
  assert(attacker.success && !!attacker.token, 'Setup: attacker account registered');

  // 1. Account Takeover via verifyEmail on already-verified account
  const hijackedVerify = verifyEmail({ email: victimEmail, code: '000000' });
  assert(!hijackedVerify.success && !hijackedVerify.token, '1. verifyEmail refuses token rotation for already-verified account');

  // 2. Account Takeover via syncClientUser with forged token
  const hijackedSync = syncClientUser({ id: victim.user!.id, email: victimEmail, username: victimUser }, 'forged_token_12345678901234567890');
  assert(!hijackedSync.success && !hijackedSync.token, '2. syncClientUser blocks session hijack without valid existing token');

  // 3. Verify victim's real session still intact after hijack attempts
  assert(getUserByToken(victim.token)?.id === victim.user!.id, '3. Victim session untouched after hijack attempts');

  // 4. IDOR: update-profile without auth rejected (401)
  const unauthProfile = await handleApiRoute('/api/auth/update-profile', { userId: victim.user!.id, studentName: 'Hacked!' });
  assert(unauthProfile.status === 401, '4. Unauthenticated /api/auth/update-profile rejected with 401');

  // 5. IDOR: attacker tries to update victim's userId -> updates only attacker's own profile
  const crossProfile = await handleApiRoute(
    '/api/auth/update-profile',
    { userId: victim.user!.id, studentName: 'Attempted Override' },
    {},
    { authHeader: `Bearer ${attacker.token}` }
  );
  assert(crossProfile.status === 200 && crossProfile.data.user.id === attacker.user!.id, '5. Cross-user profile update scoped strictly to caller');
  assert(getUserByToken(victim.token)?.studentName === 'Victim Student', '5b. Victim profile remains unmodified');

  // 6. IDOR: unauthenticated & cross-user account deletion blocked
  const delNoAuth = await handleApiRoute('/api/delete-account-request', { userId: victim.user!.id, email: victimEmail, nickname: 'Victim Student' });
  assert(delNoAuth.status === 401, '6a. Unauthenticated /api/delete-account-request blocked with 401');
  const delDirect = deleteUserAccount({ userId: victim.user!.id, email: victimEmail, identifier: 'Victim Student' });
  assert(delDirect.deletedCount === 0, '6b. deleteUserAccount refuses deletion without session token');
  const delCross = deleteUserAccount({ userId: victim.user!.id, token: attacker.token });
  assert(delCross.deletedCount === 0, '6c. deleteUserAccount refuses cross-account deletion with attacker token');
  assert(getUserByToken(victim.token) !== null, '6d. Victim account still exists after deletion attacks');

  // 7. IDOR: unauthenticated /api/payment/my-orders and /api/student/memory rejected (401)
  const ordersNoAuth = await handleApiRoute('/api/payment/my-orders', { accountId: victim.user!.id, email: victimEmail });
  assert(ordersNoAuth.status === 401, '7a. Unauthenticated /api/payment/my-orders rejected with 401');
  const memNoAuth = await handleApiRoute('/api/student/memory', { userId: victim.user!.id });
  assert(memNoAuth.status === 401, '7b. Unauthenticated /api/student/memory rejected with 401');
  const revNoAuth = await handleApiRoute('/api/student/exam-revision', { userId: victim.user!.id });
  assert(revNoAuth.status === 401, '7c. Unauthenticated /api/student/exam-revision rejected with 401');

  // 8. Privilege Escalation: unverified /api/user/save-subscription self-upgrade blocked (403)
  const selfUpgrade = await handleApiRoute(
    '/api/user/save-subscription',
    { planTier: 'pro', billingCycle: 'yearly' },
    {},
    { authHeader: `Bearer ${attacker.token}` }
  );
  assert(selfUpgrade.status === 403, '8. Unverified self-upgrade to Pro blocked with 403');
  assert(getUserByToken(attacker.token)?.planTier === 'starter', '8b. Attacker remains on starter tier');

  // 9. Hardcoded Admin Keys removed & rejected
  const oldKey = ['naisarg', 'admin', '2026'].join('-');
  assert(verifyAdminKey(oldKey, { ADMIN_KEY: '' }) === false, '9a. Old hardcoded admin key rejected when ADMIN_KEY unset');
  const prodAdminTry = await handleApiRoute('/api/admin/transactions', { adminKey: oldKey }, { NODE_ENV: 'production' });
  assert(prodAdminTry.status === 403, '9b. /api/admin/transactions rejects old hardcoded key with 403');

  // 10. Production hides simulation endpoints, resetCode, verificationCode & unsigned webhooks
  const simProd = await handleApiRoute('/api/payment/simulate-provider-settlement', { providerReference: 'FAKE123', amount: 99 }, { NODE_ENV: 'production' });
  assert(simProd.status === 404, '10a. simulate-provider-settlement disabled (404) in production');
  const unsignedHook = await handleApiRoute('/api/payment/webhook', { event: 'payment.captured' }, { NODE_ENV: 'production' });
  assert(unsignedHook.status === 400, '10b. Unsigned payment webhook rejected in production');
  const unsignedProvider = await handleApiRoute('/api/payment/provider-settlement', { providerReference: 'FAKE', amount: 99 }, { NODE_ENV: 'production' });
  assert(unsignedProvider.status === 401, '10c. Unsigned provider settlement webhook rejected in production');
  const forgotProd = await handleApiRoute('/api/auth/forgot-password', { identifier: victimEmail }, { NODE_ENV: 'production' });
  assert(forgotProd.status === 200 && !forgotProd.data.resetCode, '10d. forgot-password hides resetCode in production');
  const forgotDev = forgotPassword(victimEmail);
  assert(forgotDev.success && !!forgotDev.resetCode, '10e. forgotPassword generates CSPRNG resetCode internally');
  const badReset = resetPassword({ identifier: victimEmail, code: '111111', newPassword: 'NewStrongPassword1!', confirmPassword: 'NewStrongPassword1!' });
  assert(!badReset.success, '10f. resetPassword rejects wrong reset code');

  // 11. Brute-force lockout on loginUser
  const bruteEmail = `brute_${seed}@test.edu`;
  registerUser({ email: bruteEmail, username: `brute_${seed}`, password: strongPass, confirmPassword: strongPass });
  for (let i = 0; i < 5; i++) {
    loginUser({ identifier: bruteEmail, password: 'WrongPassword!' });
  }
  const lockedAttempt = loginUser({ identifier: bruteEmail, password: strongPass });
  assert(!lockedAttempt.success && (lockedAttempt.error || '').toLowerCase().includes('too many failed'), '11. Brute-force lockout blocks account after 5 failed logins');

  // 12. Path traversal & SSRF protection
  const traversalResult = await fetchCompleteBookText({ bookId: '../../users_db' });
  assert(!traversalResult.success, '12a. bookContentService blocks path traversal bookId');
  assert(safePathJoin('/tmp/cache', '../etc/passwd') === null, '12b. safePathJoin rejects parent directory traversal');
  assert(isSafeExternalUrl('http://169.254.169.254/latest/meta-data/', ['www.gutenberg.org']) === false, '12c. SSRF guard blocks AWS metadata IP');
  assert(isSafeExternalUrl('https://localhost/secret', ['localhost']) === false, '12d. SSRF guard blocks localhost');
  assert(isSafeExternalUrl('https://www.gutenberg.org/cache/epub/11/pg11.txt', ['www.gutenberg.org']) === true, '12e. SSRF guard allows authorized gutenberg host');

  // 13. CORS & security headers on Worker handler
  const evilCorsRes = await handleWorkerRequest(
    new Request('https://neonovastudy.com/api/health', {
      method: 'GET',
      headers: { Origin: 'https://evil-attacker.example.com' }
    })
  );
  assert(evilCorsRes.status === 403, '13a. Worker blocks disallowed CORS origin with 403');
  const goodRes = await handleWorkerRequest(
    new Request('https://neonovastudy.com/api/health', {
      method: 'GET',
      headers: { Origin: 'https://neonovastudy.com' }
    })
  );
  assert(goodRes.headers.get('X-Content-Type-Options') === 'nosniff', '13b. X-Content-Type-Options: nosniff header set');
  assert(!!goodRes.headers.get('Content-Security-Policy'), '13c. Content-Security-Policy header set');
  assert(goodRes.headers.get('Access-Control-Allow-Origin') === 'https://neonovastudy.com', '13d. Exact origin echoed (no wildcard *)');
  assert(isAllowedOrigin('https://evil-attacker.example.com') === false, '13e. Origin allowlist rejects untrusted domains');

  // 14. Rate limiter, secret redaction & TOTP MFA primitives
  const rlKey = `test_rl_${seed}`;
  const r1 = checkRateLimit(rlKey, 2, 10_000);
  const r2 = checkRateLimit(rlKey, 2, 10_000);
  const r3 = checkRateLimit(rlKey, 2, 10_000);
  assert(r1.allowed && r2.allowed && !r3.allowed, '14a. Sliding-window rate limiter enforces quota');
  assert(maskEmail('student@gmail.com') === 's***@gmail.com', '14b. Log email masking redacts local part');
  assert(!sanitizeLogValue('Authorization: Bearer neo_sess_abcdef1234567890').includes('abcdef'), '14c. Log sanitizer redacts session tokens');
  const totpSecret = generateTotpSecret();
  assert(totpSecret.length >= 32 && !verifyTotpCode(totpSecret, 'abcdef'), '14d. TOTP MFA helper rejects malformed codes');

  // Cleanup test accounts via authenticated deletion
  const cleanedVictim = await handleApiRoute('/api/delete-account-request', {}, {}, { authHeader: `Bearer ${victim.token}` });
  const cleanedAttacker = await handleApiRoute('/api/delete-account-request', {}, {}, { authHeader: `Bearer ${attacker.token}` });
  assert(cleanedVictim.status === 200 && cleanedAttacker.status === 200, 'Cleanup: authenticated self-deletion succeeds');

  console.log(`\n=== Security Hardening Suite: ${passed}/${total} passed ===\n`);
  if (passed !== total) {
    process.exit(1);
  }
}

runSecurityHardeningSuite().catch(err => {
  console.error('Security hardening suite failed:', err);
  process.exit(1);
});
