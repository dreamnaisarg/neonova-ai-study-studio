import crypto from 'node:crypto';
import path from 'node:path';

export type SecuritySeverity = 'low' | 'medium' | 'high' | 'critical';

export interface SecurityEvent {
  timestamp: string;
  severity: SecuritySeverity;
  category:
    | 'auth'
    | 'authz'
    | 'rate_limit'
    | 'payment'
    | 'input_validation'
    | 'ssrf'
    | 'path_traversal'
    | 'cors'
    | 'admin'
    | 'account';
  event: string;
  ip?: string;
  actorId?: string;
  details?: string;
}

export interface ApiRequestContext {
  authHeader?: string;
  clientIp?: string;
  origin?: string;
  headers?: Record<string, string | undefined>;
  rawBody?: string;
}

// ============================================================================
// ENVIRONMENT HELPERS
// ============================================================================
export function isProductionEnv(env?: any): boolean {
  const mode = env?.NODE_ENV || (typeof process !== 'undefined' ? process.env?.NODE_ENV : undefined);
  return String(mode || '').toLowerCase() === 'production';
}

// ============================================================================
// CRYPTOGRAPHIC & CONSTANT-TIME HELPERS
// ============================================================================
export function generateSecureOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function generateSecureId(prefix: string, bytes = 8): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(bytes).toString('hex')}`;
}

export function hashToken(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Perform a dummy comparison to reduce length-based timing differences
    const padded = Buffer.alloc(Math.max(bufA.length, 1));
    crypto.timingSafeEqual(padded, padded);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies an administrator key strictly against environment configuration (ADMIN_KEY).
 * Zero hardcoded fallback passwords are allowed in source code.
 */
export function verifyAdminKey(providedKey: unknown, env?: any): boolean {
  if (typeof providedKey !== 'string') return false;
  const trimmed = providedKey.trim();
  if (!trimmed) return false;

  const configuredKey =
    (typeof env?.ADMIN_KEY === 'string' && env.ADMIN_KEY.trim()) ||
    (typeof process !== 'undefined' && typeof process.env?.ADMIN_KEY === 'string' && process.env.ADMIN_KEY.trim()) ||
    '';

  if (!configuredKey) {
    return false;
  }

  return timingSafeEqualStr(trimmed, configuredKey);
}

/**
 * Verifies an HMAC-SHA256 signature in constant time.
 */
export function verifyHmacSha256(payload: string, signature: string, secret: string): boolean {
  if (!payload || !signature || !secret) return false;
  try {
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    return timingSafeEqualStr(expected.toLowerCase(), signature.trim().toLowerCase());
  } catch {
    return false;
  }
}

// ============================================================================
// OPTIONAL TOTP MFA PRIMITIVES (RFC 6238, zero external dependencies)
// ============================================================================
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(numBytes = 20): string {
  const bytes = crypto.randomBytes(numBytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(secret: string): Buffer {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function hotp(key: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    counterBuf[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (code % 1_000_000).toString().padStart(6, '0');
}

export function verifyTotpCode(secret: string, code: string, windowSteps = 1, periodSec = 30): boolean {
  if (!secret || !/^\d{6}$/.test((code || '').trim())) return false;
  const key = decodeBase32(secret);
  const counter = Math.floor(Date.now() / 1000 / periodSec);
  const candidate = code.trim();
  for (let offset = -windowSteps; offset <= windowSteps; offset++) {
    if (timingSafeEqualStr(hotp(key, counter + offset), candidate)) {
      return true;
    }
  }
  return false;
}

// ============================================================================
// LOGGING & DATA SANITIZATION
// ============================================================================
export function maskEmail(email?: string): string {
  if (!email || typeof email !== 'string') return 'unknown';
  const trimmed = email.trim();
  const at = trimmed.indexOf('@');
  if (at <= 0) {
    return trimmed.length <= 2 ? '**' : `${trimmed[0]}***${trimmed[trimmed.length - 1]}`;
  }
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at);
  return `${local[0]}***${domain}`;
}

export function sanitizeLogValue(value: unknown, maxLen = 200): string {
  if (value === undefined || value === null) return '';
  let str = String(value);
  // Redact obvious secret patterns (tokens, keys, bearer headers, card numbers)
  str = str
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer [REDACTED]')
    .replace(/neo_sess_[A-Za-z0-9]+/gi, 'neo_sess_[REDACTED]')
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/rzp_(?:live|test)_[A-Za-z0-9]+/gi, 'rzp_[REDACTED]')
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[REDACTED_NUMBER]');
  return str.replace(/[\r\n\0]/g, ' ').slice(0, maxLen);
}

const MAX_SECURITY_EVENTS = 500;
const securityEventLog: SecurityEvent[] = [];

export function logSecurityEvent(event: Omit<SecurityEvent, 'timestamp'>): void {
  const entry: SecurityEvent = {
    timestamp: new Date().toISOString(),
    severity: event.severity,
    category: event.category,
    event: sanitizeLogValue(event.event, 120),
    ip: event.ip ? sanitizeLogValue(event.ip, 64) : undefined,
    actorId: event.actorId ? sanitizeLogValue(event.actorId, 80) : undefined,
    details: event.details ? sanitizeLogValue(event.details, 240) : undefined
  };

  securityEventLog.push(entry);
  if (securityEventLog.length > MAX_SECURITY_EVENTS) {
    securityEventLog.splice(0, securityEventLog.length - MAX_SECURITY_EVENTS);
  }

  if (entry.severity === 'high' || entry.severity === 'critical') {
    console.warn(
      `[SECURITY:${entry.severity.toUpperCase()}:${entry.category}] ${entry.event}`,
      entry.ip ? `ip=${entry.ip}` : '',
      entry.actorId ? `actor=${entry.actorId}` : '',
      entry.details ? `detail=${entry.details}` : ''
    );
  }
}

export function getRecentSecurityEvents(limit = 50): SecurityEvent[] {
  return securityEventLog.slice(-Math.max(1, Math.min(limit, MAX_SECURITY_EVENTS)));
}

export function safeErrorMessage(err: unknown, env?: any, fallback = 'An unexpected error occurred. Please try again.'): string {
  if (isProductionEnv(env)) {
    return fallback;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  return sanitizeLogValue(msg || fallback, 240);
}

// ============================================================================
// SLIDING-WINDOW RATE LIMITER & BRUTE-FORCE LOCKOUT
// ============================================================================
interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 10_000;

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;

  if (rateBuckets.size > MAX_BUCKETS) {
    for (const [k, b] of rateBuckets.entries()) {
      const fresh = b.timestamps.filter(t => t > cutoff);
      if (fresh.length === 0) rateBuckets.delete(k);
      else b.timestamps = fresh;
    }
  }

  let bucket = rateBuckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    rateBuckets.set(key, bucket);
  }

  bucket.timestamps = bucket.timestamps.filter(t => t > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  bucket.timestamps.push(now);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    retryAfterSec: 0
  };
}

interface LockoutEntry {
  failures: number;
  lockedUntil: number;
  firstFailureAt: number;
}

const failedAttemptsMap = new Map<string, LockoutEntry>();
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

export function isLoginLocked(key: string): { locked: boolean; retryAfterSec: number } {
  const entry = failedAttemptsMap.get(key);
  if (!entry) return { locked: false, retryAfterSec: 0 };
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return { locked: true, retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000) };
  }
  if (now - entry.firstFailureAt > LOCKOUT_WINDOW_MS) {
    failedAttemptsMap.delete(key);
  }
  return { locked: false, retryAfterSec: 0 };
}

export function recordFailedLogin(key: string, ip?: string): { locked: boolean; attempts: number } {
  const now = Date.now();
  let entry = failedAttemptsMap.get(key);
  if (!entry || now - entry.firstFailureAt > LOCKOUT_WINDOW_MS) {
    entry = { failures: 0, lockedUntil: 0, firstFailureAt: now };
  }
  entry.failures += 1;

  if (entry.failures >= MAX_FAILED_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_DURATION_MS;
    logSecurityEvent({
      severity: 'high',
      category: 'auth',
      event: 'Brute-force lockout triggered',
      ip,
      actorId: maskEmail(key),
      details: `${entry.failures} failed attempts in window`
    });
  }

  failedAttemptsMap.set(key, entry);
  return { locked: entry.lockedUntil > now, attempts: entry.failures };
}

export function clearFailedLogins(key: string): void {
  failedAttemptsMap.delete(key);
}

// ============================================================================
// INPUT SANITIZATION, PATH TRAVERSAL & SSRF GUARDS
// ============================================================================
export function sanitizeText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

export function extractBearerToken(authHeader?: string): string | undefined {
  if (!authHeader || typeof authHeader !== 'string') return undefined;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token || undefined;
}

/**
 * Resolves a filename strictly inside baseDir and rejects any path traversal attempts.
 */
export function safePathJoin(baseDir: string, untrustedSegment: string): string | null {
  if (!untrustedSegment || typeof untrustedSegment !== 'string') return null;
  if (untrustedSegment.includes('\0') || untrustedSegment.includes('/') || untrustedSegment.includes('\\') || untrustedSegment.includes('..')) {
    return null;
  }
  const baseName = path.basename(untrustedSegment);
  if (!baseName || baseName === '.' || baseName === '..' || !/^[a-zA-Z0-9._-]+$/.test(baseName)) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, baseName);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  // IPv4 private/link-local/loopback/metadata ranges
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

export function isSafeExternalUrl(rawUrl: string, allowedHosts: string[]): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateOrLocalHost(parsed.hostname)) return false;
    const host = parsed.hostname.toLowerCase();
    return allowedHosts.some(allowed => {
      const a = allowed.toLowerCase();
      return host === a || host.endsWith(`.${a}`);
    });
  } catch {
    return false;
  }
}

// ============================================================================
// CORS & HTTP SECURITY HEADERS
// ============================================================================
export function isAllowedOrigin(origin: string | undefined, env?: any): boolean {
  if (!origin) return true; // Same-origin or non-browser server-to-server request

  try {
    // Allow Capacitor mobile WebView origins
    if (origin === 'capacitor://localhost' || origin === 'ionic://localhost' || origin === 'https://localhost') {
      return true;
    }

    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();

    // Custom allowlist from env
    const extraOrigins = String(env?.ALLOWED_ORIGINS || (typeof process !== 'undefined' ? process.env?.ALLOWED_ORIGINS : '') || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (extraOrigins.includes(origin)) {
      return true;
    }

    // Production NeoNova domains
    if (host === 'neonovastudy.com' || host.endsWith('.neonovastudy.com')) {
      return parsed.protocol === 'https:';
    }

    // AI Studio & Cloud Run preview origins
    if (
      host.endsWith('.run.app') ||
      host.endsWith('.ai.studio') ||
      host === 'aistudio.google.com' ||
      host.endsWith('.web.app') ||
      host.endsWith('.firebaseapp.com')
    ) {
      return parsed.protocol === 'https:';
    }

    // Local development origins (non-production only)
    if (!isProductionEnv(env) && (host === 'localhost' || host === '127.0.0.1')) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export function buildContentSecurityPolicy(): string {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self' https://api.razorpay.com https://checkout.razorpay.com",
    "frame-ancestors 'self' https://*.ai.studio https://aistudio.google.com https://*.google.com",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://www.googletagmanager.com https://www.google-analytics.com https://pagead2.googlesyndication.com https://code.tidio.co https://widget-v4.tidiochat.com https://apis.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://widget-v4.tidiochat.com",
    "font-src 'self' data: https://fonts.gstatic.com https://widget-v4.tidiochat.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "worker-src 'self' blob:",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://*.cloudfunctions.net https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com https://www.google-analytics.com https://*.analytics.google.com https://region1.google-analytics.com https://*.tidio.co wss://*.tidio.co https://*.gutenberg.org https://pagead2.googlesyndication.com",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.firebaseapp.com https://accounts.google.com https://widget-v4.tidiochat.com https://googleads.g.doubleclick.net"
  ].join('; ');
}

export function getSecurityHeaders(env?: any): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(self "https://checkout.razorpay.com"), usb=()',
    'X-DNS-Prefetch-Control': 'off',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Content-Security-Policy': buildContentSecurityPolicy()
  };

  if (isProductionEnv(env)) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload';
  }

  return headers;
}
