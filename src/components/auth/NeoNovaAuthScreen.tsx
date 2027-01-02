import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { Eye, EyeOff, Loader2, X, ArrowLeft, ArrowRight, ShieldCheck, Mail } from 'lucide-react';
import AnimatedBotanicalScene from './AnimatedBotanicalScene';
import {
  saveActiveSubscriptionPlan,
  clearSubscription,
  isComplimentaryProEmail,
  createComplimentaryProState,
  saveVerifiedSubscription
} from '../../lib/billing';
import {
  auth,
  googleProvider,
  getUserProfileFromFirestore,
  sanitizeAvatarValue,
  syncUserProfileToFirestore
} from '../../lib/firebase';
import { signInWithPopup } from 'firebase/auth';

export interface AuthenticatedUser {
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
}

export type AuthMode = 'login' | 'register' | 'forgot_password' | 'reset_password';

interface NeoNovaAuthScreenProps {
  onAuthSuccess: (user: AuthenticatedUser, token: string) => void;
  onClose?: () => void;
  promptMessage?: string;
  initialMode?: AuthMode;
  targetPlanContext?: {
    tier: 'plus' | 'pro';
    billingCycle?: 'monthly' | 'yearly';
  };
}

export default function NeoNovaAuthScreen({ 
  onAuthSuccess,
  onClose,
  promptMessage,
  initialMode = 'login',
  targetPlanContext
}: NeoNovaAuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode]);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Forgot / Reset password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Loading & error feedback
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('Please wait...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Smooth 3D pointer parallax values shared with the animated botanical illustration
  const prefersReduced = useReducedMotion();
  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const pointerX = useSpring(rawPointerX, { stiffness: 75, damping: 18, mass: 0.6 });
  const pointerY = useSpring(rawPointerY, { stiffness: 75, damping: 18, mass: 0.6 });
  const formRotateY = useTransform(pointerX, [-1, 1], [-2.4, 2.4]);
  const formRotateX = useTransform(pointerY, [-1, 1], [1.8, -1.8]);
  const formShiftX = useTransform(pointerX, [-1, 1], [4, -4]);
  const formShiftY = useTransform(pointerY, [-1, 1], [3, -3]);

  const gyroStartedRef = React.useRef(false);

  // Smooth mobile gyroscope tilt so phones can physically tilt the 3D scene
  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return;
    }
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 22));
      const ny = Math.max(-1, Math.min(1, (e.beta - 35) / 22));
      rawPointerX.set(nx);
      rawPointerY.set(ny);
    };
    const attach = () => {
      if (gyroStartedRef.current) return;
      gyroStartedRef.current = true;
      window.addEventListener('deviceorientation', handleOrientation, true);
    };
    const maybeIosRequest = (DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    }).requestPermission;

    if (typeof maybeIosRequest !== 'function') {
      attach();
    } else {
      // iOS Safari requires a user gesture before granting motion access
      const requestOnTouch = () => {
        if (gyroStartedRef.current) return;
        maybeIosRequest()
          .then((res) => {
            if (res === 'granted') attach();
          })
          .catch(() => {});
        window.removeEventListener('touchstart', requestOnTouch);
      };
      window.addEventListener('touchstart', requestOnTouch, { passive: true });
      return () => {
        window.removeEventListener('touchstart', requestOnTouch);
        window.removeEventListener('deviceorientation', handleOrientation, true);
      };
    }

    return () => window.removeEventListener('deviceorientation', handleOrientation, true);
  }, [prefersReduced, rawPointerX, rawPointerY]);

  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    rawPointerX.set(Math.max(-1, Math.min(1, nx)));
    rawPointerY.set(Math.max(-1, Math.min(1, ny)));
  }, [prefersReduced, rawPointerX, rawPointerY]);

  const handlePointerLeave = useCallback(() => {
    rawPointerX.set(0);
    rawPointerY.set(0);
  }, [rawPointerX, rawPointerY]);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (prefersReduced || e.touches.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const t = e.touches[0];
    const nx = ((t.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((t.clientY - rect.top) / rect.height) * 2 - 1;
    rawPointerX.set(Math.max(-1, Math.min(1, nx)));
    rawPointerY.set(Math.max(-1, Math.min(1, ny)));
  }, [prefersReduced, rawPointerX, rawPointerY]);

  const clearFeedback = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSwitchMode = (newMode: AuthMode) => {
    clearFeedback();
    setMode(newMode);
  };

  const isEmailValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  // ==========================================
  // GOOGLE SIGN-IN VIA FIREBASE AUTH
  // ==========================================
  const handleGoogleSignIn = async () => {
    clearFeedback();
    setIsLoading(true);
    setLoadingText('Connecting to Google...');

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const gUser = cred.user;
      const defaultTier = isComplimentaryProEmail(gUser.email) ? 'pro' : 'starter';

      // Preserve any previously saved local profile for this same user
      let savedLocalProfile: { studentName?: string; grade?: string; avatar?: string; preferredSubjects?: string[] } | null = null;
      try {
        const rawProfile = localStorage.getItem('neonova_student_profile_v2');
        if (rawProfile) savedLocalProfile = JSON.parse(rawProfile);
      } catch {}

      // Read existing Firestore profile FIRST so returning users never get reset to defaults
      let remoteProfile = null;
      try {
        remoteProfile = await getUserProfileFromFirestore(gUser.uid);
        if (!remoteProfile) {
          remoteProfile = await syncUserProfileToFirestore(gUser, {
            studentName: gUser.displayName || savedLocalProfile?.studentName || 'Student',
            avatar: sanitizeAvatarValue(gUser.photoURL || savedLocalProfile?.avatar || '🎓'),
            grade: savedLocalProfile?.grade || 'Grade 8',
            preferredSubjects: savedLocalProfile?.preferredSubjects,
            onlyIfMissing: true
          });
        }
      } catch (fsErr) {
        console.warn('Firestore profile sync skipped during login:', fsErr);
      }

      const resolvedName = remoteProfile?.displayName || gUser.displayName || savedLocalProfile?.studentName || 'Student';
      const resolvedGrade = remoteProfile?.grade || savedLocalProfile?.grade || 'Grade 8';
      const resolvedAvatar = sanitizeAvatarValue(remoteProfile?.avatar || gUser.photoURL || savedLocalProfile?.avatar || '🎓');
      const resolvedSubjects = remoteProfile?.preferredSubjects || savedLocalProfile?.preferredSubjects;

      // Sync user profile to Cloud SQL via verified Firebase ID token (kept in memory only)
      let idToken = '';
      try {
        idToken = await gUser.getIdToken(true);
        await fetch('/api/sql/sync-user', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            studentName: resolvedName,
            studentAvatar: resolvedAvatar,
            grade: resolvedGrade,
          }),
        });
      } catch {
        // Non-blocking sync
      }

      // Exchange verified Firebase ID token for a stable 90-day server session token
      const syncRes = await fetch('/api/auth/sync-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          token: idToken,
          user: {
            id: gUser.uid,
            email: gUser.email || '',
            username: gUser.displayName?.replace(/\s+/g, '_') || 'student',
            studentName: resolvedName,
            studentAvatar: resolvedAvatar,
            isEmailVerified: gUser.emailVerified,
            grade: resolvedGrade,
            ...(resolvedSubjects ? { preferredSubjects: resolvedSubjects } : {})
          }
        })
      });

      const syncData = await syncRes.json().catch(() => null);
      const serverUser = syncRes.ok && syncData?.user ? syncData.user : null;
      const mappedUser: AuthenticatedUser = serverUser
        ? {
            ...serverUser,
            studentName: remoteProfile?.displayName || serverUser.studentName || resolvedName,
            grade: remoteProfile?.grade || serverUser.grade || resolvedGrade,
            studentAvatar: sanitizeAvatarValue(remoteProfile?.avatar || serverUser.studentAvatar || resolvedAvatar),
          }
        : {
            id: gUser.uid,
            username: gUser.displayName?.replace(/\s+/g, '_') || 'student',
            email: gUser.email || '',
            isEmailVerified: gUser.emailVerified,
            grade: resolvedGrade,
            studentName: resolvedName,
            studentAvatar: resolvedAvatar,
            planTier: defaultTier,
            subscriptionStatus: defaultTier === 'pro' ? 'active' : 'none',
            studyXP: 100,
            createdAt: new Date().toISOString()
          };

      const token = (syncRes.ok && syncData?.token) ? syncData.token : idToken;
      localStorage.setItem('neonova_auth_token', token);
      localStorage.setItem('neonova_auth_user', JSON.stringify(mappedUser));
      localStorage.setItem('neonova_installed_profile', JSON.stringify(mappedUser));
      localStorage.setItem(
        'neonova_student_profile_v2',
        JSON.stringify({
          studentName: mappedUser.studentName,
          grade: mappedUser.grade,
          avatar: mappedUser.studentAvatar,
          ...(resolvedSubjects ? { preferredSubjects: resolvedSubjects } : {})
        })
      );

      if (isComplimentaryProEmail(mappedUser.email)) {
        saveVerifiedSubscription(createComplimentaryProState(mappedUser.studentName || mappedUser.username));
      } else if (mappedUser.planTier === 'plus' || mappedUser.planTier === 'pro') {
        saveActiveSubscriptionPlan(
          mappedUser.planTier,
          mappedUser.billingCycle || 'monthly',
          mappedUser.studentName || mappedUser.username
        );
      } else {
        clearSubscription();
      }

      onAuthSuccess(mappedUser, token);
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        setIsLoading(false);
        return;
      }
      setErrorMessage(err.message || 'Google Sign-in failed. Please try again.');
      setIsLoading(false);
    }
  };

  // ==========================================
  // 1. REAL LOGIN HANDLER
  // ==========================================
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const email = loginEmail.trim();
    const password = loginPassword;

    if (!email) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    if (!isEmailValid(email)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);
    setLoadingText('Signing in...');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: email,
          password
        })
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setErrorMessage(data?.error || 'Incorrect email or password.');
        return;
      }

      if (!data?.user || !data?.token) {
        setErrorMessage('Unable to connect right now. Please try again.');
        return;
      }

      // Persist session
      localStorage.setItem('neonova_auth_token', data.token);
      localStorage.setItem('neonova_auth_user', JSON.stringify(data.user));
      localStorage.setItem('neonova_installed_profile', JSON.stringify(data.user));

      if (isComplimentaryProEmail(data.user.email)) {
        saveVerifiedSubscription(createComplimentaryProState(data.user.studentName || data.user.username));
      } else if (data.user.planTier === 'plus' || data.user.planTier === 'pro') {
        saveActiveSubscriptionPlan(
          data.user.planTier,
          data.user.billingCycle || 'monthly',
          data.user.studentName || data.user.username
        );
      } else {
        clearSubscription();
      }

      onAuthSuccess(data.user, data.token);
    } catch {
      setErrorMessage('Unable to connect right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // 2. REAL SIGNUP HANDLER
  // ==========================================
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const username = regUsername.trim();
    const email = regEmail.trim();
    const password = regPassword;
    const confirmPassword = regConfirmPassword;

    if (!username || username.length < 3) {
      setErrorMessage('Username must be at least 3 characters long.');
      return;
    }

    if (!email || !isEmailValid(email)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password || password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    setLoadingText('Creating your account...');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          password,
          confirmPassword,
          grade: 'Grade 8',
          studentName: username,
          studentAvatar: 'Student',
          planTier: 'starter',
          billingCycle: 'monthly'
        })
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        if (res.status === 409 || data?.error?.toLowerCase().includes('already exists')) {
          setErrorMessage('An account with this email already exists.');
        } else {
          setErrorMessage(data?.error || 'Account creation failed. Please check your details.');
        }
        return;
      }

      if (data?.user && data?.token) {
        localStorage.setItem('neonova_auth_token', data.token);
        localStorage.setItem('neonova_auth_user', JSON.stringify(data.user));
        localStorage.setItem('neonova_installed_profile', JSON.stringify(data.user));

        if (isComplimentaryProEmail(data.user.email)) {
          saveVerifiedSubscription(createComplimentaryProState(data.user.studentName || data.user.username));
        } else {
          clearSubscription();
        }

        onAuthSuccess(data.user, data.token);
        return;
      }

      setSuccessMessage('Account created successfully. Please sign in.');
      setMode('login');
      setLoginEmail(email);
    } catch {
      setErrorMessage('Unable to connect right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // 3. FORGOT PASSWORD HANDLER
  // ==========================================
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    if (!forgotEmail.trim() || !isEmailValid(forgotEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    setLoadingText('Sending reset code...');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: forgotEmail.trim() })
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMessage(data?.error || 'Unable to send reset code right now.');
        return;
      }

      if (data?.emailConfigured === false) {
        setErrorMessage(
          data?.message ||
            'Email delivery is not configured yet. Please sign in with Google or ask the app admin to set up email.'
        );
        return;
      }

      setSuccessMessage(
        data?.message ||
          "If an account exists with this email, we've sent a 6-digit reset code to your inbox. Please check your spam folder too."
      );
      setMode('reset_password');
    } catch {
      setErrorMessage('Unable to connect right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // 4. RESET PASSWORD HANDLER
  // ==========================================
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    if (!resetCode.trim()) {
      setErrorMessage('Please enter the reset code.');
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    setLoadingText('Updating password...');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: forgotEmail.trim(),
          code: resetCode.trim(),
          newPassword,
          confirmPassword: confirmNewPassword
        })
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMessage(data?.error || 'Invalid reset code.');
        return;
      }

      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccessMessage('Password reset successfully. Please log in with your new password.');
      setMode('login');
      setLoginEmail(forgotEmail.trim());
      setLoginPassword('');
    } catch {
      setErrorMessage('Unable to connect right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      onTouchMove={handleTouchMove}
      style={{ perspective: '1200px' }}
      className="relative w-full max-w-full min-h-[100dvh] md:min-h-[600px] md:aspect-[16/9] bg-[#edf2ec] text-[#1a2e2b] font-['DM_Sans',system-ui,sans-serif] antialiased flex flex-col md:flex-row md:items-center overflow-x-hidden overflow-y-auto md:overflow-hidden [&_input:focus-visible]:outline-none [&_button:focus-visible]:outline-[#1f6f63]"
    >
      {/* Desktop / Tablet Full-Bleed Sideways Botanical Split Backdrop (exact match to reference with 3D motion & blowing leaves) */}
      <div className="hidden md:block">
        <AnimatedBotanicalScene pointerX={pointerX} pointerY={pointerY} variant="desktop-backdrop" />
      </div>

      {/* Mobile Top Banner: Adaptive 3D Animated Study Desk */}
      <div className="block md:hidden relative shrink-0">
        <AnimatedBotanicalScene pointerX={pointerX} pointerY={pointerY} variant="mobile-banner" />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] sm:right-4 z-20 inline-flex items-center gap-1 min-h-[34px] text-xs font-semibold text-[#16312d] bg-[#fbfaf5]/95 hover:bg-white active:scale-95 border border-[#c8d8ce]/95 px-2.5 sm:px-3 py-1.5 rounded-full shadow-[0_4px_12px_-4px_rgba(12,38,33,0.38)] backdrop-blur-sm transition-all cursor-pointer"
            aria-label="Continue as Guest"
          >
            <span>Guest</span>
            <ArrowRight size={13} strokeWidth={2.4} />
          </button>
        )}
      </div>

      {/* Right Warm Sage-Linen Form Column — adapts overlap & safe-area padding across all phone sizes */}
      <motion.div
        style={
          prefersReduced
            ? undefined
            : {
                rotateY: formRotateY,
                rotateX: formRotateX,
                x: formShiftX,
                y: formShiftY,
                transformStyle: 'preserve-3d'
              }
        }
        className="relative z-20 flex-1 md:flex-none md:ml-auto md:w-[37%] flex flex-col justify-start md:justify-center bg-transparent pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:px-8 md:pl-3 md:pr-8 lg:pl-4 lg:pr-10 -mt-7 [@media(max-height:700px)]:-mt-5 sm:-mt-9 md:mt-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:py-4 md:overflow-y-auto"
      >
        {/* Desktop Modal Top Navigation */}
        {onClose && (
          <div className="hidden md:flex items-center justify-between mb-2.5 relative z-10 max-w-[322px] w-full mx-auto">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2d4e48] hover:text-[#16302c] bg-[#f8f7f2]/88 hover:bg-[#fcfbf7] border border-[#c9d8ce] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Continue as Guest</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#496963] hover:text-[#16302c] bg-[#f8f7f2]/75 hover:bg-[#fcfbf7] rounded-lg transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Warm Parchment & Forest-Pine Form Card with subtle 3D elevation */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, y: 10 }}
          animate={prefersReduced ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          style={prefersReduced ? undefined : { z: 18 }}
          className="relative z-10 w-full max-w-[360px] md:max-w-[322px] mx-auto rounded-2xl bg-[#fbfaf5]/96 backdrop-blur-sm border border-[#c8d8ce] shadow-[0_18px_38px_-14px_rgba(20,56,48,0.28),0_2px_0_rgba(255,255,255,0.75)_inset] px-4 py-3.5 [@media(min-width:360px)]:px-5 [@media(max-height:700px)]:py-3 [@media(min-height:820px)]:py-5 sm:px-6 sm:py-5"
        >
          {/* Heading */}
          <div className="text-center mb-2.5 [@media(max-height:700px)]:mb-2 [@media(min-height:820px)]:mb-4 sm:mb-3.5 md:mb-4">
            <h1 className="font-['Fraunces',Georgia,serif] text-[24px] [@media(min-width:360px)]:text-[26px] sm:text-[28px] font-bold tracking-tight text-[#17312c] leading-tight">
              {mode === 'login' && 'Login'}
              {mode === 'register' && 'Create account'}
              {mode === 'forgot_password' && 'Reset password'}
              {mode === 'reset_password' && 'Enter reset code'}
            </h1>
            <div className="mx-auto my-1.5 [@media(max-height:700px)]:my-1 h-[2px] w-8 rounded-full bg-[#c9745f]/65" aria-hidden="true" />
            <p className="text-xs text-[#546d67]">
              {mode === 'login' && 'Sign in to continue to NeoNova'}
              {mode === 'register' && 'Create your student account'}
              {mode === 'forgot_password' && 'Enter your registered email address'}
              {mode === 'reset_password' && 'Enter the 6-digit code sent to your email'}
            </p>
          </div>

          {/* Subscription Requirement Banner */}
          {promptMessage && (
            <div className="mb-3.5 p-2.5 rounded-xl bg-[#e7f0ea] border border-[#c4d6cb]">
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#1f6f63] text-[#fbfaf6] flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck size={14} />
                </div>
                <div className="space-y-0.5">
                  <p className="text-[11px] font-semibold text-[#1a332f] leading-snug">{promptMessage}</p>
                  {targetPlanContext && (
                    <p className="text-[10.5px] font-medium text-[#2c665d]">
                      {targetPlanContext.tier === 'pro' ? 'Pro Plan' : 'Plus Plan'} ({targetPlanContext.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'}) · No charge until checkout review
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          {errorMessage && (
            <div className="mb-2.5 [@media(max-height:700px)]:mb-2 p-2 [@media(min-height:701px)]:p-2.5 rounded-xl bg-[#f9ece8] border border-[#e6c3b9] text-[#9e3e30] text-[11.5px] sm:text-xs font-medium leading-snug">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div className="mb-2.5 [@media(max-height:700px)]:mb-2 p-2 [@media(min-height:701px)]:p-2.5 rounded-xl bg-[#e6f2eb] border border-[#b9d7c5] text-[#1f6246] text-[11.5px] sm:text-xs font-medium leading-snug">
              {successMessage}
            </div>
          )}

          <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={prefersReduced ? undefined : { opacity: 0, y: 6 }}
            animate={prefersReduced ? undefined : { opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
          {/* 1. LOGIN */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-2.5 [@media(max-height:700px)]:space-y-2 [@media(min-height:820px)]:space-y-3 sm:space-y-3">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-[#23433e] mb-1">
                  Email
                </label>
                <div className="relative">
                  <input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="name@example.com"
                    className="block w-full h-10 rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] pl-3.5 pr-10 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-[3px] focus:ring-[#1f6f63]/18 focus:outline-none transition-all duration-200"
                  />
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#68817b] pointer-events-none">
                    <Mail size={15} />
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#23433e] mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Enter password"
                    className="block w-full h-10 rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] pl-3.5 pr-10 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-[3px] focus:ring-[#1f6f63]/18 focus:outline-none transition-all duration-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#68817b] hover:text-[#1a332f] transition-colors cursor-pointer"
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="flex justify-start pt-0.5">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('forgot_password')}
                  className="text-xs font-semibold text-[#b8503e] hover:text-[#963e2f] transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 [@media(max-height:700px)]:h-10 min-h-[40px] flex justify-center items-center px-4 rounded-xl text-sm font-semibold text-[#fbfaf6] bg-[#1f6f63] hover:bg-[#195b51] active:scale-[0.985] active:translate-y-[1px] shadow-[0_3px_0_#134840,0_10px_20px_-10px_rgba(20,74,66,0.58)] active:shadow-[0_1px_0_#134840] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1f6f63] disabled:opacity-60 transition-all duration-150 cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    <span>{loadingText}</span>
                  </span>
                ) : (
                  'Log In'
                )}
              </button>
            </form>
          )}

          {/* 2. SIGN UP */}
          {mode === 'register' && (
            <form onSubmit={handleSignup} className="space-y-2.5">
              <div>
                <label htmlFor="reg-username" className="block text-xs font-semibold text-[#23433e] mb-1">
                  Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="alexsmith"
                  className="block w-full rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] px-3.5 py-2 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-2 focus:ring-[#1f6f63]/15 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[#23433e] mb-1">
                  Email
                </label>
                <div className="relative">
                  <input
                    id="reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="name@example.com"
                    className="block w-full rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] pl-3.5 pr-10 py-2 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-2 focus:ring-[#1f6f63]/15 focus:outline-none transition-all"
                  />
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#68817b] pointer-events-none">
                    <Mail size={15} />
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-[#23433e] mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="block w-full rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] pl-3.5 pr-10 py-2 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-2 focus:ring-[#1f6f63]/15 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#68817b] hover:text-[#1a332f] cursor-pointer"
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                  >
                    {showRegPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reg-confirm-password" className="block text-xs font-semibold text-[#23433e] mb-1">
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="reg-confirm-password"
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    className="block w-full rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] pl-3.5 pr-10 py-2 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-2 focus:ring-[#1f6f63]/15 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#68817b] hover:text-[#1a332f] cursor-pointer"
                    aria-label={showRegConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showRegConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2.5 px-4 rounded-xl text-sm font-semibold text-[#fbfaf6] bg-[#1f6f63] hover:bg-[#195b51] active:translate-y-[1px] shadow-[0_3px_0_#134840,0_8px_16px_-8px_rgba(20,74,66,0.55)] active:shadow-[0_1px_0_#134840] disabled:opacity-60 transition-all cursor-pointer mt-1"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    <span>{loadingText}</span>
                  </span>
                ) : (
                  'Create Account'
                )}
              </button>
            </form>
          )}

          {/* 3. FORGOT PASSWORD */}
          {mode === 'forgot_password' && (
            <form onSubmit={handleForgotPassword} className="space-y-3.5">
              <div>
                <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#23433e] mb-1">
                  Email address
                </label>
                <div className="relative">
                  <input
                    id="forgot-email"
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    required
                    placeholder="name@example.com"
                    className="block w-full rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] pl-3.5 pr-10 py-2.5 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-2 focus:ring-[#1f6f63]/15 focus:outline-none transition-all"
                  />
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#68817b] pointer-events-none">
                    <Mail size={15} />
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2.5 px-4 rounded-xl text-sm font-semibold text-[#fbfaf6] bg-[#1f6f63] hover:bg-[#195b51] active:bg-[#144a42] shadow-[0_6px_14px_-6px_rgba(31,111,99,0.55)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    <span>Sending code...</span>
                  </span>
                ) : (
                  'Send Reset Code'
                )}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('login')}
                  className="text-xs font-semibold text-[#2d4e48] hover:text-[#1f6f63] cursor-pointer transition-colors"
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}

          {/* 4. RESET PASSWORD */}
          {mode === 'reset_password' && (
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="reset-code" className="block text-xs font-semibold text-[#23433e]">
                    Reset code
                  </label>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('forgot_password')}
                    className="text-[11px] font-semibold text-[#1f6f63] hover:text-[#144a42] cursor-pointer"
                  >
                    Resend code
                  </button>
                </div>
                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  required
                  placeholder="Enter 6-digit code from email"
                  className="block w-full rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] px-3.5 py-2 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-2 focus:ring-[#1f6f63]/15 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-password" className="block text-xs font-semibold text-[#23433e] mb-1">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="At least 8 characters"
                    className="block w-full rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] pl-3.5 pr-10 py-2 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-2 focus:ring-[#1f6f63]/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#68817b] hover:text-[#1a332f] cursor-pointer"
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirm-new-password" className="block text-xs font-semibold text-[#23433e] mb-1">
                  Confirm new password
                </label>
                <input
                  id="confirm-new-password"
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                  placeholder="Re-enter new password"
                  className="block w-full rounded-xl border border-[#c3d4c9] bg-[#f3f6f1] px-3.5 py-2 text-base md:text-sm text-[#1a2e2b] placeholder:text-[#7a908a] focus:bg-[#fdfcf9] focus:border-[#1f6f63] focus:ring-2 focus:ring-[#1f6f63]/15 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2.5 px-4 rounded-xl text-sm font-semibold text-[#fbfaf6] bg-[#1f6f63] hover:bg-[#195b51] active:bg-[#144a42] shadow-[0_6px_14px_-6px_rgba(31,111,99,0.55)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    <span>Updating password...</span>
                  </span>
                ) : (
                  'Save New Password'
                )}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('login')}
                  className="text-xs font-semibold text-[#2d4e48] hover:text-[#1f6f63] cursor-pointer transition-colors"
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}

          {/* Subtle Divider, Mode Switch & Warm Parchment Google Sign-In */}
          {(mode === 'login' || mode === 'register') && (
            <div className="mt-2.5 [@media(min-height:820px)]:mt-3.5 sm:mt-3 space-y-2 [@media(max-height:700px)]:space-y-1.5 [@media(min-height:820px)]:space-y-2.5 sm:space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-[#cfd9d2]" />
                <span className="text-xs font-medium text-[#607973]">Or</span>
                <div className="flex-1 h-px bg-[#cfd9d2]" />
              </div>

              <p className="text-center text-xs text-[#4b6660]">
                {mode === 'login' ? (
                  <>
                    Don't have an account?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('register')}
                      className="font-semibold text-[#1f6f63] underline underline-offset-2 hover:text-[#144a42] cursor-pointer"
                    >
                      Sign up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('login')}
                      className="font-semibold text-[#1f6f63] underline underline-offset-2 hover:text-[#144a42] cursor-pointer"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </p>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full h-11 [@media(max-height:700px)]:h-10 min-h-[40px] flex items-center justify-center gap-2.5 px-4 border border-[#c3d4c9] rounded-xl bg-[#fdfcf9] text-sm font-semibold text-[#1c3430] hover:bg-[#eef3ee] hover:border-[#b0c6b9] active:scale-[0.985] shadow-[0_2px_6px_-4px_rgba(20,56,48,0.2)] transition-all duration-150 cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          )}
          </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}
