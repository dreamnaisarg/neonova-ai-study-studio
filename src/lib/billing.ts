/**
 * NeoNova Centralized Entitlement & Google Play Billing Integration
 * Supports 3 tiers:
 *   - starter (FREE - default for all students)
 *   - plus (PAID - SKU: neonova_plus)
 *   - pro (PAID - SKU: neonova_pro)
 */

export type PlanTier = 'starter' | 'plus' | 'pro';

export interface PlanConfig {
  id: PlanTier;
  sku?: string;
  name: string;
  badge: string;
  priceMonthly: string;
  priceYearly: string;
  priceMonthlyValue: number;
  priceYearlyValue: number;
  currency: string;
  tagline: string;
  description: string;
  features: string[];
  ctaLabel: string;
}

export const PLAY_STORE_PACKAGE_NAME = "com.firstlightstudios.neonova";
export const SKU_PLUS = "neonova_plus";
export const SKU_PRO = "neonova_pro";

/**
 * Pure, Node-safe detector for when the app is running inside the native Capacitor Android shell.
 */
export function isNativeAndroidApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cap = (window as any).Capacitor;
    if (cap?.isNativePlatform?.()) return true;
    if (cap?.getPlatform?.() === 'android') return true;
    if (window.location?.protocol === 'capacitor:') return true;
  } catch {}
  return false;
}

export const PLANS: Record<PlanTier, PlanConfig> = {
  starter: {
    id: 'starter',
    name: 'NeoNova Starter',
    badge: 'STARTER',
    priceMonthly: 'FREE',
    priceYearly: 'FREE',
    priceMonthlyValue: 0,
    priceYearlyValue: 0,
    currency: 'INR',
    tagline: 'Essential learning assistance for everyday homework',
    description: 'The default plan for every student. Includes core homework help, practice quizzes, and basic notes.',
    features: [
      'Core AI homework helper',
      'Basic step-by-step math & science explanations',
      'Curriculum practice quizzes (Grade 1 to 12)',
      'Basic chapter notes and study sheets',
      'Grade and subject personalization',
      'Selected basic NeoVision interactive tools',
      'Standard AI daily question limits'
    ],
    ctaLabel: 'Current Plan'
  },
  plus: {
    id: 'plus',
    sku: SKU_PLUS,
    name: 'NeoNova Plus',
    badge: 'PLUS ⭐',
    priceMonthly: '₹99/month',
    priceYearly: '₹899/year',
    priceMonthlyValue: 99,
    priceYearlyValue: 899,
    currency: 'INR',
    tagline: 'Higher AI capacity, scientific 3D models, and memory revision',
    description: 'A more powerful learning experience with higher AI capacity, memory flashcards, and scientific labs.',
    features: [
      'Everything included in Starter',
      'Higher AI daily usage limits',
      'Advanced multi-step homework explanations',
      'Adaptive quiz generation tailored to mistakes',
      'Memory Booster (Spaced repetition flashcards)',
      'Scientific 3D Anatomy Lab (Human organ atlas)',
      'Formula Visualizer & graphical wave curves',
      'Personalized learning topic analytics'
    ],
    ctaLabel: 'Upgrade to Plus'
  },
  pro: {
    id: 'pro',
    sku: SKU_PRO,
    name: 'NeoNova Pro',
    badge: 'PRO 👑',
    priceMonthly: '₹199/month',
    priceYearly: '₹1,799/year',
    priceMonthlyValue: 199,
    priceYearlyValue: 1799,
    currency: 'INR',
    tagline: 'The complete NeoNova academic experience with full spatial labs',
    description: 'Ultimate learning mastery. Full NeoVision hub, exam panic shield, NeoNova AI Tutor study coach, and priority processing.',
    features: [
      'Everything included in Plus',
      'Highest AI usage limits & priority processing',
      'Full NeoVision suite access (Hologram Teacher, History Scanner, City Builder, Arena)',
      'Exam Panic Shield & targeted rapid revision checklist',
      'NeoNova AI Tutor conversational academic companion',
      'Advanced topic mastery analytics and weakness tracking',
      'Priority access to newly released educational modules',
      'Full offline study notes export'
    ],
    ctaLabel: 'Upgrade to Pro'
  }
};

export const FEATURE_REQUIREMENTS: Record<string, PlanTier> = {
  'home': 'starter',
  'homework': 'starter',
  'subjects': 'starter',
  'quiz': 'starter',
  'drawing': 'starter',
  'library': 'starter',
  'progress': 'starter',
  'daily': 'starter',
  'memory': 'plus',
  'notes': 'plus',
  'animation_lab': 'plus',
  'three_d_lab': 'plus',
  'visualizer': 'plus',
  'career': 'plus',
  'alerts': 'plus',
  'ai_tutor': 'pro',
  'neovision_hub': 'pro',
  'neovision_deck': 'pro',
  'scifi_deck': 'pro',
  'exam_prep': 'pro',
  'panic_shield': 'pro'
};

const TIER_WEIGHTS: Record<PlanTier, number> = {
  starter: 0,
  plus: 1,
  pro: 2
};

export function hasEntitlement(userTier: PlanTier, requiredTier: PlanTier): boolean {
  return TIER_WEIGHTS[userTier] >= TIER_WEIGHTS[requiredTier];
}

export function canAccessFeature(userTier: PlanTier, featureId: string): { allowed: boolean; requiredTier: PlanTier } {
  const requiredTier = FEATURE_REQUIREMENTS[featureId] || 'starter';
  return {
    allowed: hasEntitlement(userTier, requiredTier),
    requiredTier
  };
}

// ============================================================================
// NEW YEAR 2027 SALE (50% OFF ALL PAID PLANS, AUTO-REVERTS JAN 10, 2027 UTC)
// ============================================================================
export const NEW_YEAR_2027_SALE_END_ISO = '2027-01-10T00:00:00.000Z';
export const NEW_YEAR_2027_SALE_END_MS = new Date(NEW_YEAR_2027_SALE_END_ISO).getTime();
export const NEW_YEAR_2027_DISCOUNT_RATIO = 0.5;

export function isNewYear2027SaleActive(nowMs: number = Date.now()): boolean {
  return nowMs < NEW_YEAR_2027_SALE_END_MS;
}

export function getNormalPlanPrice(tier: PlanTier, billingCycle: 'monthly' | 'yearly'): number {
  const cfg = PLANS[tier];
  if (!cfg) return 0;
  return billingCycle === 'yearly' ? cfg.priceYearlyValue : cfg.priceMonthlyValue;
}

export function getEffectivePlanPrice(
  tier: PlanTier,
  billingCycle: 'monthly' | 'yearly',
  nowMs: number = Date.now()
): number {
  const normal = getNormalPlanPrice(tier, billingCycle);
  if (normal <= 0) return 0;
  if (!isNewYear2027SaleActive(nowMs)) return normal;
  return Math.max(1, Math.round(normal * NEW_YEAR_2027_DISCOUNT_RATIO));
}

export function getNewYearSaleTimeRemaining(nowMs: number = Date.now()): {
  active: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
} {
  const totalMs = Math.max(0, NEW_YEAR_2027_SALE_END_MS - nowMs);
  if (totalMs <= 0) {
    return { active: false, days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
  }
  const totalSeconds = Math.floor(totalMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { active: true, days, hours, minutes, seconds, totalMs };
}

export function formatSubscriptionRemaining(
  sub: VerifiedSubscriptionState | null | undefined,
  nowMs: number = Date.now()
): {
  statusKind: 'starter' | 'active' | 'lifetime' | 'expired';
  title: string;
  remainingText: string;
  expiryDateText: string | null;
  daysRemaining: number | null;
  hoursRemaining: number | null;
} {
  if (!sub || sub.tier === 'starter') {
    return {
      statusKind: 'starter',
      title: 'NeoNova Starter (Free)',
      remainingText: 'No expiration — free forever',
      expiryDateText: null,
      daysRemaining: null,
      hoursRemaining: null
    };
  }

  if (sub.provider === COMPLIMENTARY_PRO_PROVIDER || sub.expiryTime === COMPLIMENTARY_PRO_EXPIRY) {
    return {
      statusKind: 'lifetime',
      title: `${PLANS[sub.tier].name} (Unlimited)`,
      remainingText: 'Unlimited access — never expires',
      expiryDateText: null,
      daysRemaining: null,
      hoursRemaining: null
    };
  }

  if (!sub.expiryTime) {
    return {
      statusKind: 'active',
      title: PLANS[sub.tier].name,
      remainingText: 'Active subscription (no expiry date on file)',
      expiryDateText: null,
      daysRemaining: null,
      hoursRemaining: null
    };
  }

  const expiryMs = new Date(sub.expiryTime).getTime();
  if (isNaN(expiryMs)) {
    return {
      statusKind: 'active',
      title: PLANS[sub.tier].name,
      remainingText: 'Active subscription',
      expiryDateText: null,
      daysRemaining: null,
      hoursRemaining: null
    };
  }

  const expiryDateText = new Date(expiryMs).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const diffMs = expiryMs - nowMs;
  if (diffMs <= 0) {
    return {
      statusKind: 'expired',
      title: PLANS[sub.tier].name,
      remainingText: `Expired on ${expiryDateText}`,
      expiryDateText,
      daysRemaining: 0,
      hoursRemaining: 0
    };
  }

  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const daysRemaining = Math.floor(totalHours / 24);
  const hoursRemaining = totalHours % 24;
  const remainingText =
    daysRemaining > 0
      ? `${daysRemaining} day${daysRemaining === 1 ? '' : 's'}, ${hoursRemaining} hour${hoursRemaining === 1 ? '' : 's'} remaining`
      : `${Math.max(1, hoursRemaining)} hour${hoursRemaining === 1 ? '' : 's'} remaining`;

  return {
    statusKind: 'active',
    title: PLANS[sub.tier].name,
    remainingText,
    expiryDateText,
    daysRemaining,
    hoursRemaining
  };
}

export interface VerifiedSubscriptionState {
  tier: PlanTier;
  sku?: string;
  purchaseToken?: string;
  orderId?: string;
  purchaseTime?: string;
  expiryTime?: string;
  isAutoRenewing?: boolean;
  status: 'active' | 'cancelled' | 'expired' | 'none';
  lastVerifiedAt?: string;
  serverSignature?: string;
  paymentMethod?: string;
  amountPaid?: number;
  billingCycle?: 'monthly' | 'yearly';
  studentName?: string;
  provider?: string;
}

const STORAGE_KEY_SUBSCRIPTION = 'NEONOVA_SUBSCRIPTION_VERIFIED_STATE';
const COMPLIMENTARY_PRO_PROVIDER = 'NeoNova Complimentary Pro Entitlement';

export const COMPLIMENTARY_PRO_EMAILS = new Set<string>([
  'dreamnaisarg@gmail.com',
]);

export const COMPLIMENTARY_PRO_EXPIRY = '2099-12-31T23:59:59.000Z';

export function isComplimentaryProEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  return COMPLIMENTARY_PRO_EMAILS.has(email.trim().toLowerCase());
}

export function createComplimentaryProState(studentName?: string): VerifiedSubscriptionState {
  const nowIso = new Date().toISOString();
  return {
    tier: 'pro',
    sku: SKU_PRO,
    orderId: 'COMPLIMENTARY-PRO-ENTITLEMENT',
    purchaseToken: 'COMPLIMENTARY-PRO',
    purchaseTime: nowIso,
    expiryTime: COMPLIMENTARY_PRO_EXPIRY,
    isAutoRenewing: false,
    status: 'active',
    lastVerifiedAt: nowIso,
    billingCycle: 'yearly',
    amountPaid: 0,
    studentName,
    provider: COMPLIMENTARY_PRO_PROVIDER
  };
}

export function getStoredEntitlement(): VerifiedSubscriptionState {
  if (typeof window === 'undefined') {
    return { tier: 'starter', status: 'none' };
  }
  try {
    let authUser: any = null;
    try {
      const userRaw = localStorage.getItem('neonova_auth_user') || localStorage.getItem('neonova_installed_profile');
      if (userRaw) {
        authUser = JSON.parse(userRaw);
      }
    } catch {}

    // Complimentary Pro is strictly limited to the allowlisted email
    if (authUser?.email && isComplimentaryProEmail(authUser.email)) {
      const compState = createComplimentaryProState(authUser.studentName || authUser.username);
      localStorage.setItem(STORAGE_KEY_SUBSCRIPTION, JSON.stringify(compState));
      return compState;
    }

    const raw = localStorage.getItem(STORAGE_KEY_SUBSCRIPTION);
    let parsed: VerifiedSubscriptionState | null = raw ? JSON.parse(raw) : null;

    // Never allow a complimentary or unlimited Pro record to carry over to any other user or guest
    if (
      parsed?.provider === COMPLIMENTARY_PRO_PROVIDER ||
      parsed?.expiryTime === COMPLIMENTARY_PRO_EXPIRY
    ) {
      localStorage.removeItem(STORAGE_KEY_SUBSCRIPTION);
      parsed = null;
    }

    // Also check authenticated user profile for paid plan tier & expiry (excluding unauthorized complimentary records)
    if (!parsed || parsed.tier === 'starter') {
      if (
        authUser &&
        (authUser.planTier === 'plus' || authUser.planTier === 'pro') &&
        authUser.subscriptionStatus === 'active' &&
        authUser.subscriptionExpires !== COMPLIMENTARY_PRO_EXPIRY
      ) {
        const now = Date.now();
        const cycle: 'monthly' | 'yearly' = authUser.billingCycle === 'yearly' ? 'yearly' : 'monthly';
        const exp = authUser.subscriptionExpires ? new Date(authUser.subscriptionExpires).getTime() : 0;
        if (exp > 0 && !isNaN(exp) && now < exp) {
          parsed = {
            tier: authUser.planTier,
            sku: authUser.planTier === 'plus' ? SKU_PLUS : SKU_PRO,
            status: 'active',
            billingCycle: cycle,
            expiryTime: authUser.subscriptionExpires,
            purchaseTime: authUser.createdAt || new Date(now).toISOString(),
            studentName: authUser.studentName || authUser.username,
            provider: 'NeoNova Student Account Entitlement'
          };
          localStorage.setItem(STORAGE_KEY_SUBSCRIPTION, JSON.stringify(parsed));
        }
      }
    }

    if (!parsed) return { tier: 'starter', status: 'none' };

    if (parsed.expiryTime) {
      const expiry = new Date(parsed.expiryTime).getTime();
      if (!isNaN(expiry) && Date.now() > expiry) {
        const expiredState: VerifiedSubscriptionState = {
          ...parsed,
          tier: 'starter',
          status: 'expired'
        };
        localStorage.setItem(STORAGE_KEY_SUBSCRIPTION, JSON.stringify(expiredState));
        return expiredState;
      }
    }

    if (parsed.status === 'active' && (parsed.tier === 'plus' || parsed.tier === 'pro')) {
      return parsed;
    }
    return { tier: 'starter', status: 'none' };
  } catch (err) {
    console.error("Failed to read subscription entitlement", err);
    return { tier: 'starter', status: 'none' };
  }
}

/**
 * Save an active subscription for monthly or yearly duration (persists across restarts)
 */
export function saveActiveSubscriptionPlan(
  tier: 'plus' | 'pro',
  billingCycle: 'monthly' | 'yearly' = 'monthly',
  studentName?: string
): VerifiedSubscriptionState {
  // Check if current logged-in user holds complimentary Pro
  try {
    if (typeof window !== 'undefined') {
      const userRaw = localStorage.getItem('neonova_auth_user') || localStorage.getItem('neonova_installed_profile');
      if (userRaw) {
        const user = JSON.parse(userRaw);
        if (user?.email && isComplimentaryProEmail(user.email)) {
          const compState = createComplimentaryProState(studentName || user.studentName || user.username);
          saveVerifiedSubscription(compState);
          user.planTier = 'pro';
          user.billingCycle = 'yearly';
          user.subscriptionExpires = COMPLIMENTARY_PRO_EXPIRY;
          user.subscriptionStatus = 'active';
          localStorage.setItem('neonova_auth_user', JSON.stringify(user));
          localStorage.setItem('neonova_installed_profile', JSON.stringify(user));
          return compState;
        }
      }
    }
  } catch {}

  const now = Date.now();
  const durationDays = billingCycle === 'yearly' ? 365 : 30;
  const expiryTime = new Date(now + durationDays * 24 * 60 * 60 * 1000).toISOString();

  const state: VerifiedSubscriptionState = {
    tier,
    sku: tier === 'plus' ? SKU_PLUS : SKU_PRO,
    orderId: `ORD-SUB-${now}`,
    purchaseToken: `TOKEN-${Date.now().toString(36).toUpperCase()}`,
    purchaseTime: new Date(now).toISOString(),
    expiryTime,
    status: 'active',
    lastVerifiedAt: new Date(now).toISOString(),
    serverSignature: `NEONOVA-VERIFIED-${Date.now()}`,
    billingCycle,
    amountPaid: tier === 'plus' ? (billingCycle === 'yearly' ? 899 : 99) : (billingCycle === 'yearly' ? 1799 : 199),
    studentName,
    provider: 'Official NeoNova In-App Subscription'
  };

  saveVerifiedSubscription(state);

  // Sync to local user if logged in
  try {
    const userRaw = localStorage.getItem('neonova_auth_user') || localStorage.getItem('neonova_installed_profile');
    if (userRaw) {
      const user = JSON.parse(userRaw);
      user.planTier = tier;
      user.billingCycle = billingCycle;
      user.subscriptionExpires = expiryTime;
      user.subscriptionStatus = 'active';
      localStorage.setItem('neonova_auth_user', JSON.stringify(user));
      localStorage.setItem('neonova_installed_profile', JSON.stringify(user));

      // Asynchronously sync to server
      const token = localStorage.getItem('neonova_auth_token');
      fetch('/api/user/save-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          token,
          planTier: tier,
          billingCycle
        })
      }).catch(() => {});
    }
  } catch {}

  return state;
}

export async function createServerPaymentOrder(
  tier: 'plus' | 'pro',
  billingCycle: 'monthly' | 'yearly',
  studentName?: string,
  studentEmail?: string
): Promise<{
  success: boolean;
  orderId?: string;
  amount?: number;
  currency?: string;
  tier?: 'plus' | 'pro';
  billingCycle?: 'monthly' | 'yearly';
  upiId?: string;
  upiPayString?: string;
  error?: string;
}> {
  const amount = tier === 'plus' 
    ? (billingCycle === 'yearly' ? 899 : 99) 
    : (billingCycle === 'yearly' ? 1799 : 199);
  const fallbackOrderId = `ORD-NEO-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

  try {
    const res = await fetch('/api/create-payment-order', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ tier, billingCycle, studentName, studentEmail })
    });
    const text = await res.text();
    let data: any = null;
    if (text && text.trim().startsWith('{')) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }
    if (data && data.success) {
      return data;
    }
  } catch (err: any) {
    console.warn("Server order creation unavailable, using client order generation:", err);
  }

  return {
    success: true,
    orderId: fallbackOrderId,
    amount,
    currency: "INR",
    tier,
    billingCycle,
    upiId: "9898074424@axl",
    upiPayString: `upi://pay?pa=9898074424@axl&pn=Bank%20Of%20Baroda&am=${amount}.00&cu=INR&tn=NeoNova%20${tier.toUpperCase()}`
  };
}

export type PaymentVerificationStatus = 
  | 'PENDING'
  | 'REVIEW_REQUIRED'
  | 'VERIFIED'
  | 'FAILED'
  | 'REFUNDED'
  | 'REVERSED';

export async function verifyPaymentOnServer(payload: {
  orderId: string;
  paymentMethod: 'google_play' | 'upi' | 'card' | 'netbanking';
  transactionRef: string;
  purchaseToken?: string;
  tier: 'plus' | 'pro';
  billingCycle: 'monthly' | 'yearly';
  expectedAmount?: number;
  studentName?: string;
  studentEmail?: string;
  token?: string;
  directActivation?: boolean;
}): Promise<{
  verified: boolean;
  status: PaymentVerificationStatus;
  message: string;
  reason?: string;
  verifiedState?: VerifiedSubscriptionState;
  error?: string;
  transaction?: any;
}> {
  const refString = (payload.transactionRef || payload.purchaseToken || "").toString().trim();

  const forbiddenPatterns = [
    /^(fake|dummy|bypass|none|nil|null|undefined)$/i,
    /fake.*slip/i
  ];

  if (!refString || refString.length < 5 || forbiddenPatterns.some(rx => rx.test(refString))) {
    return {
      verified: false,
      status: 'FAILED',
      reason: 'INVALID_REFERENCE',
      message: "We couldn't verify this payment. Premium access has not been activated.",
      error: "We couldn't verify this payment. Premium access has not been activated."
    };
  }

  const cleanUtr = refString.replace(/^(UPI|UTR|REF|TXN|ORDER|ID|NO)[\/\-:\s#]?/i, '').replace(/\s+/g, '').trim();
  if (cleanUtr.length < 5 || cleanUtr.length > 40) {
    return {
      verified: false,
      status: 'FAILED',
      reason: 'INVALID_FORMAT',
      message: "We couldn't verify this payment. Premium access has not been activated.",
      error: "Please enter a valid PhonePe transaction reference or UPI UTR number (at least 6 characters)."
    };
  }

  try {
    const res = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        ...payload,
        directActivation: false
      })
    });
    
    const rawText = await res.text();
    let data: any = null;
    if (rawText && rawText.trim().startsWith('{')) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = null;
      }
    }
    if (data) {
      if (data.verified && data.verifiedState) {
        saveVerifiedSubscription(data.verifiedState);
        return {
          verified: true,
          status: 'VERIFIED',
          reason: data.reason,
          message: data.message || "Payment verified. Your subscription is now active.",
          verifiedState: data.verifiedState,
          transaction: data.transaction
        };
      } else {
        const returnedStatus: PaymentVerificationStatus = data.status || 'PENDING';
        return {
          verified: false,
          status: returnedStatus,
          reason: data.reason,
          message: data.message || (
            returnedStatus === 'PENDING'
              ? "Payment submitted. Waiting for verification."
              : returnedStatus === 'REVIEW_REQUIRED'
              ? "Payment reference is being reviewed by administrator."
              : "We couldn't verify this payment. Premium access has not been activated."
          ),
          error: data.error || data.message || "We couldn't verify this payment. Premium access has not been activated.",
          transaction: data.transaction
        };
      }
    }

    return {
      verified: false,
      status: 'PENDING',
      message: "Verification is temporarily unavailable. Your payment request remains pending.",
      error: "Verification is temporarily unavailable. Your payment request remains pending."
    };
  } catch (networkErr: any) {
    console.warn("Backend /api/verify-payment call failed:", networkErr);
    return {
      verified: false,
      status: 'PENDING',
      message: "Verification is temporarily unavailable. Your payment request remains pending.",
      error: "Verification is temporarily unavailable. Your payment request remains pending."
    };
  }
}

/**
 * Check payment status for an order or transaction ID
 */
export async function checkPaymentStatusOnServer(params: {
  transactionId?: string;
  orderId?: string;
  accountId?: string;
}): Promise<{
  found: boolean;
  status: PaymentVerificationStatus;
  verified: boolean;
  message: string;
  verifiedState?: VerifiedSubscriptionState;
  transaction?: any;
}> {
  try {
    const res = await fetch('/api/payment/check-status', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(params)
    });
    const data = await res.json();
    if (data?.verified && data?.verifiedState) {
      saveVerifiedSubscription(data.verifiedState);
    }
    return {
      found: !!data?.found,
      status: (data?.status as PaymentVerificationStatus) || 'PENDING',
      verified: !!data?.verified,
      message: data?.message || (data?.status === 'VERIFIED'
        ? "Payment verified. Your subscription is now active."
        : "Payment submitted. Waiting for verification."),
      verifiedState: data?.verifiedState,
      transaction: data?.transaction
    };
  } catch {
    return {
      found: false,
      status: 'PENDING',
      verified: false,
      message: "Verification is temporarily unavailable. Your payment request remains pending."
    };
  }
}

export function saveVerifiedSubscription(state: VerifiedSubscriptionState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_SUBSCRIPTION, JSON.stringify(state));
  } catch (err) {
    console.error("Failed to persist subscription entitlement", err);
  }
}

export function clearSubscription(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY_SUBSCRIPTION);
  } catch (err) {
    console.error("Failed to clear subscription", err);
  }
}

export async function initiatePlayBillingPurchase(
  targetTier: 'plus' | 'pro'
): Promise<{
  success: boolean;
  status: 'play_flow_launched' | 'requires_android_play_store' | 'error';
  message: string;
  verifiedState?: VerifiedSubscriptionState;
}> {
  const tierLabel = targetTier === 'plus' ? 'NeoNova Plus' : 'NeoNova Pro';

  return {
    success: false,
    status: 'requires_android_play_store',
    message: `To activate ${tierLabel} via Google Play Billing, open NeoNova from the installed Android app.`
  };
}

export async function restorePlayPurchases(): Promise<{
  found: boolean;
  tier: PlanTier;
  message: string;
}> {
  const current = getStoredEntitlement();
  if (current.status === 'active' && current.tier !== 'starter') {
    return {
      found: true,
      tier: current.tier,
      message: `Verified active subscription for NeoNova ${PLANS[current.tier].name} loaded.`
    };
  }

  return {
    found: false,
    tier: 'starter',
    message: "No active Google Play purchases found for this account. Current plan: NeoNova Starter (FREE)."
  };
}

export function getPlayStoreSubscriptionUrl(sku?: string): string {
  if (sku) {
    return `https://play.google.com/store/account/subscriptions?package=${PLAY_STORE_PACKAGE_NAME}&sku=${sku}`;
  }
  return `https://play.google.com/store/account/subscriptions`;
}

export const getCurrentSubscriptionState = getStoredEntitlement;
export const saveLocalSubscription = saveVerifiedSubscription;

