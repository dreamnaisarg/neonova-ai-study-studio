import React, { useState, useEffect } from 'react';
import { 
  Home, 
  BookOpen, 
  FileText, 
  Bot, 
  Wrench, 
  Library, 
  TrendingUp, 
  Settings, 
  HelpCircle,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  FlaskConical,
  Award,
  Trophy,
  PanelLeftClose,
  PanelLeftOpen,
  Target,
  AlertTriangle,
  User,
  Box,
  LayoutGrid,
  Smartphone,
  Eye,
  Globe,
  Plus,
  Clock,
  MessageSquare,
  MessageCircle,
  Activity,
  Briefcase,
  CalendarClock
} from 'lucide-react';
import { PlanTier, PLANS, isNativeAndroidApp } from '../../lib/billing';
import NeoNovaLogo from '../common/NeoNovaLogo';
import { useTranslation } from '../../lib/i18n';

export type EduTab = 
  | 'home' 
  | 'human_body'
  | 'ar_lab'
  | 'stages'
  | 'mission7'
  | 'subjects' 
  | 'homework'
  | 'practice'
  | 'mistakes'
  | 'progress'
  | 'library' 
  | 'profile'
  | 'ai_tutor' 
  | 'study_tools' 
  | 'settings' 
  | 'help'
  | 'plans'
  | 'quiz'
  | 'memory'
  | 'notes'
  | 'alerts'
  | 'career'
  | 'three_d_lab'
  | 'animation_lab'
  | 'neoplanner';

interface EduSidebarProps {
  activeTab: EduTab;
  onTabChange: (tab: EduTab) => void;
  onOpenPrivacyPolicy?: () => void;
  academicXP?: number;
  currentGrade?: string;
  currentTier?: PlanTier;
  onOpenHelpGuide?: () => void;
  isGuest?: boolean;
  onOpenLogin?: () => void;
  onOpenWidgets?: () => void;
  onNewChat?: () => void;
  onOpenChatHistory?: () => void;
  onOpenSupport?: () => void;
}

const SIDEBAR_COLLAPSE_KEY = 'neonova_sidebar_collapsed';

export default function EduSidebar({
  activeTab,
  onTabChange,
  onOpenPrivacyPolicy,
  academicXP = 0,
  currentGrade = 'Grade 8',
  currentTier = 'starter',
  onOpenHelpGuide,
  isGuest = false,
  onOpenLogin,
  onOpenWidgets,
  onNewChat,
  onOpenChatHistory,
  onOpenSupport
}: EduSidebarProps) {
  const { t, toggleLanguage, isFinnish } = useTranslation();
  const isNativeAndroid = isNativeAndroidApp();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next));
      } catch {}
      return next;
    });
  };

  const handleStartNewChat = () => {
    onTabChange('ai_tutor');
    if (onNewChat) onNewChat();
    window.dispatchEvent(new CustomEvent('neonova_new_chat'));
  };

  const handleViewChatHistory = () => {
    onTabChange('ai_tutor');
    if (onOpenChatHistory) onOpenChatHistory();
    window.dispatchEvent(new CustomEvent('neonova_open_chat_history'));
  };

  const primaryNavItems: { id: EduTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'ai_tutor', label: isFinnish ? 'Tekoäly-tuutori' : 'AI Tutor Chat', icon: Bot },
    { id: 'neoplanner', label: 'NeoPlanner', icon: CalendarClock },
    { id: 'human_body', label: isFinnish ? 'Ihmiskeho 3D' : 'Human Body 3D', icon: Activity },
    { id: 'ar_lab', label: t.threeDLab, icon: FlaskConical },
    { id: 'stages', label: t.stages, icon: Award },
    { id: 'mission7', label: 'Mission 7', icon: Trophy },
    { id: 'study_tools', label: t.tools, icon: LayoutGrid },
    { id: 'subjects', label: t.subjects, icon: BookOpen },
    { id: 'homework', label: t.homework, icon: FileText },
    { id: 'practice', label: isFinnish ? 'Harjoittelu' : 'Practice', icon: Target },
    { id: 'mistakes', label: isFinnish ? 'Virhekatsaus' : 'Mistakes', icon: AlertTriangle },
    { id: 'progress', label: t.progress, icon: TrendingUp },
    { id: 'library', label: isFinnish ? 'Kirjasto' : 'Classic Hub', icon: Library },
    { id: 'career', label: isFinnish ? 'Urapolku' : 'Career Matcher', icon: Briefcase },
    { id: 'profile', label: isFinnish ? 'Profiili' : 'Profile', icon: User },
  ];

  return (
    <aside 
      className={`hidden md:flex flex-col justify-between h-screen sticky top-0 bg-white border-r border-slate-200/80 shrink-0 select-none overflow-y-auto transition-all duration-200 z-20 ${
        isCollapsed ? 'w-18' : 'w-64'
      }`}
      aria-label="Desktop and Tablet Sidebar Navigation"
    >
      {/* Upper Navigation Section */}
      <div className="p-3 space-y-4">
        {/* Brand Kicker / Status & Collapse Toggle */}
        <div className={`p-2 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center ${isCollapsed ? 'flex-col gap-2 justify-center' : 'justify-between'}`}>
          {!isCollapsed ? (
            <div className="flex items-center gap-2 overflow-hidden">
              <NeoNovaLogo size={22} className="shrink-0" />
              <span className="text-xs font-semibold text-slate-800 truncate">Academic Studio</span>
              <span className="text-[10px] font-mono text-indigo-600 font-bold bg-indigo-50 px-1 rounded">{currentGrade}</span>
            </div>
          ) : (
            <NeoNovaLogo size={26} className="shrink-0" />
          )}
          <button
            type="button"
            onClick={toggleCollapse}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar for wider workspace"}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        {/* AI Chat Quick Actions: + New Chat & Chat History */}
        {!isCollapsed ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={handleStartNewChat}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-500 hover:to-violet-600 text-white font-bold text-xs shadow-xs hover:shadow transition-all cursor-pointer group"
              title={isFinnish ? 'Aloita uusi keskustelu' : 'Start a new AI Tutor chat session'}
              aria-label="Start New Chat"
            >
              <Plus size={15} className="group-hover:rotate-90 transition-transform duration-200" />
              <span>{isFinnish ? '+ Uusi keskustelu' : '+ New Chat'}</span>
            </button>
            <button
              type="button"
              onClick={handleViewChatHistory}
              className={`w-full flex items-center justify-between py-1.5 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer border ${
                activeTab === 'ai_tutor'
                  ? 'bg-indigo-50/90 text-indigo-700 border-indigo-200 font-bold'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200/70 hover:border-slate-300'
              }`}
              title={isFinnish ? 'Avaa keskusteluhistoria' : 'View past AI study chats and saved sessions'}
              aria-label="Open Chat History"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Clock size={13} className="text-indigo-600 shrink-0" />
                <span className="truncate">{isFinnish ? 'Keskusteluhistoria' : 'Chat History'}</span>
              </div>
              <span className="text-[9px] font-mono font-bold bg-white/80 border border-slate-200/60 text-slate-500 px-1 rounded shrink-0">
                Saved
              </span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={handleStartNewChat}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs hover:shadow cursor-pointer transition-transform hover:scale-105"
              title={isFinnish ? '+ Uusi keskustelu' : '+ New Chat'}
              aria-label="New Chat"
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              onClick={handleViewChatHistory}
              className="w-10 h-8 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 border border-slate-200 cursor-pointer transition-colors"
              title={isFinnish ? 'Keskusteluhistoria' : 'Chat History'}
              aria-label="Chat History"
            >
              <Clock size={15} />
            </button>
          </div>
        )}

        {/* Primary Navigation Menu */}
        <nav className="space-y-1" aria-label="Main Navigation">
          {!isCollapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Navigation
            </div>
          )}
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                title={item.label}
                className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'} rounded-xl text-xs font-medium transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} min-w-0`}>
                  <Icon size={18} className={isActive ? 'text-indigo-600' : 'text-slate-400'} />
                  {!isCollapsed && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{item.label}</span>
                      {item.id === 'ar_lab' && (
                        <span className="text-[9px] font-extrabold bg-gradient-to-r from-indigo-500 to-violet-600 text-white px-1.5 py-0.2 rounded-full font-mono shadow-2xs">
                          3D
                        </span>
                      )}
                      {item.id === 'study_tools' && (
                        <span className="text-[9px] font-bold bg-indigo-100/90 text-indigo-700 px-1.5 py-0.2 rounded-full font-mono">
                          25+
                        </span>
                      )}
                    </div>
                  )}
                </div>
                {!isCollapsed && isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Settings, Plan & Help */}
      <div className="p-3 border-t border-slate-200/80 space-y-2">
        {/* Subscription Plan Card (Hidden/Unlocked Free on Android APK) */}
        {isNativeAndroid ? (
          !isCollapsed && (
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-[11px]">
              <span className="text-emerald-800 font-semibold">Student Edition</span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-white text-emerald-700 border border-emerald-200">
                FREE • FULL
              </span>
            </div>
          )
        ) : !isCollapsed ? (
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-medium">Plan</span>
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                currentTier === 'pro'
                  ? 'bg-purple-100 text-purple-800'
                  : currentTier === 'plus'
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-slate-200 text-slate-700'
              }`}>
                {PLANS[currentTier]?.badge || 'STARTER'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onTabChange('plans')}
              className={`w-full py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                currentTier === 'starter'
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              <Sparkles size={12} className={currentTier === 'starter' ? 'text-white' : 'text-indigo-600'} />
              <span>{currentTier === 'starter' ? 'Upgrade to Plus' : 'View All Plans'}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onTabChange('plans')}
            title={`Plan: ${PLANS[currentTier]?.badge || 'STARTER'}`}
            className="w-full py-2 flex items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
          >
            <Sparkles size={16} />
          </button>
        )}

        {/* Academic XP Badge */}
        {academicXP > 0 && !isCollapsed && (
          <div className="px-3 py-1.5 rounded-xl bg-indigo-50/50 border border-indigo-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-indigo-700 font-medium">
              <Award size={14} className="text-indigo-600" />
              <span>Study Points</span>
            </div>
            <span className="font-bold text-indigo-800 font-mono">{academicXP} XP</span>
          </div>
        )}

        {/* Guest Login Option */}
        {isGuest && onOpenLogin && (
          <button
            type="button"
            onClick={onOpenLogin}
            className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3'} py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 text-indigo-700 border border-indigo-200/90 transition-all cursor-pointer text-left shadow-2xs`}
            title="Log in or create a NeoNova account"
          >
            <User size={18} className="text-indigo-600 shrink-0" />
            {!isCollapsed && <span>Login / My Account</span>}
          </button>
        )}

        {/* Phone Home Screen Widgets & Alarms */}
        {onOpenWidgets && (
          <button
            type="button"
            onClick={onOpenWidgets}
            className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2 rounded-xl text-xs font-medium text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/60 transition-colors cursor-pointer text-left`}
            title="Phone Home Screen Widgets & Daily Study Alarms"
          >
            <Smartphone size={18} className="text-indigo-600 shrink-0" />
            {!isCollapsed && <span>Phone Widgets & Alarms</span>}
          </button>
        )}

        {/* Bilingual Language Switcher (EN / FI) */}
        <button
          type="button"
          onClick={toggleLanguage}
          title={isFinnish ? 'Vaihda kieleksi englanti (Switch to English)' : 'Vaihda suomeksi (Switch to Finnish)'}
          className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2 rounded-xl text-xs font-medium text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/60 transition-colors cursor-pointer text-left`}
        >
          <Globe size={18} className="text-indigo-600 shrink-0" />
          {!isCollapsed && (
            <div className="flex items-center justify-between flex-1">
              <span>{isFinnish ? 'Kieli: Suomi' : 'Language: English'}</span>
              <span className="text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">
                {isFinnish ? '🇫🇮 FI' : '🇬🇧 EN'}
              </span>
            </div>
          )}
        </button>

        <button
          onClick={() => onTabChange('settings')}
          title="Settings & Preferences"
          className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer text-left ${
            activeTab === 'settings'
              ? 'bg-indigo-50 text-indigo-700 font-bold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Settings size={18} className={activeTab === 'settings' ? 'text-indigo-600' : 'text-slate-400'} />
          {!isCollapsed && <span>{t.settings}</span>}
        </button>

        <button
          onClick={() => {
            if (onOpenHelpGuide) {
              onOpenHelpGuide();
            } else {
              onTabChange('help');
            }
          }}
          title="How to Use & Accessibility Guide"
          className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer text-left ${
            activeTab === 'help'
              ? 'bg-indigo-50 text-indigo-700 font-bold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <HelpCircle size={18} className={activeTab === 'help' ? 'text-indigo-600' : 'text-slate-400'} />
          {!isCollapsed && <span>Help & Shortcuts</span>}
        </button>

        {onOpenSupport && (
          <button
            type="button"
            onClick={onOpenSupport}
            title="Live Support Chat"
            className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2 rounded-xl text-xs font-medium text-slate-700 hover:text-indigo-700 hover:bg-indigo-50/60 transition-colors cursor-pointer text-left`}
          >
            <MessageCircle size={18} className="text-indigo-600 shrink-0" />
            {!isCollapsed && <span>Live Support</span>}
          </button>
        )}
      </div>
    </aside>
  );
}
