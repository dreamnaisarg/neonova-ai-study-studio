import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  BookOpen, 
  Globe, 
  Bot, 
  Volume2, 
  Sun, 
  Moon, 
  Bell, 
  ShieldCheck, 
  Trash2, 
  Check, 
  ExternalLink,
  ChevronRight,
  User,
  Sliders,
  Sparkles,
  LogOut,
  Lock,
  Mail,
  CheckCircle2,
  ShieldAlert,
  MessageCircle
} from 'lucide-react';
import { GRADES, SUBJECTS } from '../../types';
import { PlanTier, PLANS, getPlayStoreSubscriptionUrl, VerifiedSubscriptionState, formatSubscriptionRemaining, isNativeAndroidApp } from '../../lib/billing';

interface SettingsPageProps {
  currentGrade: string;
  onGradeChange: (grade: string) => void;
  preferredSubjects: string[];
  onToggleSubject: (subjectName: string) => void;
  studentName: string;
  onUpdateName: (name: string) => void;
  onOpenPrivacyPolicy: () => void;
  onOpenDeleteAccount: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: (dark: boolean) => void;
  currentTier?: PlanTier;
  onNavigateToPlans?: () => void;
  fontScale?: 'standard' | 'large' | 'xlarge';
  onChangeFontScale?: (scale: 'standard' | 'large' | 'xlarge') => void;
  isHighLegibility?: boolean;
  onToggleHighLegibility?: () => void;
  onOpenAdminPortal?: () => void;
  subscriptionState?: VerifiedSubscriptionState;
  onUpdateSubscription?: (newState: VerifiedSubscriptionState) => void;
  currentUser?: {
    id: string;
    username: string;
    email: string;
    isEmailVerified: boolean;
    planTier?: 'starter' | 'plus' | 'pro';
    billingCycle?: 'monthly' | 'yearly';
    subscriptionExpires?: string;
    subscriptionStatus?: 'active' | 'expired' | 'none';
    createdAt?: string;
  };
  onLogout?: () => void;
  onReplaySplash?: () => void;
  isGuest?: boolean;
  onOpenLogin?: () => void;
  onOpenSupport?: () => void;
}

export default function SettingsPage({
  currentGrade,
  onGradeChange,
  preferredSubjects,
  onToggleSubject,
  studentName,
  onUpdateName,
  onOpenPrivacyPolicy,
  onOpenDeleteAccount,
  isDarkMode,
  onToggleDarkMode,
  currentTier = 'starter',
  onNavigateToPlans,
  fontScale = 'standard',
  onChangeFontScale,
  isHighLegibility = false,
  onToggleHighLegibility,
  onOpenAdminPortal,
  currentUser,
  onLogout,
  subscriptionState,
  onUpdateSubscription,
  onReplaySplash,
  isGuest = false,
  onOpenLogin,
  onOpenSupport
}: SettingsPageProps) {
  const SETTINGS_PREFS_KEY = 'neonova_settings_prefs_v1';
  const loadSavedPref = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(SETTINGS_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed[key] !== undefined) return parsed[key] as T;
      }
    } catch {}
    return fallback;
  };

  const [board, setBoard] = useState(() => loadSavedPref('board', 'CBSE / National Curriculum'));
  const [language, setLanguage] = useState(() => loadSavedPref('language', 'English'));
  const [aiStyle, setAiStyle] = useState(() => loadSavedPref('aiStyle', 'Detailed Step-by-Step'));
  const [explanationLevel, setExplanationLevel] = useState(() => loadSavedPref('explanationLevel', 'Grade-Appropriate'));
  const [voiceEnabled, setVoiceEnabled] = useState(() => loadSavedPref('voiceEnabled', true));
  const [dailyReminders, setDailyReminders] = useState(() => loadSavedPref('dailyReminders', true));
  const [nameInput, setNameInput] = useState(studentName);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const isNativeAndroid = isNativeAndroidApp();

  useEffect(() => {
    if (studentName) setNameInput(studentName);
  }, [studentName]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_PREFS_KEY,
        JSON.stringify({ board, language, aiStyle, explanationLevel, voiceEnabled, dailyReminders })
      );
    } catch {}
  }, [board, language, aiStyle, explanationLevel, voiceEnabled, dailyReminders]);

  const allAvailableSubjects = [
    'Mathematics',
    'General Science',
    'English Literature',
    'Hindi',
    'Gujarati',
    'Social Science & Civics',
    'Physics',
    'Chemistry',
    'Biology',
    'Computer Science',
    'French',
    'Finnish'
  ];

  const handleSaveProfileName = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim()) {
      onUpdateName(nameInput.trim());
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Settings
        </h1>
        <p className="text-xs text-slate-500">
          Manage your academic level, subject preferences, AI tutoring style, and application settings.
        </p>
      </div>

      <div className="space-y-6">
        {/* 1. ACADEMIC SECTION */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <GraduationCap size={18} className="text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Academic Setup
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Grade Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Grade Level
              </label>
              <select
                value={currentGrade}
                onChange={(e) => onGradeChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500">
                Adapts AI explanations and quizzes to your grade difficulty.
              </p>
            </div>

            {/* Curriculum Board */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Board / Curriculum
              </label>
              <select
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="CBSE / National Curriculum">CBSE / National Curriculum</option>
                <option value="ICSE / CISCE">ICSE / CISCE</option>
                <option value="State Board">State Board</option>
                <option value="US Common Core / International">US Common Core / International</option>
              </select>
              <p className="text-[11px] text-slate-500">
                Sets chapter scope and syllabus terminology.
              </p>
            </div>

            {/* Language */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Preferred Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिंदी)</option>
                <option value="Gujarati">Gujarati (ગુજરાતી)</option>
                <option value="French">French (Français)</option>
                <option value="Finnish">Finnish (Suomi)</option>
                <option value="Spanish">Spanish (Español)</option>
              </select>
            </div>
          </div>

          {/* Subjects Management */}
          <div className="space-y-2 pt-2">
            <label className="text-xs font-semibold text-slate-700 block">
              Enrolled Subjects (Select to activate)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {allAvailableSubjects.map((subject) => {
                const isSelected = preferredSubjects.includes(subject);
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => onToggleSubject(subject)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-800 font-medium'
                        : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'
                    }`}>
                      {isSelected && <Check size={11} />}
                    </div>
                    <span className="truncate">{subject}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. AI TUTOR SETTINGS */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Bot size={18} className="text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              AI Tutor Preferences
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                AI Response Style
              </label>
              <select
                value={aiStyle}
                onChange={(e) => setAiStyle(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="Detailed Step-by-Step">Detailed Step-by-Step</option>
                <option value="Concise Summary">Concise Summary</option>
                <option value="Socratic / Concept-First">Socratic / Concept-First</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Voice Narration (Read Aloud)
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setVoiceEnabled(!voiceEnabled)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    voiceEnabled ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  {voiceEnabled ? '🔊 Enabled' : '🔇 Muted'}
                </button>
                <span className="text-[11px] text-slate-500">Reads math solutions out loud</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. ACCESSIBILITY, TEXT SIZE & DISPLAY */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sliders size={18} className="text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Accessibility & Display Controls
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Text Size Scaling
              </label>
              <div className="flex items-center gap-2 pt-1">
                {(['standard', 'large', 'xlarge'] as const).map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => onChangeFontScale?.(scale)}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      fontScale === scale
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {scale === 'standard' ? '100% (Normal)' : scale === 'large' ? '115% (Large)' : '130% (X-Large)'}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Adjust font size across all learning screens and questions.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                High Legibility / Dyslexia Friendly Mode
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onToggleHighLegibility}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    isHighLegibility
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {isHighLegibility ? 'Enabled ✓' : 'Default Font'}
                </button>
                <span className="text-[11px] text-slate-500">Enhanced letter spacing for easier reading</span>
              </div>
            </div>

            {onReplaySplash && (
              <div className="space-y-1.5 sm:col-span-2 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block">
                    NeoNova Splash Presentation
                  </label>
                  <p className="text-[11px] text-slate-500">Preview the modern, educational opening splash screen.</p>
                </div>
                <button
                  type="button"
                  onClick={onReplaySplash}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer shadow-2xs flex items-center justify-center gap-1.5"
                >
                  <span>Play Splash Animation</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* 5. ACCOUNT & DATA SAFETY */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <ShieldCheck size={18} className="text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Student Profile & Trust
            </h2>
          </div>

          {/* NeoNova Plan Information */}
          {isNativeAndroid ? (
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider block">
                    Android App Edition
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Full Student Edition — Included Free on Android
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                  FREE • UNLOCKED
                </span>
              </div>
              <p className="text-xs text-slate-600">
                All AI tutor chat, homework solver tools, 3D science labs, adaptive practice, and classic books are unlocked free of charge inside this Android app.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                    Current Plan
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {PLANS[currentTier]?.name || 'NeoNova Starter'}
                    </h3>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                      currentTier === 'pro'
                        ? 'bg-purple-100 text-purple-800'
                        : currentTier === 'plus'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}>
                      {PLANS[currentTier]?.badge || 'STARTER'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {PLANS[currentTier]?.tagline || 'Essential learning assistance for everyday homework'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0">
                  {currentTier !== 'starter' && (
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold">
                      <CheckCircle2 size={12} className="text-emerald-600" />
                      <span>
                        {formatSubscriptionRemaining(subscriptionState).statusKind === 'lifetime'
                          ? 'Active Unlimited'
                          : `Active ${subscriptionState?.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'}`}
                      </span>
                    </span>
                  )}
                  {currentTier !== 'starter' &&
                    formatSubscriptionRemaining(subscriptionState).statusKind !== 'lifetime' && (
                      <a
                        href={getPlayStoreSubscriptionUrl()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 text-indigo-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <span>Manage Subscription</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  <button
                    type="button"
                    onClick={onNavigateToPlans}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shadow-2xs flex items-center gap-1.5"
                  >
                    <Sparkles size={12} />
                    <span>{currentTier === 'starter' ? 'Upgrade Plan' : 'Change Plan'}</span>
                  </button>
                </div>
              </div>

              {/* Active Subscription Expiry & Auto-Save Duration Badge */}
              {currentTier !== 'starter' && (
                <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-100 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">Subscription Status</span>
                    {formatSubscriptionRemaining(subscriptionState).statusKind === 'lifetime' ? (
                      <p className="text-slate-800 font-semibold text-xs">
                        Unlimited Pro Access • Never expires
                      </p>
                    ) : (
                      <p className="text-slate-800 font-semibold text-xs">
                        {subscriptionState?.billingCycle === 'yearly' ? 'Yearly Access Plan' : 'Monthly Access Plan'}
                        {subscriptionState?.expiryTime && (
                          <span className="text-slate-500 text-[11px] block mt-0.5 font-normal">
                            Active until {new Date(subscriptionState.expiryTime).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <Check size={11} className="text-emerald-700" />
                    <span>Saved to Account</span>
                  </span>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSaveProfileName} className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Student Name"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer shrink-0"
              >
                Update Name
              </button>
            </div>
            {savedSuccess && (
              <p className="text-xs text-emerald-600 font-medium">Profile name updated successfully.</p>
            )}
          </form>

          {/* User Account Section (Guest vs Registered) */}
          {isGuest ? (
            <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50/80 via-indigo-50/70 to-purple-50/80 border border-blue-200/90 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                    <User size={15} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">Student Account</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                        Guest Mode
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      You are using NeoNova without an account. Log in or sign up to link your profile and purchase subscriptions.
                    </p>
                  </div>
                </div>

                {onOpenLogin && (
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 shadow-2xs"
                  >
                    <User size={13} />
                    <span>Login / My Account</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            currentUser && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">Registered Student Account</span>
                    {currentUser.isEmailVerified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 size={11} className="text-emerald-600" />
                        <span>Email Verified</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <span>Unverified</span>
                      </span>
                    )}
                  </div>

                  {onLogout && (
                    <button
                      type="button"
                      onClick={onLogout}
                      className="flex items-center gap-1 px-3 py-1 bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 border border-slate-200 hover:border-rose-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <LogOut size={12} />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200/70">
                    <User size={14} className="text-indigo-600 shrink-0" />
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block">Username</span>
                      <span className="font-semibold text-slate-800">{currentUser.username}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200/70">
                    <Mail size={14} className="text-indigo-600 shrink-0" />
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block">Email</span>
                      <span className="font-medium text-slate-800">{currentUser.email}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
                  <Lock size={12} className="text-emerald-600 shrink-0" />
                  <span>Your account password is securely protected.</span>
                </div>
              </div>
            )
          )}

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenPrivacyPolicy}
              className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
            >
              <span>Official Privacy Policy &amp; COPPA Charter</span>
              <ExternalLink size={12} />
            </button>
            <div className="flex flex-wrap items-center gap-3">
              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="flex items-center gap-1.5 text-xs text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors"
                >
                  <MessageCircle size={13} className="text-indigo-600" />
                  <span>Live Support</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (typeof (window as any).openReportContentModal === 'function') {
                    (window as any).openReportContentModal({ type: 'general_content' });
                  }
                }}
                className="flex items-center gap-1.5 text-xs text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors"
              >
                <ShieldAlert size={13} className="text-amber-600" />
                <span>Safety & Content Report</span>
              </button>
              <button
                type="button"
                onClick={onOpenDeleteAccount}
                className="flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-800 font-medium cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Delete Account</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
