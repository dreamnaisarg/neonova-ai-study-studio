import React, { useState, useEffect, useRef, Suspense } from 'react';
import { 
  EduTab, 
  default as EduSidebar 
} from './components/education/EduSidebar';
import EduHeader from './components/education/EduHeader';
import EduMobileNav from './components/education/EduMobileNav';
import HomePage from './components/education/HomePage';
import SubjectsPage from './components/education/SubjectsPage';
import StageSystemMain from './components/stages/StageSystemMain';
import Mission7EventHub from './components/missions/Mission7EventHub';
import HomeworkHelperView from './components/education/HomeworkHelperView';
import NeoNovaAITutorTab from './components/scifi/NeoNovaAITutorTab';
import StudyToolsPage from './components/education/StudyToolsPage';
import ClassicsLibrary from './components/ClassicsLibrary';
import ProgressTracker from './components/ProgressTracker';
import SettingsPage from './components/education/SettingsPage';
import PlansPage from './components/education/PlansPage';
import ProfileView from './components/education/ProfileView';
import PracticeQuiz from './components/scifi/PracticeQuiz';
import MemoryBooster from './components/MemoryBooster';
import NotesSummarizer from './components/scifi/NotesSummarizer';
import FutureCareerMatch from './components/FutureCareerMatch';
import FormulaRoom from './components/scifi/FormulaRoom';
import DrawingCanvas from './components/DrawingCanvas';
import OpticHomeworkScanner from './components/scifi/OpticHomeworkScanner';
import HelpMeUnderstandModal from './components/HelpMeUnderstandModal';
import GlobalSearchModal from './components/education/GlobalSearchModal';
import UserProfileModal from './components/scifi/UserProfileModal';
import TrustFooterModal from './components/scifi/TrustFooterModal';
import SplashScreen from './components/scifi/SplashScreen';
import PrivacyPolicyPage from './components/PrivacyPolicyPage';
import DeleteAccountPage from './components/DeleteAccountPage';
import PremiumLockModal from './components/education/PremiumLockModal';
import PaymentCheckoutModal from './components/education/PaymentCheckoutModal';
import MobileDrawerNav from './components/education/MobileDrawerNav';
import AccessibilityHelpModal from './components/education/AccessibilityHelpModal';
import AdminPaymentPortalModal from './components/education/AdminPaymentPortalModal';
import NeoNovaAuthScreen, { AuthenticatedUser } from './components/auth/NeoNovaAuthScreen';
import WelcomeSignInPrompt from './components/auth/WelcomeSignInPrompt';
import AIHomeworkSolverView from './components/homework/AIHomeworkSolverView';
import AdaptivePracticeView from './components/education/AdaptivePracticeView';
import MistakesDashboard from './components/education/MistakesDashboard';
import RealtimeVoiceModal from './components/voice/RealtimeVoiceModal';
import StudyAlertsPage from './components/education/StudyAlertsPage';
import {
  consumePendingDeepLink,
  isNativeAndroidPlatform,
  subscribeNativeDeepLinks,
  syncNativeWidgets
} from './lib/nativeBridge';
import ARViewMode from './components/education/ARViewMode';
import ARScienceLabView from './components/education/ARScienceLabView';
import ThreeDScienceLabView from './components/education/ThreeDScienceLabView';

const HumanBodyExplorerView = React.lazy(() => import('./components/education/HumanBodyExplorerView'));
const NeoPlannerView = React.lazy(() => import('./components/planner/NeoPlannerView'));
import NaturalVoiceSettingsModal from './components/voice/NaturalVoiceSettingsModal';
import HomeScreenWidgetsHub from './components/widgets/HomeScreenWidgetsHub';
import ReportContentModal, { ReportItemDetails } from './components/common/ReportContentModal';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { stripAllSymbolsForPlaintext } from './utils';

import { 
  Notebook, 
  Message, 
  SUBJECTS, 
  GRADES 
} from './types';
import {
  auth,
  getUserProfileFromFirestore,
  sanitizeAvatarValue,
  syncUserProfileToFirestore
} from './lib/firebase';
import { signOut } from 'firebase/auth';
import { 
  PlanTier, 
  getCurrentSubscriptionState, 
  VerifiedSubscriptionState, 
  saveLocalSubscription,
  saveActiveSubscriptionPlan,
  clearSubscription,
  isComplimentaryProEmail,
  createComplimentaryProState,
  COMPLIMENTARY_PRO_EXPIRY
} from './lib/billing';
import { 
  addCompletedAssignment, 
  getAcademicXP, 
  addAcademicXP 
} from './lib/progressStorage';
import {
  initializeAdMob,
  showAdMobBanner,
  hideAdMobBanner
} from './lib/admob';

const NOTEBOOKS_KEY = 'neonova_student_notebooks_v3';
const PROFILE_KEY = 'neonova_student_profile_v2';
const DARK_MODE_KEY = 'neonova_dark_mode';

const INITIAL_NOTEBOOK: Notebook = {
  id: 'default-notebook-1',
  title: 'Mathematics Study Session',
  subject: 'Mathematics',
  grade: 'Grade 8',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  messages: [
    {
      id: 'm-welcome',
      role: 'model',
      content: `Hello! I'm **NeoNova AI Tutor**, your AI homework coach and study partner. 🎓\n\nAsk me any question from your homework, upload a photo of a worksheet, or test your skills with progressive testing stages!\n\n**Quick Tips:**\n- Tap the camera icon anytime to scan workbook pages.\n- Tap **"Help Me Understand"** on any problem for a crystal-clear everyday analogy and step-by-step reasoning.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]
};

export default function App() {
  // Splash Screen State (Instant load if already booted in session, or fast cold-start)
  const [hasBooted, setHasBooted] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('neonova_has_booted') === 'true';
    } catch {
      return false;
    }
  });

  // User Authentication State (Mandatory Account System - Persists until explicitly logged out)
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(() => {
    try {
      const saved = localStorage.getItem('neonova_auth_user') || localStorage.getItem('neonova_installed_profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (parsed.id || parsed.username)) {
          if (isComplimentaryProEmail(parsed.email)) {
            parsed.planTier = 'pro';
            parsed.billingCycle = 'yearly';
            parsed.subscriptionExpires = COMPLIMENTARY_PRO_EXPIRY;
            parsed.subscriptionStatus = 'active';
          } else {
            const sub = getCurrentSubscriptionState();
            if (sub.status === 'active' && (sub.tier === 'plus' || sub.tier === 'pro')) {
              parsed.planTier = sub.tier;
              parsed.subscriptionStatus = 'active';
              if (sub.expiryTime) parsed.subscriptionExpires = sub.expiryTime;
              if (sub.billingCycle) parsed.billingCycle = sub.billingCycle;
            }
          }
          return parsed;
        }
      }
    } catch {}
    return null;
  });
  const [isVerifyingSession, setIsVerifyingSession] = useState<boolean>(true);

  // Navigation State
  const [activeTab, setActiveTab] = useState<EduTab>('home');
  const [isPrivacyRoute, setIsPrivacyRoute] = useState<boolean>(false);
  const [isDeleteAccountRoute, setIsDeleteAccountRoute] = useState<boolean>(false);

  const readSavedProfileField = <K extends 'studentName' | 'avatar' | 'grade' | 'preferredSubjects'>(
    key: K
  ): any => {
    try {
      const profileRaw = localStorage.getItem(PROFILE_KEY);
      if (profileRaw) {
        const parsedProfile = JSON.parse(profileRaw);
        if (parsedProfile && parsedProfile[key] !== undefined && parsedProfile[key] !== '') {
          return parsedProfile[key];
        }
      }
      const userRaw = localStorage.getItem('neonova_auth_user') || localStorage.getItem('neonova_installed_profile');
      if (userRaw) {
        const parsedUser = JSON.parse(userRaw);
        const mappedKey = key === 'avatar' ? 'studentAvatar' : key;
        if (parsedUser && parsedUser[mappedKey] !== undefined && parsedUser[mappedKey] !== '') {
          return parsedUser[mappedKey];
        }
      }
    } catch {}
    return undefined;
  };

  // Student Profile State
  const [studentName, setStudentName] = useState<string>(() => readSavedProfileField('studentName') || 'Alex');
  const [studentAvatar, setStudentAvatar] = useState<string>(() => sanitizeAvatarValue(readSavedProfileField('avatar') || '🎓'));
  const [currentGrade, setCurrentGrade] = useState<string>(() => readSavedProfileField('grade') || 'Grade 8');
  const [currentSubject, setCurrentSubject] = useState<string>('Mathematics');
  const [preferredSubjects, setPreferredSubjects] = useState<string[]>(() => {
    const saved = readSavedProfileField('preferredSubjects');
    return Array.isArray(saved) && saved.length > 0
      ? saved
      : ['Mathematics', 'General Science', 'Physics', 'Computer Science'];
  });
  const [academicXP, setAcademicXP] = useState<number>(() => getAcademicXP());
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem(DARK_MODE_KEY) === 'true';
  });

  // Subscription / Billing Tier (Checks verified subscription & user account)
  const [subscriptionState, setSubscriptionState] = useState<VerifiedSubscriptionState>(() => {
    // If not authenticated, guest users always start strictly on starter tier
    const token = typeof window !== 'undefined' ? localStorage.getItem('neonova_auth_token') : null;
    const userRaw = typeof window !== 'undefined' ? (localStorage.getItem('neonova_auth_user') || localStorage.getItem('neonova_installed_profile')) : null;
    if (!token && !userRaw) {
      return { tier: 'starter', status: 'none' };
    }
    const entitlement = getCurrentSubscriptionState();
    return entitlement;
  });
  const isNativeAndroid = Capacitor.isNativePlatform();
  const currentTier: PlanTier = isNativeAndroid ? 'pro' : subscriptionState.tier;

  // Modals & Overlays
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isWidgetsHubOpen, setIsWidgetsHubOpen] = useState(false);
  const [isARModalOpen, setIsARModalOpen] = useState(false);
  const [isDrawingCanvasOpen, setIsDrawingCanvasOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isTrustFooterOpen, setIsTrustFooterOpen] = useState(false);
  const [isPremiumLockOpen, setIsPremiumLockOpen] = useState(false);
  const [lockedFeatureInfo, setLockedFeatureInfo] = useState<{ name: string; tier: PlanTier; desc?: string }>({
    name: 'Advanced Feature',
    tier: 'plus'
  });
  const [isPaymentCheckoutOpen, setIsPaymentCheckoutOpen] = useState(false);
  const [checkoutTargetTier, setCheckoutTargetTier] = useState<'plus' | 'pro'>('plus');
  const [checkoutBillingCycle, setCheckoutBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // Auth Modal State for Guest Login & Subscription Checkout
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [welcomeSignInDismissed, setWelcomeSignInDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('neonova_welcome_signin_dismissed') === 'true';
    } catch {
      return false;
    }
  });
  const [authPromptMessage, setAuthPromptMessage] = useState<string | undefined>(undefined);
  const [pendingCheckout, setPendingCheckout] = useState<{
    tier: 'plus' | 'pro';
    billingCycle: 'monthly' | 'yearly';
  } | null>(null);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isHelpGuideOpen, setIsHelpGuideOpen] = useState(false);
  const [isAdminPortalOpen, setIsAdminPortalOpen] = useState(false);
  const [fontScale, setFontScale] = useState<'standard' | 'large' | 'xlarge'>(() => {
    try {
      const saved = localStorage.getItem('neonova_font_scale');
      if (saved === 'large' || saved === 'xlarge') return saved;
    } catch {}
    return 'standard';
  });
  const [isHighLegibility, setIsHighLegibility] = useState<boolean>(() => {
    try {
      return localStorage.getItem('neonova_high_legibility') === 'true';
    } catch {
      return false;
    }
  });

  // Curriculum Board State (CBSE, ICSE, State, AP, IB, Cambridge)
  const [curriculumBoard, setCurriculumBoard] = useState<string>(() => {
    try {
      return localStorage.getItem('neonova_curriculum_board') || 'cbse';
    } catch {
      return 'cbse';
    }
  });

  const handleCurriculumBoardChange = (board: string) => {
    setCurriculumBoard(board);
    try {
      localStorage.setItem('neonova_curriculum_board', board);
    } catch {}
  };

  // AI Tutor Navigation & History Controls
  const [aiTutorOpenHistory, setAiTutorOpenHistory] = useState<boolean>(false);
  const [aiTutorNewChatTrigger, setAiTutorNewChatTrigger] = useState<number>(0);

  const handleStartNewChat = () => {
    setActiveTab('ai_tutor');
    setAiTutorOpenHistory(false);
    setAiTutorNewChatTrigger(prev => prev + 1);
    window.dispatchEvent(new CustomEvent('neonova_new_chat'));
  };

  const handleOpenChatHistory = () => {
    setActiveTab('ai_tutor');
    setAiTutorOpenHistory(true);
    window.dispatchEvent(new CustomEvent('neonova_open_chat_history'));
  };

  // Real-Time Voice Modal State
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isVoiceSettingsOpen, setIsVoiceSettingsOpen] = useState(false);

  // Content Safety & UGC Reporting Modal State (Google Play Policy Compliance)
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportItemDetails, setReportItemDetails] = useState<ReportItemDetails | null>(null);

  const handleOpenReport = (details?: ReportItemDetails) => {
    setReportItemDetails(details || { type: 'general_content' });
    setIsReportModalOpen(true);
  };

  useEffect(() => {
    (window as any).openReportContentModal = handleOpenReport;
  }, []);

  // Help Me Understand Modal
  const [helpMeUnderstandData, setHelpMeUnderstandData] = useState<{
    isOpen: boolean;
    question: string;
    answer?: string;
    subject?: string;
    grade?: string;
  }>({
    isOpen: false,
    question: '',
    answer: '',
    subject: 'Mathematics',
    grade: 'Grade 8'
  });

  // Context for Quiz / Stages launched from Subjects or other tools
  const [stageContext, setStageContext] = useState<{ subject: string; topic?: string } | null>(null);
  const [quizContext, setQuizContext] = useState<{ subject: string; topic?: string } | null>(null);

  // Homework Helper Notebooks State
  const [notebooks, setNotebooks] = useState<Notebook[]>(() => {
    try {
      const saved = localStorage.getItem(NOTEBOOKS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse saved notebooks', e);
    }
    return [INITIAL_NOTEBOOK];
  });
  const [activeNotebookId, setActiveNotebookId] = useState<string>(() => notebooks[0]?.id || INITIAL_NOTEBOOK.id);

  // Homework Chat Input State
  const [inputMessage, setInputMessage] = useState<string>('');
  const [attachedImage, setAttachedImage] = useState<{ mimeType: string; data: string } | null>(null);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [homeworkViewMode, setHomeworkViewMode] = useState<'chat' | 'solver'>('chat');
  const [bypassTeacherDetector, setBypassTeacherDetector] = useState<boolean>(true);
  const [isDictating, setIsDictating] = useState<boolean>(false);
  const [currentNarratingId, setCurrentNarratingId] = useState<string | null>(null);
  const speechRecognitionRef = useRef<any>(null);
  const [isMobileKeyboardOpen, setIsMobileKeyboardOpen] = useState(false);

  // Open Tidio live support chat from non-blocking menu/header/sidebar triggers
  const handleOpenSupport = () => {
    if (typeof (window as any).openNeoNovaSupport === 'function') {
      (window as any).openNeoNovaSupport();
    } else {
      setIsHelpGuideOpen(true);
    }
  };

  useEffect(() => {
    const onSupportFallback = () => setIsHelpGuideOpen(true);
    window.addEventListener('neonova_support_fallback', onSupportFallback);
    return () => window.removeEventListener('neonova_support_fallback', onSupportFallback);
  }, []);

  // Detect mobile soft keyboard or focused text inputs so bottom nav auto-hides for spacious chat typing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let blurTimer: ReturnType<typeof setTimeout> | null = null;
    const initialHeight = window.visualViewport?.height || window.innerHeight;

    const isTextEntryEl = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA') return true;
      if (tag === 'INPUT') {
        const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
        return !['checkbox', 'radio', 'button', 'submit', 'file', 'range', 'color'].includes(type);
      }
      return el.isContentEditable;
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (window.innerWidth >= 768) return;
      if (isTextEntryEl(e.target)) {
        if (blurTimer) clearTimeout(blurTimer);
        setIsMobileKeyboardOpen(true);
      }
    };

    const handleFocusOut = () => {
      if (blurTimer) clearTimeout(blurTimer);
      blurTimer = setTimeout(() => {
        const active = document.activeElement;
        if (!isTextEntryEl(active)) {
          setIsMobileKeyboardOpen(false);
        }
      }, 120);
    };

    const handleViewportResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileKeyboardOpen(false);
        return;
      }
      const vvHeight = window.visualViewport?.height || window.innerHeight;
      if (initialHeight - vvHeight > 110) {
        setIsMobileKeyboardOpen(true);
      } else if (!isTextEntryEl(document.activeElement)) {
        setIsMobileKeyboardOpen(false);
      }
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    window.visualViewport?.addEventListener('resize', handleViewportResize);
    return () => {
      if (blurTimer) clearTimeout(blurTimer);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      window.visualViewport?.removeEventListener('resize', handleViewportResize);
    };
  }, []);

  // Verify and auto-re-sync persistent authentication session on mount
  useEffect(() => {
    const verifySession = async () => {
      let localUser: AuthenticatedUser | null = null;
      try {
        const saved = localStorage.getItem('neonova_auth_user') || localStorage.getItem('neonova_installed_profile');
        if (saved) localUser = JSON.parse(saved);
      } catch {}

      const token = localStorage.getItem('neonova_auth_token');

      // Check current subscription entitlement
      const localSub = getCurrentSubscriptionState();
      if (localUser && localSub.status === 'active' && (localSub.tier === 'plus' || localSub.tier === 'pro')) {
        localUser.planTier = localSub.tier;
        localUser.subscriptionStatus = 'active';
        if (localSub.expiryTime) localUser.subscriptionExpires = localSub.expiryTime;
        if (localSub.billingCycle) localUser.billingCycle = localSub.billingCycle;
      }

      // If user hasn't registered or logged in yet on this device
      if (!localUser && !token) {
        setCurrentUser(null);
        setIsVerifyingSession(false);
        return;
      }

      // If local user exists, keep user logged in immediately! Never lock them out.
      if (localUser) {
        const safeLocalAvatar = sanitizeAvatarValue(localUser.studentAvatar);
        const normalizedLocal: AuthenticatedUser = { ...localUser, studentAvatar: safeLocalAvatar };
        setCurrentUser(normalizedLocal);
        if (normalizedLocal.studentName) setStudentName(normalizedLocal.studentName);
        if (safeLocalAvatar) setStudentAvatar(safeLocalAvatar);
        if (normalizedLocal.grade) setCurrentGrade(normalizedLocal.grade);
        if (Array.isArray(normalizedLocal.preferredSubjects) && normalizedLocal.preferredSubjects.length > 0) {
          setPreferredSubjects(normalizedLocal.preferredSubjects);
        }
      }

      // Helper to merge authoritative remote profile (server / Firestore) cleanly
      const applyMergedUser = (incoming: AuthenticatedUser) => {
        const isComplimentary = isComplimentaryProEmail(incoming.email);
        const safeAvatar = sanitizeAvatarValue(incoming.studentAvatar);
        const merged: AuthenticatedUser = isComplimentary
          ? {
              ...incoming,
              studentAvatar: safeAvatar,
              planTier: 'pro',
              billingCycle: 'yearly',
              subscriptionExpires: COMPLIMENTARY_PRO_EXPIRY,
              subscriptionStatus: 'active'
            }
          : {
              ...incoming,
              studentAvatar: safeAvatar,
              billingCycle: incoming.billingCycle || localUser?.billingCycle || 'monthly'
            };

        if (isComplimentary) {
          saveLocalSubscription(createComplimentaryProState(merged.studentName || merged.username));
        } else if (merged.planTier === 'plus' || merged.planTier === 'pro') {
          if (merged.subscriptionStatus === 'active') {
            saveActiveSubscriptionPlan(merged.planTier, merged.billingCycle || 'monthly', merged.studentName || merged.username);
          } else {
            clearSubscription();
          }
        } else {
          clearSubscription();
        }

        setCurrentUser(merged);
        localStorage.setItem('neonova_auth_user', JSON.stringify(merged));
        localStorage.setItem('neonova_installed_profile', JSON.stringify(merged));
        localStorage.setItem(
          PROFILE_KEY,
          JSON.stringify({
            studentName: merged.studentName || studentName,
            grade: merged.grade || currentGrade,
            avatar: safeAvatar,
            preferredSubjects:
              Array.isArray(merged.preferredSubjects) && merged.preferredSubjects.length > 0
                ? merged.preferredSubjects
                : preferredSubjects
          })
        );
        if (merged.studentName) setStudentName(merged.studentName);
        if (safeAvatar) setStudentAvatar(safeAvatar);
        if (merged.grade) setCurrentGrade(merged.grade);
        if (Array.isArray(merged.preferredSubjects) && merged.preferredSubjects.length > 0) {
          setPreferredSubjects(merged.preferredSubjects);
        }
        setSubscriptionState(getCurrentSubscriptionState());
      };

      try {
        const res = await fetch('/api/auth/me', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            token: token || `neo_sess_${localUser?.id || Date.now()}`,
            clientBackup: localUser 
          })
        });

        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            let nextUser: AuthenticatedUser = data.user;
            // Also restore latest saved profile from Firestore if signed into Firebase
            if (auth.currentUser) {
              try {
                const fsProfile = await getUserProfileFromFirestore(auth.currentUser.uid);
                if (fsProfile) {
                  nextUser = {
                    ...nextUser,
                    studentName: fsProfile.displayName || nextUser.studentName,
                    grade: fsProfile.grade || nextUser.grade,
                    studentAvatar: sanitizeAvatarValue(fsProfile.avatar || nextUser.studentAvatar),
                    preferredSubjects:
                      Array.isArray(fsProfile.preferredSubjects) && fsProfile.preferredSubjects.length > 0
                        ? fsProfile.preferredSubjects
                        : nextUser.preferredSubjects
                  };
                }
              } catch {}
            }
            applyMergedUser(nextUser);
          }
        } else {
          // If server didn't find token (e.g. rotated Firebase ID token or container reset),
          // heal session via Firebase ID token first, otherwise fall back to existing sync-session.
          if (localUser) {
            try {
              let healToken = token || '';
              if (auth.currentUser) {
                try {
                  healToken = await auth.currentUser.getIdToken(true);
                } catch {}
              }
              const syncRes = await fetch('/api/auth/sync-session', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...(healToken ? { Authorization: `Bearer ${healToken}` } : {})
                },
                body: JSON.stringify({ user: localUser, token: healToken })
              });
              if (syncRes.ok) {
                const syncData = await syncRes.json();
                if (syncData.token) {
                  localStorage.setItem('neonova_auth_token', syncData.token);
                }
                if (syncData.user) {
                  applyMergedUser(syncData.user);
                }
              }
            } catch {}
          }
        }
      } catch (e) {
        console.warn('Session verification fallback to local user data', e);
      } finally {
        setIsVerifyingSession(false);
      }
    };
    verifySession();
  }, []);

  const handleOpenLogin = (prompt?: string) => {
    setAuthPromptMessage(prompt);
    setIsAuthModalOpen(true);
  };

  const handleSelectPlan = (targetTier: 'plus' | 'pro', billingCycle: 'monthly' | 'yearly' = 'monthly') => {
    if (isNativeAndroid) {
      setActiveTab('home');
      return;
    }
    if (!currentUser) {
      setPendingCheckout({ tier: targetTier, billingCycle });
      setAuthPromptMessage("Log in or create an account to purchase and manage your subscription.");
      setIsAuthModalOpen(true);
    } else {
      setCheckoutTargetTier(targetTier);
      setCheckoutBillingCycle(billingCycle);
      setIsPaymentCheckoutOpen(true);
    }
  };

  const handleAuthSuccess = (user: AuthenticatedUser, token: string) => {
    const isComplimentary = isComplimentaryProEmail(user.email);
    const safeAvatar = sanitizeAvatarValue(user.studentAvatar);
    const normalizedUser: AuthenticatedUser = isComplimentary
      ? {
          ...user,
          studentAvatar: safeAvatar,
          planTier: 'pro',
          billingCycle: 'yearly',
          subscriptionExpires: COMPLIMENTARY_PRO_EXPIRY,
          subscriptionStatus: 'active'
        }
      : { ...user, studentAvatar: safeAvatar };

    const resolvedSubjects =
      Array.isArray(normalizedUser.preferredSubjects) && normalizedUser.preferredSubjects.length > 0
        ? normalizedUser.preferredSubjects
        : preferredSubjects;

    setCurrentUser(normalizedUser);
    localStorage.setItem('neonova_auth_token', token);
    localStorage.setItem('neonova_auth_user', JSON.stringify(normalizedUser));
    localStorage.setItem('neonova_installed_profile', JSON.stringify(normalizedUser));
    localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify({
        studentName: normalizedUser.studentName || studentName,
        grade: normalizedUser.grade || currentGrade,
        avatar: safeAvatar,
        preferredSubjects: resolvedSubjects
      })
    );
    if (normalizedUser.studentName) setStudentName(normalizedUser.studentName);
    if (safeAvatar) setStudentAvatar(safeAvatar);
    if (normalizedUser.grade) setCurrentGrade(normalizedUser.grade);
    if (Array.isArray(normalizedUser.preferredSubjects) && normalizedUser.preferredSubjects.length > 0) {
      setPreferredSubjects(normalizedUser.preferredSubjects);
    }
    
    if (isComplimentary) {
      saveLocalSubscription(createComplimentaryProState(normalizedUser.studentName || normalizedUser.username));
    } else if (normalizedUser.planTier === 'plus' || normalizedUser.planTier === 'pro') {
      saveActiveSubscriptionPlan(normalizedUser.planTier, normalizedUser.billingCycle || 'monthly', normalizedUser.studentName || normalizedUser.username);
    } else {
      clearSubscription();
    }
    setSubscriptionState(getCurrentSubscriptionState());
    setIsAuthModalOpen(false);

    // If a plan checkout was requested before authentication, skip checkout if user already holds that tier
    if (pendingCheckout) {
      const target = pendingCheckout;
      setPendingCheckout(null);
      setAuthPromptMessage(undefined);
      if (!isComplimentary && normalizedUser.planTier !== target.tier && normalizedUser.planTier !== 'pro') {
        setCheckoutTargetTier(target.tier);
        setCheckoutBillingCycle(target.billingCycle);
        setIsPaymentCheckoutOpen(true);
      }
    }
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('neonova_auth_token');
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        });
      } catch {}
    }
    try {
      await signOut(auth);
    } catch {}
    localStorage.removeItem('neonova_auth_token');
    localStorage.removeItem('neonova_auth_user');
    localStorage.removeItem('neonova_installed_profile');
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem('NEONOVA_SUBSCRIPTION_VERIFIED_STATE');
    setCurrentUser(null);
    setSubscriptionState({ tier: 'starter', status: 'none' });
    setStudentName('Alex');
    setStudentAvatar('🎓');
    setCurrentGrade('Grade 8');
  };

  // URL Path & Hash routing listener for deep links (/privacy-policy, /delete-account, #privacy, #delete-account)
  useEffect(() => {
    const syncLegalRoute = () => {
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      if (path === '/privacy-policy' || hash === '#privacy' || hash === '#/privacy') {
        setIsPrivacyRoute(true);
        setIsDeleteAccountRoute(false);
      } else if (path === '/delete-account' || hash === '#delete-account' || hash === '#/delete-account') {
        setIsDeleteAccountRoute(true);
        setIsPrivacyRoute(false);
      } else {
        setIsPrivacyRoute(false);
        setIsDeleteAccountRoute(false);
      }
    };

    (window as any).navigateToPrivacyPolicy = () => {
      window.history.pushState({}, '', '/privacy-policy');
      setIsPrivacyRoute(true);
      setIsDeleteAccountRoute(false);
    };
    (window as any).navigateToDeleteAccount = () => {
      window.history.pushState({}, '', '/delete-account');
      setIsDeleteAccountRoute(true);
      setIsPrivacyRoute(false);
    };

    syncLegalRoute();
    window.addEventListener('hashchange', syncLegalRoute);
    window.addEventListener('popstate', syncLegalRoute);
    return () => {
      window.removeEventListener('hashchange', syncLegalRoute);
      window.removeEventListener('popstate', syncLegalRoute);
      delete (window as any).navigateToPrivacyPolicy;
      delete (window as any).navigateToDeleteAccount;
    };
  }, []);

  // Sync font scaling class to html root
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('font-scale-standard', 'font-scale-large', 'font-scale-xlarge');
    root.classList.add(`font-scale-${fontScale}`);
    try {
      localStorage.setItem('neonova_font_scale', fontScale);
    } catch {}
  }, [fontScale]);

  // Sync high legibility class to html root
  useEffect(() => {
    const root = document.documentElement;
    if (isHighLegibility) {
      root.classList.add('high-legibility');
    } else {
      root.classList.remove('high-legibility');
    }
    try {
      localStorage.setItem('neonova_high_legibility', String(isHighLegibility));
    } catch {}
  }, [isHighLegibility]);

  // Global Keyboard Shortcuts (Ctrl+K for search, Escape for closing modals)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K or Cmd+K: Open Search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      // Escape: Close active modals
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsScannerOpen(false);
        setIsWidgetsHubOpen(false);
        setIsARModalOpen(false);
        setIsDrawingCanvasOpen(false);
        setIsProfileModalOpen(false);
        setIsTrustFooterOpen(false);
        setIsPremiumLockOpen(false);
        setIsPaymentCheckoutOpen(false);
        setIsMobileDrawerOpen(false);
        setIsHelpGuideOpen(false);
        setIsAdminPortalOpen(false);
        setHelpMeUnderstandData(prev => ({ ...prev, isOpen: false }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Native Android Widget Deep Links & Widget Data Sync
  useEffect(() => {
    if (!isNativeAndroidPlatform()) return;

    const applyDeepLink = (rawRoute: string) => {
      const route = rawRoute.trim().toLowerCase();
      switch (route) {
        case 'homework':
          setActiveTab('homework');
          break;
        case 'jarvis':
        case 'ai_tutor':
          setActiveTab('ai_tutor');
          break;
        case 'quiz':
          setActiveTab('quiz');
          break;
        case 'classic_hub':
        case 'library':
          setActiveTab('library');
          break;
        case 'neovision':
        case 'ar_lab':
          setActiveTab('ar_lab');
          break;
        case 'alerts':
        case 'reminders':
          setActiveTab('alerts');
          break;
        case 'neoplanner':
        case 'planner':
          setActiveTab('neoplanner');
          break;
        case 'daily_challenge':
        case 'practice':
          setActiveTab('practice');
          break;
        case 'plans':
          setActiveTab('plans');
          break;
        case 'settings':
          setActiveTab('settings');
          break;
        case 'human_body':
          setActiveTab('human_body');
          break;
        default:
          setActiveTab('home');
          break;
      }
    };

    consumePendingDeepLink().then(route => {
      if (route) applyDeepLink(route);
    }).catch(() => {});

    const unsubscribe = subscribeNativeDeepLinks(applyDeepLink);

    syncNativeWidgets({
      dailyGoal: currentGrade ? `${currentGrade}: Complete 3 Study Tasks` : 'Complete 3 Study Tasks',
      reminderTitle: studentName ? `${studentName}'s Study Session` : 'Daily Study Session',
      reminderTime: '18:00',
      reminderSubtitle: 'Tap to manage reminders'
    }).catch(() => {});

    return unsubscribe;
  }, [currentGrade, studentName]);

  // Android System Hardware/Gesture Back Button Handling (Google Play Navigation Stability)
  useEffect(() => {
    let handle: { remove: () => Promise<void> } | null = null;
    let isSubscribed = true;

    if (Capacitor.isNativePlatform()) {
      try {
        CapacitorApp.addListener('backButton', () => {
          if (isReportModalOpen) { setIsReportModalOpen(false); return; }
          if (isSearchOpen) { setIsSearchOpen(false); return; }
          if (isScannerOpen) { setIsScannerOpen(false); return; }
          if (isWidgetsHubOpen) { setIsWidgetsHubOpen(false); return; }
          if (isARModalOpen) { setIsARModalOpen(false); return; }
          if (isDrawingCanvasOpen) { setIsDrawingCanvasOpen(false); return; }
          if (isProfileModalOpen) { setIsProfileModalOpen(false); return; }
          if (isTrustFooterOpen) { setIsTrustFooterOpen(false); return; }
          if (isPremiumLockOpen) { setIsPremiumLockOpen(false); return; }
          if (isPaymentCheckoutOpen) { setIsPaymentCheckoutOpen(false); return; }
          if (isAuthModalOpen) { setIsAuthModalOpen(false); return; }
          if (isMobileDrawerOpen) { setIsMobileDrawerOpen(false); return; }
          if (isHelpGuideOpen) { setIsHelpGuideOpen(false); return; }
          if (isAdminPortalOpen) { setIsAdminPortalOpen(false); return; }
          if (isVoiceModalOpen) { setIsVoiceModalOpen(false); return; }
          if (isVoiceSettingsOpen) { setIsVoiceSettingsOpen(false); return; }
          if (helpMeUnderstandData.isOpen) {
            setHelpMeUnderstandData(prev => ({ ...prev, isOpen: false }));
            return;
          }
          if (isPrivacyRoute) { setIsPrivacyRoute(false); return; }
          if (isDeleteAccountRoute) { setIsDeleteAccountRoute(false); return; }
          if (activeTab !== 'home') {
            setActiveTab('home');
            return;
          }
          CapacitorApp.exitApp();
        }).then(h => {
          if (isSubscribed) {
            handle = h;
          } else {
            try {
              if (h && typeof h.remove === 'function') {
                h.remove();
              }
            } catch {}
          }
        }).catch(() => {
          // Inactive listener caught safely
        });
      } catch {
        // Native Capacitor listeners inactive in web browser environment
      }
    }

    return () => {
      isSubscribed = false;
      try {
        if (handle && typeof handle.remove === 'function') {
          handle.remove();
        }
      } catch {}
    };
  }, [
    isReportModalOpen, isSearchOpen, isScannerOpen, isWidgetsHubOpen, isARModalOpen,
    isDrawingCanvasOpen, isProfileModalOpen, isTrustFooterOpen, isPremiumLockOpen,
    isPaymentCheckoutOpen, isAuthModalOpen, isMobileDrawerOpen, isHelpGuideOpen,
    isAdminPortalOpen, isVoiceModalOpen, isVoiceSettingsOpen, helpMeUnderstandData.isOpen,
    isPrivacyRoute, isDeleteAccountRoute, activeTab
  ]);

  const cycleFontScale = () => {
    setFontScale(prev => {
      if (prev === 'standard') return 'large';
      if (prev === 'large') return 'xlarge';
      return 'standard';
    });
  };

  // Native Android AdMob initialization & non-intrusive banner visibility management
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !hasBooted) return;
    const isChatTab =
      activeTab === 'ai_tutor' || (activeTab === 'homework' && homeworkViewMode === 'chat');
    const shouldHideBanner =
      isChatTab ||
      activeTab === 'human_body' ||
      activeTab === 'three_d_lab' ||
      isMobileKeyboardOpen ||
      isScannerOpen ||
      isARModalOpen ||
      isDrawingCanvasOpen ||
      isAuthModalOpen ||
      (!currentUser && !welcomeSignInDismissed && !isVerifyingSession) ||
      isPaymentCheckoutOpen ||
      isPrivacyRoute ||
      isDeleteAccountRoute;

    if (shouldHideBanner) {
      hideAdMobBanner();
    } else {
      initializeAdMob().then((ok) => {
        if (ok) showAdMobBanner();
      });
    }
  }, [
    hasBooted,
    activeTab,
    homeworkViewMode,
    isMobileKeyboardOpen,
    isScannerOpen,
    isARModalOpen,
    isDrawingCanvasOpen,
    isAuthModalOpen,
    currentUser,
    welcomeSignInDismissed,
    isVerifyingSession,
    isPaymentCheckoutOpen,
    isPrivacyRoute,
    isDeleteAccountRoute
  ]);

  // Sync profile and handle PWA URL launch shortcuts on boot
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.studentName) setStudentName(parsed.studentName);
        if (parsed.avatar) setStudentAvatar(parsed.avatar);
        if (parsed.grade) setCurrentGrade(parsed.grade);
        if (parsed.preferredSubjects) setPreferredSubjects(parsed.preferredSubjects);
      }

      // Check URL query parameters for home screen shortcuts
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('action') === 'scan_homework') {
          setIsScannerOpen(true);
        } else if (urlParams.get('modal') === 'widgets') {
          setIsWidgetsHubOpen(true);
        } else if (urlParams.get('ar') === 'true') {
          setIsARModalOpen(true);
        }
      }
    } catch (e) {
      console.warn('Failed to load profile', e);
    }
  }, []);

  // Save notebooks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(NOTEBOOKS_KEY, JSON.stringify(notebooks));
    } catch (e) {
      console.warn('Failed to persist notebooks', e);
    }
  }, [notebooks]);

  // Adjust XP helper
  const adjustXP = (amount: number) => {
    const updated = addAcademicXP(amount);
    setAcademicXP(updated);
  };

  // Unified profile persistence helper: updates React state, localStorage, backend server, and Firestore
  const persistProfileChanges = (updates: {
    studentName?: string;
    grade?: string;
    avatar?: string;
    preferredSubjects?: string[];
  }) => {
    const nextName = (updates.studentName ?? studentName).trim() || studentName;
    const nextGrade = (updates.grade ?? currentGrade).trim() || currentGrade;
    const nextAvatar = sanitizeAvatarValue(updates.avatar ?? studentAvatar);
    const nextSubjects = Array.isArray(updates.preferredSubjects) ? updates.preferredSubjects : preferredSubjects;

    setStudentName(nextName);
    setCurrentGrade(nextGrade);
    setStudentAvatar(nextAvatar);
    setPreferredSubjects(nextSubjects);

    try {
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({
          studentName: nextName,
          grade: nextGrade,
          avatar: nextAvatar,
          preferredSubjects: nextSubjects
        })
      );

      if (currentUser) {
        const updatedUser: AuthenticatedUser = {
          ...currentUser,
          studentName: nextName,
          grade: nextGrade,
          studentAvatar: nextAvatar,
          preferredSubjects: nextSubjects
        };
        setCurrentUser(updatedUser);
        localStorage.setItem('neonova_auth_user', JSON.stringify(updatedUser));
        localStorage.setItem('neonova_installed_profile', JSON.stringify(updatedUser));

        const authToken = localStorage.getItem('neonova_auth_token') || '';
        if (authToken) {
          fetch('/api/auth/update-profile', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
              token: authToken,
              studentName: nextName,
              studentAvatar: nextAvatar,
              grade: nextGrade,
              preferredSubjects: nextSubjects
            })
          })
            .then(async (res) => {
              if (!res.ok) {
                console.warn('Server profile sync failed:', res.status);
              }
            })
            .catch((err) => console.warn('Server profile sync skipped:', err));
        }

        if (auth.currentUser) {
          syncUserProfileToFirestore(auth.currentUser, {
            studentName: nextName,
            grade: nextGrade,
            avatar: nextAvatar,
            preferredSubjects: nextSubjects
          }).catch((err) => console.warn('Firestore profile sync skipped:', err));
        }
      }
    } catch (e) {
      console.warn('Failed to save profile', e);
    }
  };

  const handleGradeChange = (grade: string) => {
    persistProfileChanges({ grade });
  };

  const handleUpdateStudentName = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    persistProfileChanges({ studentName: clean });
  };

  const handleTogglePreferredSubject = (subName: string) => {
    const next = preferredSubjects.includes(subName)
      ? preferredSubjects.filter((s) => s !== subName)
      : [...preferredSubjects, subName];
    persistProfileChanges({ preferredSubjects: next });
  };

  // Profile save handler
  const handleSaveProfile = (name: string, grade: string, avatar: string, subjects: string[]) => {
    persistProfileChanges({
      studentName: name,
      grade,
      avatar,
      preferredSubjects: subjects
    });
    setIsProfileModalOpen(false);
  };

  // Dark mode toggle
  const handleToggleDarkMode = (dark: boolean) => {
    setIsDarkMode(dark);
    try {
      localStorage.setItem(DARK_MODE_KEY, String(dark));
    } catch {}
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Feature locking trigger
  const handleFeatureLocked = (name: string, tier: PlanTier, desc?: string) => {
    setLockedFeatureInfo({ name, tier, desc });
    setIsPremiumLockOpen(true);
  };

  // Notebook operations
  const handleCreateNotebook = (sub = currentSubject, gr = currentGrade) => {
    const newNb: Notebook = {
      id: `nb-${Date.now()}`,
      title: `${sub} Session`,
      subject: sub,
      grade: gr,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };
    setNotebooks(prev => [newNb, ...prev]);
    setActiveNotebookId(newNb.id);
  };

  const handleDeleteNotebook = (id: string) => {
    if (notebooks.length <= 1) return;
    setNotebooks(prev => prev.filter(n => n.id !== id));
    if (activeNotebookId === id) {
      const remaining = notebooks.filter(n => n.id !== id);
      setActiveNotebookId(remaining[0]?.id || '');
    }
  };

  // Homework message send handler
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = inputMessage.trim();
    if ((!query && !attachedImage) || isChatLoading) return;

    let targetNb = notebooks.find(n => n.id === activeNotebookId) || notebooks[0];
    let createdNotebook = false;
    if (!targetNb) {
      targetNb = {
        id: `nb-${Date.now()}`,
        title: `${currentSubject} Session`,
        subject: currentSubject,
        grade: currentGrade,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: []
      };
      createdNotebook = true;
    }

    const targetNbId = targetNb.id;
    const priorMessages = targetNb.messages || [];

    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: query || 'Analyze attached homework problem sheet',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      image: attachedImage ? { mimeType: attachedImage.mimeType, data: attachedImage.data } : undefined
    };

    const updatedMessages = [...priorMessages, userMsg];
    if (createdNotebook) {
      const nbWithMsg = { ...targetNb, messages: updatedMessages };
      setNotebooks(prev => [nbWithMsg, ...prev]);
      setActiveNotebookId(targetNbId);
    } else {
      setNotebooks(prev =>
        prev.map(nb => (nb.id === targetNbId ? { ...nb, messages: updatedMessages } : nb))
      );
    }

    const sendingImage = attachedImage;
    setInputMessage('');
    setAttachedImage(null);
    setIsChatLoading(true);
    setApiError(null);

    const abortController = new AbortController();
    const abortTimeout = setTimeout(() => abortController.abort(), 45000);

    try {
      const historyPayload = priorMessages.slice(-8).map(m => ({
        role: m.role === 'model' ? 'model' : 'user',
        content: m.content
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          message: query || 'Please solve and explain the homework problem in the attached image with clear steps.',
          subject: targetNb.subject || currentSubject,
          grade: targetNb.grade || currentGrade,
          history: historyPayload,
          image: sendingImage
        })
      });
      clearTimeout(abortTimeout);

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.reply) {
        throw new Error(data?.error || `Unable to generate answer (status ${res.status})`);
      }

      const reply = data.reply;

      const modelMsg: Message = {
        id: `msg-${Date.now() + 1}`,
        role: 'model',
        content: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setNotebooks(prev =>
        prev.map(nb =>
          nb.id === targetNbId ? { ...nb, messages: [...updatedMessages, modelMsg] } : nb
        )
      );

      adjustXP(15);
      addCompletedAssignment({
        title: query.slice(0, 32) || 'Homework Problem',
        subject: targetNb.subject || currentSubject,
        grade: targetNb.grade || currentGrade,
        type: 'homework_question',
        scorePercentage: 100,
        totalItems: 1,
        correctItems: 1,
        status: 'mastered',
        topic: targetNb.subject || currentSubject,
        xpAwarded: 15
      });
    } catch (err: any) {
      clearTimeout(abortTimeout);
      console.error('Chat error:', err);
      const friendlyMsg =
        err?.name === 'AbortError'
          ? 'NeoNova took too long to respond. Please try asking again.'
          : (err?.message || 'Unable to generate answer. Please check your connection and retry.');
      setApiError(friendlyMsg);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Speech Recognition dictation toggle
  const handleToggleDictation = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setApiError('Voice dictation is not supported on this device or browser.');
      return;
    }

    if (isDictating) {
      speechRecognitionRef.current?.stop();
      setIsDictating(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsDictating(true);
      recognition.onend = () => setIsDictating(false);
      recognition.onerror = () => setIsDictating(false);
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((res: any) => res[0].transcript)
          .join('');
        setInputMessage(prev => (prev ? `${prev} ${transcript}` : transcript));
      };

      speechRecognitionRef.current = recognition;
      recognition.start();
    } catch (e) {
      console.warn('Dictation failed', e);
      setIsDictating(false);
    }
  };

  // Text-To-Speech speech synthesis
  const handleToggleSpeak = (id: string, text: string) => {
    if (!('speechSynthesis' in window)) return;

    if (currentNarratingId === id) {
      window.speechSynthesis.cancel();
      setCurrentNarratingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = stripAllSymbolsForPlaintext(text).slice(0, 800);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.05;
    utterance.onend = () => setCurrentNarratingId(null);
    utterance.onerror = () => setCurrentNarratingId(null);
    setCurrentNarratingId(id);
    window.speechSynthesis.speak(utterance);
  };

  // Scanner image capture handler
  const handleCaptureScannerImage = (base64Data: string, mimeType: string) => {
    setAttachedImage({ data: base64Data, mimeType });
    setIsScannerOpen(false);
    setActiveTab('homework');
  };

  // Subscription updated handler (persists Pro or Plus mode for month or year)
  const handleSubscriptionUpdated = (newState: VerifiedSubscriptionState) => {
    saveLocalSubscription(newState);
    setSubscriptionState(newState);
    setIsPaymentCheckoutOpen(false);

    // Synchronize to active student user account
    if (currentUser) {
      const updatedUser: AuthenticatedUser = {
        ...currentUser,
        planTier: newState.tier,
        billingCycle: newState.billingCycle || 'monthly',
        subscriptionExpires: newState.expiryTime,
        subscriptionStatus: 'active'
      };
      setCurrentUser(updatedUser);
      localStorage.setItem('neonova_auth_user', JSON.stringify(updatedUser));
      localStorage.setItem('neonova_installed_profile', JSON.stringify(updatedUser));

      // Asynchronously persist to server
      const token = localStorage.getItem('neonova_auth_token');
      fetch('/api/user/save-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          email: currentUser.email,
          token,
          planTier: newState.tier,
          billingCycle: newState.billingCycle || 'monthly'
        })
      }).catch(() => {});
    }
  };

  // Boot splash complete
  const handleBootComplete = () => {
    sessionStorage.setItem('neonova_has_booted', 'true');
    setHasBooted(true);
  };

  // If initial boot splash is active
  if (!hasBooted) {
    return <SplashScreen onBootComplete={handleBootComplete} />;
  }

  // Standalone full-page views: Privacy Policy & Delete Account
  if (isPrivacyRoute) {
    return (
      <PrivacyPolicyPage
        onBackToApp={() => {
          window.history.pushState({}, '', '/');
          window.location.hash = '';
          setIsPrivacyRoute(false);
        }}
        onOpenDeleteAccount={() => {
          window.history.pushState({}, '', '/delete-account');
          setIsPrivacyRoute(false);
          setIsDeleteAccountRoute(true);
        }}
      />
    );
  }

  if (isDeleteAccountRoute) {
    return (
      <DeleteAccountPage
        onBackToApp={() => {
          window.history.pushState({}, '', '/');
          window.location.hash = '';
          setIsDeleteAccountRoute(false);
        }}
        onOpenPrivacyPolicy={() => {
          window.history.pushState({}, '', '/privacy-policy');
          setIsDeleteAccountRoute(false);
          setIsPrivacyRoute(true);
        }}
        onAccountDeleted={() => {
          setCurrentUser(null);
          setSubscriptionState({ tier: 'starter', status: 'none' });
          setStudentName('Alex');
        }}
      />
    );
  }

  const isMobileChatMode =
    activeTab === 'ai_tutor' || (activeTab === 'homework' && homeworkViewMode === 'chat');

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-800 flex font-sans antialiased ${isDarkMode ? 'dark' : ''}`}>
      {/* Sidebar Navigation */}
      <EduSidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo(0, 0);
        }}
        onOpenPrivacyPolicy={() => setIsTrustFooterOpen(true)}
        academicXP={academicXP}
        currentGrade={currentGrade}
        currentTier={currentTier}
        onOpenHelpGuide={() => setIsHelpGuideOpen(true)}
        isGuest={!currentUser}
        onOpenLogin={() => handleOpenLogin()}
        onOpenWidgets={() => setIsWidgetsHubOpen(true)}
        onNewChat={handleStartNewChat}
        onOpenChatHistory={handleOpenChatHistory}
        onOpenSupport={handleOpenSupport}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 ${
          isMobileChatMode ? 'h-[100dvh] md:h-auto md:min-h-screen' : 'min-h-screen'
        } ${isMobileKeyboardOpen ? 'pb-0' : 'pb-16'} md:pb-6`}
      >
        {/* Top Header */}
        <EduHeader
          currentGrade={currentGrade}
          onGradeChange={handleGradeChange}
          currentSubject={currentSubject}
          onSubjectChange={setCurrentSubject}
          curriculumBoard={curriculumBoard}
          onCurriculumBoardChange={handleCurriculumBoardChange}
          onOpenVoiceTutor={() => setIsVoiceModalOpen(true)}
          onOpenVoiceSettings={() => setIsVoiceSettingsOpen(true)}
          onOpenAllFeatures={() => setActiveTab('study_tools')}
          studentName={studentName}
          studentAvatar={studentAvatar}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenProfile={() => setActiveTab('profile')}
          onOpenScanner={() => setIsScannerOpen(true)}
          onOpenWidgets={() => setIsWidgetsHubOpen(true)}
          onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
          academicXP={academicXP}
          currentTier={currentTier}
          onOpenPlans={() => setActiveTab('plans')}
          fontScale={fontScale}
          onCycleFontScale={cycleFontScale}
          onOpenHelpGuide={() => setIsHelpGuideOpen(true)}
          onLogout={handleLogout}
          isGuest={!currentUser}
          onOpenLogin={() => handleOpenLogin()}
          onNewChat={handleStartNewChat}
          onOpenChatHistory={handleOpenChatHistory}
          onOpenSupport={handleOpenSupport}
          compactMobile={isMobileKeyboardOpen}
        />

        {/* Tab View Router */}
        <main
          className={
            isMobileChatMode
              ? 'flex-1 min-h-0 flex flex-col px-1.5 py-1.5 sm:px-6 sm:py-4 max-w-7xl mx-auto w-full'
              : 'flex-1 px-3 sm:px-6 py-4 overflow-y-auto max-w-7xl mx-auto w-full'
          }
        >
          {activeTab === 'home' && (
            <HomePage
              studentName={studentName}
              currentGrade={currentGrade}
              onNavigateTab={setActiveTab}
              onAskQuestion={(initialQ) => {
                if (initialQ) setInputMessage(initialQ);
                setActiveTab('homework');
              }}
              onOpenScanner={() => setIsScannerOpen(true)}
              onStartVoice={() => {
                setActiveTab('homework');
                setTimeout(() => handleToggleDictation(), 200);
              }}
              onSelectSubjectChapter={(sub, chTitle) => {
                setCurrentSubject(sub);
                setActiveTab('subjects');
              }}
              onOpenStudyTool={(toolId) => {
                if (toolId === 'drawing') setIsDrawingCanvasOpen(true);
                else if (toolId === 'quiz') setActiveTab('quiz');
                else if (toolId === 'memory') setActiveTab('memory');
                else if (toolId === 'notes') setActiveTab('notes');
                else if (toolId === 'career') setActiveTab('career');
                else if (toolId === 'alerts') setActiveTab('alerts');
                else if (toolId === 'neoplanner') setActiveTab('neoplanner');
                else if (toolId === 'three_d_lab' || toolId === 'human_body') setActiveTab('human_body');
                else if (toolId === 'animation_lab') setActiveTab('animation_lab');
                else setActiveTab(toolId as EduTab);
              }}
              currentTier={currentTier}
              onFeatureLocked={handleFeatureLocked}
              onOpenPlans={() => setActiveTab('plans')}
              onOpenWidgets={() => setIsWidgetsHubOpen(true)}
              onOpenARLab={() => setIsARModalOpen(true)}
            />
          )}

          {activeTab === 'subjects' && (
            <SubjectsPage
              currentGrade={currentGrade}
              onAskAIWithContext={(sub, topic) => {
                setCurrentSubject(sub);
                setInputMessage(`Explain the core principles of ${topic} in ${sub} with examples.`);
                setActiveTab('homework');
              }}
              onLaunchPracticeQuiz={(sub, topic) => {
                setQuizContext({ subject: sub, topic });
                setActiveTab('quiz');
              }}
              onOpenNotes={(sub) => {
                setCurrentSubject(sub);
                setActiveTab('notes');
              }}
              onLaunchStageSystem={(sub, topic) => {
                setStageContext({ subject: sub, topic });
                setActiveTab('stages');
              }}
            />
          )}

          {activeTab === 'stages' && (
            <StageSystemMain
              currentGrade={currentGrade}
              onGradeChange={handleGradeChange}
              initialSubject={stageContext?.subject || currentSubject}
              initialTopic={stageContext?.topic}
              academicXP={academicXP}
              adjustXP={adjustXP}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'mission7' && (
            <Mission7EventHub
              studentName={studentName}
              currentGrade={currentGrade}
              curriculumBoard={curriculumBoard}
              academicXP={academicXP}
              adjustXP={adjustXP}
              onNavigateTab={setActiveTab}
              onOpenScanner={() => setIsScannerOpen(true)}
            />
          )}

          {activeTab === 'homework' && (
            homeworkViewMode === 'chat' ? (
              <HomeworkHelperView
                notebooks={notebooks}
                activeNotebookId={activeNotebookId}
                onSelectNotebook={(id) => setActiveNotebookId(id)}
                onCreateNotebook={handleCreateNotebook}
                onDeleteNotebook={handleDeleteNotebook}
                inputMessage={inputMessage}
                setInputMessage={setInputMessage}
                attachedImage={attachedImage}
                setAttachedImage={setAttachedImage}
                isLoading={isChatLoading}
                apiError={apiError}
                onSendMessage={handleSendMessage}
                onOpenScanner={() => setIsScannerOpen(true)}
                isDictating={isDictating}
                onToggleDictation={handleToggleDictation}
                currentNarratingId={currentNarratingId}
                onToggleSpeak={handleToggleSpeak}
                bypassTeacherDetector={bypassTeacherDetector}
                setBypassTeacherDetector={setBypassTeacherDetector}
                onOpenHelpMeUnderstand={(q, a, s, g) =>
                  setHelpMeUnderstandData({
                    isOpen: true,
                    question: q,
                    answer: a,
                    subject: s || currentSubject,
                    grade: g || currentGrade
                  })
                }
                currentGrade={currentGrade}
                currentSubject={currentSubject}
                onOpenVoice={() => setIsVoiceModalOpen(true)}
                onSwitchToDeepSolver={() => setHomeworkViewMode('solver')}
              />
            ) : (
              <AIHomeworkSolverView
                currentSubject={currentSubject}
                currentGrade={currentGrade}
                curriculumBoard={curriculumBoard}
                userId={currentUser?.id || 'student-1'}
                onOpenVoice={() => setIsVoiceModalOpen(true)}
                onSwitchToChat={() => setHomeworkViewMode('chat')}
                onOpenScanner={() => setIsScannerOpen(true)}
                initialImage={attachedImage}
                onClearInitialImage={() => setAttachedImage(null)}
              />
            )
          )}

          {activeTab === 'practice' && (
            <AdaptivePracticeView
              currentSubject={currentSubject}
              currentGrade={currentGrade}
              curriculumBoard={curriculumBoard}
              userId={currentUser?.id || 'student-1'}
            />
          )}

          {activeTab === 'mistakes' && (
            <MistakesDashboard
              userId={currentUser?.id || 'student-1'}
              onNavigateToPractice={() => setActiveTab('practice')}
            />
          )}

          {activeTab === 'ai_tutor' && (
            <NeoNovaAITutorTab
              initialOpenHistory={aiTutorOpenHistory}
              newChatTrigger={aiTutorNewChatTrigger}
              initialSubject={currentSubject}
              initialGrade={currentGrade}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'study_tools' && (
            <StudyToolsPage
              onNavigateTab={setActiveTab}
              onOpenScanner={() => setIsScannerOpen(true)}
              onOpenVoice={() => setIsVoiceModalOpen(true)}
              onLaunchTool={(toolId) => {
                if (toolId === 'drawing') setIsDrawingCanvasOpen(true);
                else if (toolId === 'quiz') setActiveTab('quiz');
                else if (toolId === 'memory') setActiveTab('memory');
                else if (toolId === 'notes') setActiveTab('notes');
                else if (toolId === 'career') setActiveTab('career');
                else if (toolId === 'alerts') setActiveTab('alerts');
                else if (toolId === 'neoplanner') setActiveTab('neoplanner');
                else if (toolId === 'homework_chat') {
                  setHomeworkViewMode('chat');
                  setActiveTab('homework');
                }
                else if (toolId === 'deep_solver') {
                  setHomeworkViewMode('solver');
                  setActiveTab('homework');
                }
                else if (toolId === 'three_d_lab' || toolId === 'human_body') setActiveTab('human_body');
                else if (toolId === 'animation_lab') setActiveTab('animation_lab');
                else setActiveTab(toolId as EduTab);
              }}
              currentTier={currentTier}
              onFeatureLocked={handleFeatureLocked}
              onOpenWidgets={() => setIsWidgetsHubOpen(true)}
              onOpenARLab={() => setIsARModalOpen(true)}
            />
          )}

          {activeTab === 'library' && (
            <ClassicsLibrary
              onImportClassicBook={(title, author) => {
                handleCreateNotebook(currentSubject, currentGrade);
                setInputMessage(`Analyze the literary themes and structure of "${title}" by ${author}.`);
                setActiveTab('homework');
              }}
              adjustXP={adjustXP}
              currentGrade={currentGrade}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressTracker
              onNavigateToQuiz={(sub) => {
                if (sub) setCurrentSubject(sub);
                setActiveTab('quiz');
              }}
              onNavigateToChat={(query) => {
                if (query) setInputMessage(query);
                setActiveTab('homework');
              }}
              adjustXP={adjustXP}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              currentGrade={currentGrade}
              onGradeChange={handleGradeChange}
              preferredSubjects={preferredSubjects}
              onToggleSubject={handleTogglePreferredSubject}
              studentName={studentName}
              onUpdateName={handleUpdateStudentName}
              onOpenPrivacyPolicy={() => setIsPrivacyRoute(true)}
              onOpenDeleteAccount={() => setIsDeleteAccountRoute(true)}
              isDarkMode={isDarkMode}
              onToggleDarkMode={handleToggleDarkMode}
              currentTier={currentTier}
              onNavigateToPlans={() => setActiveTab('plans')}
              fontScale={fontScale}
              onChangeFontScale={setFontScale}
              isHighLegibility={isHighLegibility}
              onToggleHighLegibility={() => setIsHighLegibility(prev => !prev)}
              onOpenAdminPortal={() => setIsAdminPortalOpen(true)}
              subscriptionState={subscriptionState}
              onUpdateSubscription={handleSubscriptionUpdated}
              currentUser={currentUser || undefined}
              onLogout={handleLogout}
              onReplaySplash={() => setHasBooted(false)}
              isGuest={!currentUser}
              onOpenLogin={() => handleOpenLogin()}
              onOpenSupport={handleOpenSupport}
            />
          )}

          {activeTab === 'plans' && (
            <PlansPage
              currentTier={currentTier}
              subscriptionState={subscriptionState}
              onSubscriptionUpdated={handleSubscriptionUpdated}
              isGuest={!currentUser}
              onSelectPlan={handleSelectPlan}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              studentName={studentName}
              studentAvatar={studentAvatar}
              currentGrade={currentGrade}
              preferredSubjects={preferredSubjects}
              academicXP={academicXP}
              username={currentUser?.username}
              userEmail={currentUser?.email}
              isEmailVerified={currentUser?.isEmailVerified}
              currentTier={currentTier}
              subscriptionState={subscriptionState}
              onLogout={handleLogout}
              onOpenSettings={() => setActiveTab('settings')}
              onOpenPrivacyPolicy={() => setIsTrustFooterOpen(true)}
              isGuest={!currentUser}
              onOpenLogin={() => handleOpenLogin()}
            />
          )}

          {activeTab === 'quiz' && (
            <PracticeQuiz
              adjustXP={adjustXP}
              initialSubject={quizContext?.subject || currentSubject}
              initialTopic={quizContext?.topic}
            />
          )}

          {activeTab === 'memory' && (
            <MemoryBooster
              notebooks={notebooks}
              activeNotebookId={activeNotebookId}
              adjustXP={adjustXP}
            />
          )}

          {activeTab === 'notes' && <NotesSummarizer adjustXP={adjustXP} />}

          {activeTab === 'career' && <FutureCareerMatch />}

          {activeTab === 'ar_lab' && (
            <ThreeDScienceLabView
              currentGrade={currentGrade}
              onNavigateTab={(tab) => {
                setActiveTab(tab as EduTab);
                window.scrollTo(0, 0);
              }}
              currentTier={currentTier}
              onOpenPlans={() => setActiveTab('plans')}
            />
          )}

          {(activeTab === 'human_body' || activeTab === 'three_d_lab') && (
            <Suspense
              fallback={
                <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 p-6 min-h-[420px]">
                  <div className="w-9 h-9 rounded-full border-2 border-slate-200 border-t-cyan-600 animate-spin mb-3" />
                  <p className="text-xs font-semibold text-slate-600">Loading NeoNova Human Body Explorer...</p>
                </div>
              }
            >
              <HumanBodyExplorerView
                currentGrade={currentGrade}
                onGradeChange={handleGradeChange}
                adjustXP={adjustXP}
                onNavigateTab={setActiveTab}
              />
            </Suspense>
          )}

          {activeTab === 'animation_lab' && <FormulaRoom />}

          {activeTab === 'alerts' && (
            <StudyAlertsPage
              onBackToTools={() => setActiveTab('study_tools')}
              onNavigateTab={setActiveTab}
              currentGrade={currentGrade}
              academicXP={academicXP}
            />
          )}

          {activeTab === 'neoplanner' && (
            <Suspense
              fallback={
                <div className="max-w-7xl mx-auto px-6 py-16 text-center text-sm text-slate-500">
                  Loading NeoPlanner...
                </div>
              }
            >
              <NeoPlannerView
                currentGrade={currentGrade}
                userId={currentUser?.id || null}
              />
            </Suspense>
          )}
        </main>
      </div>

      {/* Bottom Mobile Navigation Bar */}
      <EduMobileNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo(0, 0);
        }}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onNewChat={handleStartNewChat}
        onOpenChatHistory={handleOpenChatHistory}
        hidden={isMobileKeyboardOpen}
      />

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          setIsSearchOpen(false);
        }}
        onAskQuestion={(q) => {
          setInputMessage(q);
          setActiveTab('homework');
          setIsSearchOpen(false);
        }}
        onLaunchTool={(toolId) => {
          if (toolId === 'drawing') setIsDrawingCanvasOpen(true);
          else if (toolId === 'quiz') setActiveTab('quiz');
          else if (toolId === 'memory') setActiveTab('memory');
          else if (toolId === 'notes') setActiveTab('notes');
          else if (toolId === 'career') setActiveTab('career');
          else if (toolId === 'neoplanner') setActiveTab('neoplanner');
          else if (toolId === 'three_d_lab' || toolId === 'human_body') setActiveTab('human_body');
          else setActiveTab(toolId as EduTab);
          setIsSearchOpen(false);
        }}
        currentGrade={currentGrade}
      />

      {/* Optic Homework Scanner Camera Modal */}
      {isScannerOpen && (
        <OpticHomeworkScanner
          onCaptureImage={handleCaptureScannerImage}
          onClose={() => setIsScannerOpen(false)}
          currentSubject={currentSubject}
          currentGrade={currentGrade}
          curriculumBoard={curriculumBoard}
        />
      )}

      {/* Phone Home Screen Interactive Widgets & Study Reminders Hub */}
      <HomeScreenWidgetsHub
        isOpen={isWidgetsHubOpen}
        onClose={() => setIsWidgetsHubOpen(false)}
        onLaunchScanner={() => setIsScannerOpen(true)}
        onLaunchARLab={() => {
          setActiveTab('ar_lab');
        }}
        onNavigateTab={(tab) => setActiveTab(tab)}
        studentName={currentUser?.studentName || studentName}
        currentGrade={currentGrade}
      />

      {/* AR View Mode (Project 3D Anatomical & Scientific Models into Real World) */}
      {isARModalOpen && (
        <ARViewMode
          initialModelType="anatomy"
          initialAnatomyModelId="heart"
          onClose={() => setIsARModalOpen(false)}
          onSwitchToStudio={() => {
            setIsARModalOpen(false);
            setActiveTab('human_body');
          }}
        />
      )}

      {/* Concept Explainer "Help Me Understand" Modal */}
      {helpMeUnderstandData.isOpen && (
        <HelpMeUnderstandModal
          isOpen={helpMeUnderstandData.isOpen}
          onClose={() =>
            setHelpMeUnderstandData(prev => ({ ...prev, isOpen: false }))
          }
          question={helpMeUnderstandData.question}
          answer={helpMeUnderstandData.answer}
          initialSubject={helpMeUnderstandData.subject}
          initialGrade={helpMeUnderstandData.grade}
          adjustXP={adjustXP}
        />
      )}

      {/* Interactive Mathematical Blackboard / Drawing Canvas */}
      <DrawingCanvas
        isActive={isDrawingCanvasOpen}
        onClose={() => setIsDrawingCanvasOpen(false)}
      />

      {/* Student Profile Customizer Modal */}
      {isProfileModalOpen && (
        <UserProfileModal
          currentProfile={{
            studentName,
            grade: currentGrade,
            avatar: studentAvatar,
            preferredSubjects
          }}
          onSave={handleSaveProfile}
          onClose={() => setIsProfileModalOpen(false)}
        />
      )}

      {/* Educational Trust & COPPA Safety Footer Modal */}
      <TrustFooterModal
        isOpen={isTrustFooterOpen}
        onClose={() => setIsTrustFooterOpen(false)}
      />

      {/* Premium Feature Lock Modal */}
      <PremiumLockModal
        isOpen={isPremiumLockOpen}
        onClose={() => setIsPremiumLockOpen(false)}
        requiredTier={lockedFeatureInfo.tier}
        featureName={lockedFeatureInfo.name}
        featureDescription={lockedFeatureInfo.desc}
        onViewPlans={() => {
          setIsPremiumLockOpen(false);
          setActiveTab('plans');
        }}
        onUpgradeNow={(tier) => {
          setIsPremiumLockOpen(false);
          handleSelectPlan(tier, 'monthly');
        }}
      />

      {/* Razorpay Standard Payment Checkout Modal (Web only — never rendered in Android APK) */}
      <PaymentCheckoutModal
        isOpen={isPaymentCheckoutOpen && !isNativeAndroid}
        onClose={() => setIsPaymentCheckoutOpen(false)}
        targetTier={checkoutTargetTier}
        initialBillingCycle={checkoutBillingCycle}
        onPaymentSuccess={handleSubscriptionUpdated}
        studentName={currentUser?.studentName || studentName}
        studentEmail={currentUser?.email || ''}
      />

      {/* Mobile & Tablet Full Slide-out Drawer */}
      <MobileDrawerNav
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo(0, 0);
        }}
        currentGrade={currentGrade}
        onGradeChange={handleGradeChange}
        academicXP={academicXP}
        currentTier={currentTier}
        studentName={studentName}
        studentAvatar={studentAvatar}
        fontScale={fontScale}
        onCycleFontScale={cycleFontScale}
        onOpenPrivacyPolicy={() => setIsTrustFooterOpen(true)}
        username={currentUser?.username}
        onLogout={handleLogout}
        isGuest={!currentUser}
        onOpenLogin={() => handleOpenLogin()}
        onOpenWidgets={() => setIsWidgetsHubOpen(true)}
        onNewChat={handleStartNewChat}
        onOpenChatHistory={handleOpenChatHistory}
        onOpenVoiceTutor={() => setIsVoiceModalOpen(true)}
        onOpenHelpGuide={() => setIsHelpGuideOpen(true)}
        onOpenSupport={handleOpenSupport}
      />

      {/* How to Use & Accessibility Help Modal */}
      <AccessibilityHelpModal
        isOpen={isHelpGuideOpen}
        onClose={() => setIsHelpGuideOpen(false)}
        fontScale={fontScale}
        onCycleFontScale={cycleFontScale}
        isHighLegibility={isHighLegibility}
        onToggleHighLegibility={() => setIsHighLegibility(prev => !prev)}
        onOpenSupport={handleOpenSupport}
      />

      {/* Real-Time Natural Voice AI Tutor Modal */}
      <RealtimeVoiceModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        currentSubject={currentSubject}
        currentGrade={currentGrade}
        curriculumBoard={curriculumBoard}
      />

      {/* Natural Human Voice Configuration & Language Selection Modal */}
      <NaturalVoiceSettingsModal
        isOpen={isVoiceSettingsOpen}
        onClose={() => setIsVoiceSettingsOpen(false)}
      />

      {/* Administrator Ledger & Verification Portal (Naisarg Ramdatti) */}
      <AdminPaymentPortalModal
        isOpen={isAdminPortalOpen}
        onClose={() => setIsAdminPortalOpen(false)}
      />

      {/* Auth Modal (Guest Login / Signup / Subscription Checkout Gate) */}
      {isAuthModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-[#102421]/68 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Sign In or Create Account"
        >
          <div className="relative w-full max-w-[1140px] min-h-[100dvh] md:min-h-0 md:max-h-[94vh] bg-[#edf2ec] md:rounded-3xl md:shadow-2xl md:border md:border-[#c6d6cd] overflow-x-hidden md:overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
            <NeoNovaAuthScreen
              onAuthSuccess={handleAuthSuccess}
              onClose={() => {
                setIsAuthModalOpen(false);
                setPendingCheckout(null);
                setAuthPromptMessage(undefined);
              }}
              promptMessage={authPromptMessage}
              targetPlanContext={pendingCheckout || undefined}
            />
          </div>
        </div>
      )}

      {/* First-Time Guest Sign-In Prompt */}
      <WelcomeSignInPrompt
        isOpen={
          hasBooted &&
          !isVerifyingSession &&
          !currentUser &&
          !welcomeSignInDismissed &&
          !isAuthModalOpen &&
          !isPrivacyRoute &&
          !isDeleteAccountRoute
        }
        onSignIn={() => {
          setWelcomeSignInDismissed(true);
          try {
            localStorage.setItem('neonova_welcome_signin_dismissed', 'true');
          } catch {}
          handleOpenLogin('Sign in to safely back up your progress and access NeoNova from any device.');
        }}
        onContinueAsGuest={() => {
          setWelcomeSignInDismissed(true);
          try {
            localStorage.setItem('neonova_welcome_signin_dismissed', 'true');
          } catch {}
        }}
      />

      {/* Google Play Content Safety & UGC Reporting Modal */}
      <ReportContentModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        itemDetails={reportItemDetails}
      />
    </div>
  );
}
