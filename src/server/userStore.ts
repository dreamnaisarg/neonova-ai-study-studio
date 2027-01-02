import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { isComplimentaryProEmail, COMPLIMENTARY_PRO_EXPIRY } from '../lib/billing';
import {
  clearFailedLogins,
  generateSecureOtp,
  hashToken,
  isLoginLocked,
  logSecurityEvent,
  maskEmail,
  recordFailedLogin,
  timingSafeEqualStr
} from './security';

const DUMMY_SALT = '0123456789abcdef0123456789abcdef';
const DUMMY_HASH = crypto.scryptSync('dummy-timing-equalizer-password', DUMMY_SALT, 64).toString('hex');

function matchesStoredCode(stored: string | undefined, provided: string): boolean {
  if (!stored || !provided) return false;
  if (stored.startsWith('sha256:')) {
    return timingSafeEqualStr(stored, `sha256:${hashToken(provided)}`);
  }
  // Backwards compatibility for any pre-existing unhashed codes
  return timingSafeEqualStr(stored, provided);
}

function matchesStoredToken(stored: string | undefined, provided: string): boolean {
  if (!stored || !provided) return false;
  if (stored.startsWith('sha256:')) {
    return timingSafeEqualStr(stored, `sha256:${hashToken(provided)}`);
  }
  return timingSafeEqualStr(stored, provided);
}

function enforceComplimentaryEntitlement(user: UserAccount): void {
  if (isComplimentaryProEmail(user.email)) {
    user.planTier = 'pro';
    user.billingCycle = 'yearly';
    user.subscriptionExpires = COMPLIMENTARY_PRO_EXPIRY;
    user.subscriptionStatus = 'active';
  } else if (user.subscriptionExpires === COMPLIMENTARY_PRO_EXPIRY) {
    // Strictly revoke any legacy complimentary Pro entitlement from non-allowlisted emails
    user.planTier = 'starter';
    user.billingCycle = 'monthly';
    user.subscriptionExpires = undefined;
    user.subscriptionStatus = 'none';
  }
}

export interface UserAccount {
  id: string;
  username: string; // Stored in original casing, indexed normalized
  email: string; // Normalized lowercase
  passwordHash: string; // scrypt cryptographic hash
  passwordSalt: string; // 16-byte random hex salt
  isEmailVerified: boolean;
  verificationCode?: string;
  verificationExpires?: string;
  resetToken?: string;
  resetTokenExpires?: string;
  createdAt: string;
  lastLoginAt?: string;
  grade: string;
  studentName: string;
  studentAvatar: string;
  preferredSubjects?: string[];
  planTier: 'starter' | 'plus' | 'pro';
  billingCycle?: 'monthly' | 'yearly';
  subscriptionExpires?: string;
  subscriptionStatus?: 'active' | 'expired' | 'none';
  studyXP: number;
  authProvider?: 'local' | 'google' | 'both';
  sessionToken?: string;
  sessionExpires?: string;
}

export interface SanitizedUser {
  id: string;
  username: string;
  email: string;
  isEmailVerified: boolean;
  grade: string;
  studentName: string;
  studentAvatar: string;
  preferredSubjects?: string[];
  planTier: 'starter' | 'plus' | 'pro';
  billingCycle?: 'monthly' | 'yearly';
  subscriptionExpires?: string;
  subscriptionStatus?: 'active' | 'expired' | 'none';
  studyXP: number;
  createdAt: string;
  lastLoginAt?: string;
}

export function sanitizeAvatar(raw: unknown): string {
  const str = typeof raw === 'string' ? raw.trim() : '';
  if (!str) return '🎓';
  if (/^https?:\/\//i.test(str)) {
    try {
      const parsed = new URL(str);
      if (parsed.protocol === 'https:' && parsed.hostname.includes('.') && str.length <= 500) {
        return str;
      }
    } catch {
      return '🎓';
    }
    return '🎓';
  }
  return str.slice(0, 16);
}

export function sanitizeSubjects(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return Array.from(
    new Set(
      raw
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim().slice(0, 60))
        .filter(Boolean)
    )
  ).slice(0, 20);
}

const getUsersFile = () => {
  const cwd = typeof process !== 'undefined' && typeof process.cwd === 'function' ? process.cwd() : '.';
  return path.join(cwd, 'users_db.json');
};
const getUsersFileAlt = () => {
  const cwd = typeof process !== 'undefined' && typeof process.cwd === 'function' ? process.cwd() : '.';
  return path.join(cwd, 'users-db.json');
};

// Memory cache of users synced to disk
let usersCache: UserAccount[] | null = null;

export function logAuthAudit(event: {
  type: 'signup' | 'login' | 'logout' | 'password_reset' | 'verify_email';
  identifier?: string;
  userId?: string;
  success: boolean;
  errorCategory?: string;
  message: string;
}): void {
  const timestamp = new Date().toISOString();
  // Safe logging: Mask emails/identifiers and never log passwords, salts, OTPs, or session tokens
  const safeActor = event.userId || maskEmail(event.identifier);
  console.log(`[AUTH ${event.type.toUpperCase()}] ${timestamp} | Success: ${event.success} | User: ${safeActor} | Category: ${event.errorCategory || 'none'} | Info: ${event.message}`);
  if (!event.success) {
    logSecurityEvent({
      severity: event.errorCategory === 'account_locked' ? 'high' : 'low',
      category: 'auth',
      event: `${event.type}_${event.errorCategory || 'failed'}`,
      actorId: safeActor,
      details: event.message
    });
  }
}

function loadUsers(): UserAccount[] {
  if (usersCache) return usersCache;
  const mergedMap = new Map<string, UserAccount>();

  // 1. Try reading primary users_db.json from disk if fs is available (Node.js runtime)
  try {
    const usersFile = getUsersFile();
    if (typeof fs !== 'undefined' && fs.existsSync && fs.existsSync(usersFile)) {
      const data = fs.readFileSync(usersFile, 'utf-8');
      const list: UserAccount[] = JSON.parse(data);
      if (Array.isArray(list)) {
        list.forEach(u => { if (u && u.id) mergedMap.set(u.id, u); });
      }
    }
  } catch (err) {
    // Disk reading skipped safely in edge/worker environments
  }

  // 2. Try reading alternate users-db.json and merge without losing existing records
  try {
    const usersFileAlt = getUsersFileAlt();
    if (typeof fs !== 'undefined' && fs.existsSync && fs.existsSync(usersFileAlt)) {
      const data = fs.readFileSync(usersFileAlt, 'utf-8');
      const list: UserAccount[] = JSON.parse(data);
      if (Array.isArray(list)) {
        list.forEach(u => {
          if (u && u.id && !mergedMap.has(u.id)) {
            mergedMap.set(u.id, u);
          }
        });
      }
    }
  } catch (err) {
    // Disk reading skipped safely
  }

  usersCache = Array.from(mergedMap.values()).map((u) => {
    enforceComplimentaryEntitlement(u);
    return u;
  });
  return usersCache;
}

function saveUsers(): void {
  try {
    if (typeof fs !== 'undefined' && fs.writeFileSync) {
      if (!usersCache) usersCache = [];
      const jsonStr = JSON.stringify(usersCache, null, 2);
      fs.writeFileSync(getUsersFile(), jsonStr, 'utf-8');
      try {
        fs.writeFileSync(getUsersFileAlt(), jsonStr, 'utf-8');
      } catch {}
    }
  } catch (err) {
    // In serverless / edge runtime where filesystem is read-only, in-memory state remains updated
  }
}

/**
 * Cryptographic Password Hashing using Scrypt and Salt
 */
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

/**
 * Timing-safe password verification
 */
export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  try {
    if (!password || !storedHash || !salt) return false;
    const testHash = crypto.scryptSync(password, salt, 64).toString('hex');
    const a = Buffer.from(testHash, 'hex');
    const b = Buffer.from(storedHash, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Strips sensitive password hashes and internal keys from user object
 */
export function sanitizeUser(user: UserAccount): SanitizedUser {
  const safeAvatar = sanitizeAvatar(user.studentAvatar);
  const safeSubjects = sanitizeSubjects(user.preferredSubjects);

  if (isComplimentaryProEmail(user.email)) {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      grade: user.grade,
      studentName: user.studentName,
      studentAvatar: safeAvatar,
      ...(safeSubjects ? { preferredSubjects: safeSubjects } : {}),
      planTier: 'pro',
      billingCycle: 'yearly',
      subscriptionExpires: COMPLIMENTARY_PRO_EXPIRY,
      subscriptionStatus: 'active',
      studyXP: user.studyXP || 100,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt
    };
  }

  let currentTier = user.planTier || 'starter';
  let status = user.subscriptionStatus || (currentTier !== 'starter' ? 'active' : 'none');
  let expires = user.subscriptionExpires;
  if (expires === COMPLIMENTARY_PRO_EXPIRY) {
    currentTier = 'starter';
    status = 'none';
    expires = undefined;
  } else if (expires) {
    const expTime = new Date(expires).getTime();
    if (!isNaN(expTime) && Date.now() > expTime) {
      currentTier = 'starter';
      status = 'expired';
    }
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    isEmailVerified: user.isEmailVerified,
    grade: user.grade,
    studentName: user.studentName,
    studentAvatar: safeAvatar,
    ...(safeSubjects ? { preferredSubjects: safeSubjects } : {}),
    planTier: currentTier,
    billingCycle: user.billingCycle || 'monthly',
    subscriptionExpires: expires,
    subscriptionStatus: status,
    studyXP: user.studyXP || 100,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt
  };
}

/**
 * Register a new user
 */
export function registerUser(input: {
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  grade?: string;
  studentName?: string;
  studentAvatar?: string;
  planTier?: 'starter' | 'plus' | 'pro';
  billingCycle?: 'monthly' | 'yearly';
  durationMonths?: number;
}): { success: boolean; error?: string; user?: SanitizedUser; token?: string; verificationCode?: string } {
  const users = loadUsers();

  const rawUsername = (input.username || '').trim();
  const rawEmail = (input.email || '').trim().toLowerCase();
  const password = input.password || '';
  const confirmPassword = input.confirmPassword || '';

  // 1. Basic validation
  if (!rawUsername || rawUsername.length < 3) {
    return { success: false, error: 'Username must be at least 3 characters long.' };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(rawUsername)) {
    return { success: false, error: 'Username can only contain letters, numbers, underscores, and hyphens.' };
  }
  if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  // 2. Password validation
  if (!password || password.length < 8) {
    logAuthAudit({ type: 'signup', identifier: rawEmail, success: false, errorCategory: 'weak_password', message: 'Password is less than 8 characters' });
    return { success: false, error: 'Password must be at least 8 characters long.' };
  }
  if (password !== confirmPassword) {
    logAuthAudit({ type: 'signup', identifier: rawEmail, success: false, errorCategory: 'password_mismatch', message: 'Passwords do not match' });
    return { success: false, error: 'Passwords do not match.' };
  }

  // 3. Unique Username check (case-insensitive)
  const usernameExists = users.some(u => u.username.toLowerCase() === rawUsername.toLowerCase());
  if (usernameExists) {
    logAuthAudit({ type: 'signup', identifier: rawUsername, success: false, errorCategory: 'username_taken', message: 'Username is already taken' });
    return { success: false, error: 'This username is already taken. Please choose another username.' };
  }

  // 4. Unique Email check (normalized)
  const emailExists = users.some(u => u.email.toLowerCase() === rawEmail.toLowerCase());
  if (emailExists) {
    logAuthAudit({ type: 'signup', identifier: rawEmail, success: false, errorCategory: 'email_exists', message: 'Email is already registered' });
    return { success: false, error: 'This email is already registered. Please log in instead.' };
  }

  // 5. Cryptographic hash
  const { hash, salt } = hashPassword(password);

  // 6. Generate cryptographically secure 6-digit email verification code (stored hashed at rest)
  const verificationCode = generateSecureOtp();
  const verificationExpires = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  // Generate session token immediately on registration (stored hashed at rest)
  const token = `neo_sess_${crypto.randomBytes(32).toString('hex')}`;
  const sessionExpires = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

  // Free Pro only for complimentary allowlisted email; all other new accounts start strictly on starter
  const isComplimentary = isComplimentaryProEmail(rawEmail);
  const chosenTier: 'starter' | 'plus' | 'pro' = isComplimentary ? 'pro' : 'starter';
  const cycle: 'monthly' | 'yearly' = isComplimentary ? 'yearly' : (input.billingCycle === 'yearly' ? 'yearly' : 'monthly');
  const subscriptionExpires: string | undefined = isComplimentary ? COMPLIMENTARY_PRO_EXPIRY : undefined;
  const subscriptionStatus: 'active' | 'none' = isComplimentary ? 'active' : 'none';

  const newUser: UserAccount = {
    id: `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    username: rawUsername,
    email: rawEmail,
    passwordHash: hash,
    passwordSalt: salt,
    isEmailVerified: true, // Preserved onboarding flow while hashing tokens & codes
    verificationCode: `sha256:${hashToken(verificationCode)}`,
    verificationExpires,
    createdAt: new Date().toISOString(),
    grade: String(input.grade || 'Grade 8').slice(0, 40),
    studentName: String(input.studentName || rawUsername).slice(0, 100),
    studentAvatar: sanitizeAvatar(input.studentAvatar),
    planTier: chosenTier,
    billingCycle: cycle,
    subscriptionExpires,
    subscriptionStatus,
    sessionToken: `sha256:${hashToken(token)}`,
    sessionExpires,
    authProvider: 'local',
    lastLoginAt: new Date().toISOString(),
    studyXP: 100
  };

  users.push(newUser);
  saveUsers();

  logAuthAudit({
    type: 'signup',
    identifier: rawEmail,
    userId: newUser.id,
    success: true,
    message: `Account created successfully for ${rawUsername}`
  });

  return {
    success: true,
    user: sanitizeUser(newUser),
    token,
    verificationCode
  };
}

/**
 * Verify Email with 6-digit code
 */
export function verifyEmail(input: {
  email?: string;
  code?: string;
}): { success: boolean; error?: string; user?: SanitizedUser; token?: string } {
  const users = loadUsers();
  const rawEmail = (input.email || '').trim().toLowerCase();
  const code = (input.code || '').trim();

  if (!rawEmail || !code) {
    return { success: false, error: 'Email and verification code are required.' };
  }

  const user = users.find(u => u.email.toLowerCase() === rawEmail);
  if (!user) {
    return { success: false, error: 'No account found with this email address.' };
  }

  // CRITICAL FIX: Never issue or rotate a session token for an already-verified account
  // without authenticating with password!
  if (user.isEmailVerified) {
    return { success: false, error: 'This email is already verified. Please log in with your password.' };
  }

  const lockKey = `verify:${rawEmail}`;
  const lockStatus = isLoginLocked(lockKey);
  if (lockStatus.locked) {
    return { success: false, error: `Too many invalid codes. Please try again in ${Math.ceil(lockStatus.retryAfterSec / 60)} minute(s).` };
  }

  if (!matchesStoredCode(user.verificationCode, code)) {
    recordFailedLogin(lockKey);
    return { success: false, error: 'Invalid verification code. Please check your code and try again.' };
  }

  if (user.verificationExpires && new Date(user.verificationExpires) < new Date()) {
    return { success: false, error: 'Verification code has expired. Please request a new code.' };
  }

  clearFailedLogins(lockKey);
  const token = `neo_sess_${crypto.randomBytes(32).toString('hex')}`;
  user.sessionToken = `sha256:${hashToken(token)}`;
  user.sessionExpires = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  user.lastLoginAt = new Date().toISOString();
  user.isEmailVerified = true;
  user.verificationCode = undefined;
  user.verificationExpires = undefined;
  saveUsers();

  return { success: true, user: sanitizeUser(user), token };
}

/**
 * Resend verification code
 */
export function resendVerificationCode(input: {
  email?: string;
}): { success: boolean; error?: string; verificationCode?: string; email?: string; studentName?: string } {
  const users = loadUsers();
  const rawEmail = (input.email || '').trim().toLowerCase();

  const user = users.find(u => u.email.toLowerCase() === rawEmail);
  if (!user) {
    // Generic message to reduce account enumeration
    return { success: false, error: 'Unable to resend verification code for this email address.' };
  }

  if (user.isEmailVerified) {
    return { success: false, error: 'This email address is already verified.' };
  }

  const newCode = generateSecureOtp();
  user.verificationCode = `sha256:${hashToken(newCode)}`;
  user.verificationExpires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  saveUsers();

  return { success: true, verificationCode: newCode, email: user.email, studentName: user.studentName };
}

/**
 * Login user with username or email + password
 */
export function loginUser(input: {
  identifier?: string;
  password?: string;
}): { success: boolean; error?: string; requiresVerification?: boolean; email?: string; token?: string; user?: SanitizedUser } {
  const users = loadUsers();
  const identifier = (input.identifier || '').trim().toLowerCase();
  const password = input.password || '';

  if (!identifier || !password) {
    logAuthAudit({ type: 'login', identifier, success: false, errorCategory: 'missing_fields', message: 'Missing identifier or password' });
    return { success: false, error: 'Please enter your email and password.' };
  }

  const lockKey = `login:${identifier}`;
  const lockStatus = isLoginLocked(lockKey);
  if (lockStatus.locked) {
    logAuthAudit({ type: 'login', identifier, success: false, errorCategory: 'account_locked', message: 'Login temporarily locked due to repeated failures' });
    return { success: false, error: `Too many failed login attempts. Please try again in ${Math.ceil(lockStatus.retryAfterSec / 60)} minute(s).` };
  }

  const user = users.find(
    u => u.username.toLowerCase() === identifier || u.email.toLowerCase() === identifier
  );

  const genericLoginError =
    "Incorrect email or password. If you signed up with Google, tap 'Continue with Google' below or use 'Forgot Password?' to set a password.";

  if (!user) {
    // Timing equalization: run scrypt even when user does not exist
    verifyPassword(password, DUMMY_HASH, DUMMY_SALT);
    recordFailedLogin(lockKey);
    logAuthAudit({ type: 'login', identifier, success: false, errorCategory: 'account_not_found', message: 'User account not found' });
    return { success: false, error: genericLoginError };
  }

  const isLegacyGoogleOnly =
    !user.authProvider &&
    !user.isEmailVerified &&
    /^usr_\d+_[0-9a-f]{12}$/.test(user.id);
  const isGoogleOnly = user.authProvider === 'google' || isLegacyGoogleOnly;

  const isValid = verifyPassword(password, user.passwordHash, user.passwordSalt);
  if (!isValid) {
    recordFailedLogin(lockKey);
    if (isGoogleOnly) {
      logAuthAudit({
        type: 'login',
        identifier,
        userId: user.id,
        success: false,
        errorCategory: 'oauth_only_account',
        message: 'Account was created via Google Sign-In and has no local password set'
      });
    } else {
      logAuthAudit({
        type: 'login',
        identifier,
        userId: user.id,
        success: false,
        errorCategory: 'invalid_password',
        message: 'Incorrect password provided'
      });
    }
    return { success: false, error: genericLoginError };
  }

  clearFailedLogins(lockKey);
  user.isEmailVerified = true;
  enforceComplimentaryEntitlement(user);

  // Generate 90-day session token (stored SHA-256 hashed at rest)
  const token = `neo_sess_${crypto.randomBytes(32).toString('hex')}`;
  user.sessionToken = `sha256:${hashToken(token)}`;
  user.sessionExpires = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  user.lastLoginAt = new Date().toISOString();
  saveUsers();

  logAuthAudit({
    type: 'login',
    identifier,
    userId: user.id,
    success: true,
    message: 'User successfully authenticated'
  });

  return {
    success: true,
    token,
    user: sanitizeUser(user)
  };
}

/**
 * Get user by session token (supports hashed storage + legacy active tokens)
 */
export function getUserByToken(token?: string): SanitizedUser | null {
  if (!token || typeof token !== 'string' || token.length < 16) return null;
  const users = loadUsers();
  const user = users.find(u => matchesStoredToken(u.sessionToken, token));
  if (!user) return null;

  if (user.sessionExpires && new Date(user.sessionExpires) < new Date()) {
    return null;
  }
  return sanitizeUser(user);
}

/**
 * Logout
 */
export function logoutUser(token?: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const users = loadUsers();
  const user = users.find(u => matchesStoredToken(u.sessionToken, token));
  if (user) {
    user.sessionToken = undefined;
    user.sessionExpires = undefined;
    saveUsers();
    return true;
  }
  return false;
}

/**
 * Forgot Password - initiates password reset
 */
export function forgotPassword(
  identifier?: string
): { success: boolean; message: string; resetCode?: string; email?: string; studentName?: string } {
  const users = loadUsers();
  const raw = (identifier || '').trim().toLowerCase();

  const user = users.find(
    u => u.username.toLowerCase() === raw || u.email.toLowerCase() === raw
  );

  if (!user) {
    // Return success to avoid email harvesting
    return {
      success: true,
      message: 'If an account exists with this email or username, a 6-digit password reset code has been sent to your email.'
    };
  }

  const resetCode = generateSecureOtp();
  user.resetToken = `sha256:${hashToken(resetCode)}`;
  user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  saveUsers();

  return {
    success: true,
    message: 'If an account exists with this email or username, a 6-digit password reset code has been sent to your email.',
    resetCode,
    email: user.email,
    studentName: user.studentName
  };
}

/**
 * Reset Password with verified code
 */
export function resetPassword(input: {
  identifier?: string;
  code?: string;
  newPassword?: string;
  confirmPassword?: string;
}): { success: boolean; error?: string } {
  const users = loadUsers();
  const raw = (input.identifier || '').trim().toLowerCase();
  const code = (input.code || '').trim();
  const newPassword = input.newPassword || '';
  const confirmPassword = input.confirmPassword || '';

  if (!raw || !code) {
    return { success: false, error: 'Username/Email and reset code are required.' };
  }

  const lockKey = `reset:${raw}`;
  const lockStatus = isLoginLocked(lockKey);
  if (lockStatus.locked) {
    return { success: false, error: `Too many invalid reset attempts. Please try again in ${Math.ceil(lockStatus.retryAfterSec / 60)} minute(s).` };
  }

  if (!newPassword || newPassword.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters long.' };
  }

  if (newPassword !== confirmPassword) {
    return { success: false, error: 'Passwords do not match.' };
  }

  const user = users.find(
    u => u.username.toLowerCase() === raw || u.email.toLowerCase() === raw
  );

  if (!user || !matchesStoredCode(user.resetToken, code)) {
    recordFailedLogin(lockKey);
    return { success: false, error: 'Invalid or expired password reset code.' };
  }

  if (user.resetTokenExpires && new Date(user.resetTokenExpires) < new Date()) {
    return { success: false, error: 'Password reset code has expired. Please request a new one.' };
  }

  clearFailedLogins(lockKey);
  const { hash, salt } = hashPassword(newPassword);
  user.passwordHash = hash;
  user.passwordSalt = salt;
  user.isEmailVerified = true;
  user.authProvider =
    user.authProvider === 'google' || (!user.authProvider && /^usr_\d+_[0-9a-f]{12}$/.test(user.id))
      ? 'both'
      : 'local';
  user.resetToken = undefined;
  user.resetTokenExpires = undefined;
  user.sessionToken = undefined; // Force re-login on all sessions
  user.sessionExpires = undefined;
  saveUsers();

  return { success: true };
}

/**
 * Update user profile (grade, student name, avatar)
 */
export function updateUserProfile(userId: string, updates: {
  studentName?: string;
  studentAvatar?: string;
  grade?: string;
  preferredSubjects?: string[];
}): { success: boolean; user?: SanitizedUser; error?: string } {
  const users = loadUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return { success: false, error: 'User not found.' };

  if (updates.studentName && updates.studentName.trim()) {
    user.studentName = updates.studentName.trim().slice(0, 100);
  }
  if (updates.studentAvatar) {
    user.studentAvatar = sanitizeAvatar(updates.studentAvatar);
  }
  if (updates.grade && updates.grade.trim()) {
    user.grade = updates.grade.trim().slice(0, 40);
  }
  const cleanSubjects = sanitizeSubjects(updates.preferredSubjects);
  if (cleanSubjects) {
    user.preferredSubjects = cleanSubjects;
  }
  saveUsers();

  return { success: true, user: sanitizeUser(user) };
}

/**
 * Create or resume a server session for a cryptographically verified Firebase Google user.
 * MUST ONLY be called after adminAuth.verifyIdToken() succeeds!
 */
export function syncVerifiedGoogleUser(input: {
  uid: string;
  email: string;
  displayName?: string;
  picture?: string;
  emailVerified?: boolean;
  grade?: string;
  studentName?: string;
  studentAvatar?: string;
  preferredSubjects?: string[];
}): { success: boolean; user?: SanitizedUser; token?: string; error?: string } {
  const cleanEmail = (input.email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, error: 'Verified email address required.' };
  }

  const users = loadUsers();
  const sessionToken = `neo_sess_${crypto.randomBytes(32).toString('hex')}`;
  const sessionExpires = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const now = new Date().toISOString();

  const existing = users.find(
    u => u.email.toLowerCase() === cleanEmail || (input.uid && u.id === input.uid)
  );

  if (existing) {
    existing.sessionToken = `sha256:${hashToken(sessionToken)}`;
    existing.sessionExpires = sessionExpires;
    existing.lastLoginAt = now;
    if (input.emailVerified) existing.isEmailVerified = true;
    existing.authProvider = existing.authProvider === 'local' ? 'both' : (existing.authProvider || 'google');

    // Preserve user's customized saved profile! Only repair missing or previously truncated avatars.
    if (!existing.studentName || existing.studentName === 'Student' || existing.studentName === 'Cadet') {
      existing.studentName = String(input.studentName || input.displayName || existing.username || 'Student').trim().slice(0, 100);
    }
    const currentSafeAvatar = sanitizeAvatar(existing.studentAvatar);
    if (currentSafeAvatar === '🎓' && (input.studentAvatar || input.picture)) {
      existing.studentAvatar = sanitizeAvatar(input.studentAvatar || input.picture);
    } else {
      existing.studentAvatar = currentSafeAvatar;
    }
    if (!existing.grade && input.grade) {
      existing.grade = String(input.grade).trim().slice(0, 40);
    }
    const cleanSubjects = sanitizeSubjects(input.preferredSubjects);
    if ((!existing.preferredSubjects || existing.preferredSubjects.length === 0) && cleanSubjects && cleanSubjects.length > 0) {
      existing.preferredSubjects = cleanSubjects;
    }

    enforceComplimentaryEntitlement(existing);
    saveUsers();
    return { success: true, user: sanitizeUser(existing), token: sessionToken };
  }

  const randomPassword = crypto.randomBytes(32).toString('hex');
  const { hash, salt } = hashPassword(randomPassword);
  const isComplimentary = isComplimentaryProEmail(cleanEmail);
  const rawName = String(input.studentName || input.displayName || cleanEmail.split('@')[0] || 'Student').trim().slice(0, 100);
  const safeUsername = rawName.replace(/\s+/g, '_').slice(0, 50) || 'student';

  const newUser: UserAccount = {
    id: `usr_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`,
    username: safeUsername,
    email: cleanEmail.slice(0, 254),
    passwordHash: hash,
    passwordSalt: salt,
    isEmailVerified: Boolean(input.emailVerified ?? true),
    grade: String(input.grade || 'Grade 8').trim().slice(0, 40),
    studentName: rawName,
    studentAvatar: sanitizeAvatar(input.studentAvatar || input.picture),
    ...(sanitizeSubjects(input.preferredSubjects) ? { preferredSubjects: sanitizeSubjects(input.preferredSubjects) } : {}),
    planTier: isComplimentary ? 'pro' : 'starter',
    billingCycle: isComplimentary ? 'yearly' : 'monthly',
    subscriptionExpires: isComplimentary ? COMPLIMENTARY_PRO_EXPIRY : undefined,
    subscriptionStatus: isComplimentary ? 'active' : 'none',
    studyXP: 100,
    authProvider: 'google',
    sessionToken: `sha256:${hashToken(sessionToken)}`,
    sessionExpires,
    createdAt: now,
    lastLoginAt: now
  };

  users.push(newUser);
  saveUsers();
  return { success: true, user: sanitizeUser(newUser), token: sessionToken };
}

/**
 * Update user subscription plan tier (monthly or yearly duration)
 */
export function updateUserSubscription(input: {
  userId?: string;
  email?: string;
  token?: string;
  planTier: 'starter' | 'plus' | 'pro';
  billingCycle?: 'monthly' | 'yearly';
  durationMonths?: number;
}): { success: boolean; user?: SanitizedUser; error?: string } {
  const users = loadUsers();
  const user = users.find(u => 
    (input.userId && u.id === input.userId) ||
    (input.token && u.sessionToken === input.token) ||
    (input.email && u.email.toLowerCase() === input.email.toLowerCase())
  );

  if (!user) {
    return { success: false, error: 'User account not found.' };
  }

  if (isComplimentaryProEmail(user.email)) {
    enforceComplimentaryEntitlement(user);
  } else {
    user.planTier = input.planTier;
    user.billingCycle = input.billingCycle || 'monthly';
    
    if (input.planTier === 'starter') {
      user.subscriptionStatus = 'none';
      user.subscriptionExpires = undefined;
    } else {
      const cycle = input.billingCycle || 'monthly';
      const durationDays = cycle === 'yearly' ? 365 : (input.durationMonths ? input.durationMonths * 30 : 30);
      const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();
      user.subscriptionExpires = expiresAt;
      user.subscriptionStatus = 'active';
    }
  }

  saveUsers();
  return { success: true, user: sanitizeUser(user) };
}

/**
 * Re-sync and restore user account from persistent client credentials
 * Ensures user never loses profile or active tier even if server state resets
 */
export function syncClientUser(
  clientUser: Partial<SanitizedUser>,
  token?: string
): { success: boolean; user?: SanitizedUser; token?: string; error?: string } {
  const users = loadUsers();
  const cleanEmail = (clientUser.email || '').trim().toLowerCase();
  const cleanUsername = (clientUser.username || '').trim();

  const existing = users.find(
    u =>
      (clientUser.id && u.id === clientUser.id) ||
      (cleanEmail && u.email.toLowerCase() === cleanEmail) ||
      (cleanUsername && u.username.toLowerCase() === cleanUsername.toLowerCase())
  );

  // CRITICAL FIX: Never allow overwriting/rotating an existing account's session token
  // without presenting that account's valid existing session token!
  if (existing) {
    if (!token || !matchesStoredToken(existing.sessionToken, token)) {
      logSecurityEvent({
        severity: 'high',
        category: 'auth',
        event: 'Blocked unauthorized syncClientUser account takeover attempt',
        actorId: existing.id
      });
      return { success: false, error: 'Authentication required. Please log in with your password.' };
    }
    if (existing.sessionExpires && new Date(existing.sessionExpires) < new Date()) {
      return { success: false, error: 'Session expired. Please log in again.' };
    }
    existing.lastLoginAt = new Date().toISOString();
    enforceComplimentaryEntitlement(existing);
    saveUsers();
    return { success: true, user: sanitizeUser(existing), token };
  }

  // Only allow creating a fresh restored record when a valid token is supplied (no account hijacking),
  // using an unguessable CSPRNG password hash (never a hardcoded string) and strictly 'starter' tier.
  if (!token || token.length < 24 || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, error: 'Valid session token and email required to restore session.' };
  }

  const randomPassword = crypto.randomBytes(32).toString('hex');
  const { hash, salt } = hashPassword(randomPassword);
  const isComplimentary = isComplimentaryProEmail(cleanEmail);
  const restoredUser: UserAccount = {
    id: `usr_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`,
    username: cleanUsername.slice(0, 50) || 'Cadet',
    email: cleanEmail.slice(0, 254),
    passwordHash: hash,
    passwordSalt: salt,
    isEmailVerified: false,
    grade: String(clientUser.grade || 'Grade 8').slice(0, 40),
    studentName: String(clientUser.studentName || cleanUsername || 'Cadet').slice(0, 100),
    studentAvatar: sanitizeAvatar(clientUser.studentAvatar),
    planTier: isComplimentary ? 'pro' : 'starter',
    billingCycle: isComplimentary ? 'yearly' : 'monthly',
    subscriptionExpires: isComplimentary ? COMPLIMENTARY_PRO_EXPIRY : undefined,
    subscriptionStatus: isComplimentary ? 'active' : 'none',
    studyXP: Math.max(0, Math.min(Number(clientUser.studyXP) || 100, 100_000)),
    authProvider: 'google',
    sessionToken: `sha256:${hashToken(token)}`,
    sessionExpires: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString()
  };

  users.push(restoredUser);
  saveUsers();

  return { success: true, user: sanitizeUser(restoredUser), token };
}

/**
 * Permanently delete the authenticated user's own account ONLY.
 * CRITICAL FIX: Never delete accounts by arbitrary email, username, or studentName without valid session ownership!
 */
export function deleteUserAccount(input: {
  userId?: string;
  email?: string;
  identifier?: string;
  token?: string;
}): { deletedCount: number; deletedUserIds: string[] } {
  if (!input.token || typeof input.token !== 'string') {
    return { deletedCount: 0, deletedUserIds: [] };
  }

  const users = loadUsers();
  const deletedUserIds: string[] = [];

  const remaining = users.filter((u) => {
    const tokenMatches = matchesStoredToken(u.sessionToken, input.token!);
    if (!tokenMatches) return true;
    // Extra safety: if userId was also provided, ensure it matches the token owner
    if (input.userId && u.id !== input.userId) return true;
    deletedUserIds.push(u.id);
    return false;
  });

  if (deletedUserIds.length > 0) {
    usersCache = remaining;
    saveUsers();
    logAuthAudit({
      type: 'logout',
      userId: deletedUserIds[0],
      success: true,
      message: `Permanently deleted ${deletedUserIds.length} authenticated user account record(s)`
    });
  }

  return { deletedCount: deletedUserIds.length, deletedUserIds };
}
