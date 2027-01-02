import React from 'react';
import { 
  X, 
  Home, 
  BookOpen, 
  Award, 
  FileText, 
  Bot, 
  Wrench, 
  Library, 
  TrendingUp, 
  Settings, 
  HelpCircle, 
  Sparkles, 
  ShieldCheck, 
  User, 
  ChevronRight,
  Sun,
  Moon,
  Type,
  LogOut,
  LayoutGrid,
  Target,
  AlertTriangle,
  Box,
  Trophy,
  Smartphone,
  Eye,
  FlaskConical,
  Plus,
  Clock,
  MessageSquare,
  Mic,
  Globe,
  MessageCircle,
  Activity,
  CalendarClock
} from 'lucide-react';
import { EduTab } from './EduSidebar';
import { PlanTier, PLANS, isNativeAndroidApp } from '../../lib/billing';
import { GRADES } from '../../types';
import { useTranslation } from '../../lib/i18n';
import AvatarDisplay from '../common/AvatarDisplay';

interface MobileDrawerNavProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: EduTab;
  onTabChange: (tab: EduTab) => void;
  currentGrade: string;
  onGradeChange: (grade: string) => void;
  academicXP: number;
  currentTier: PlanTier;
  studentName: string;
  studentAvatar: string;
  fontScale: 'standard' | 'large' | 'xlarge';
  onCycleFontScale: () => void;
  onOpenPrivacyPolicy: () => void;
  username?: string;
  onLogout?: () => void;
  isGuest?: boolean;
  onOpenLogin?: () => void;
  onOpenWidgets?: () => void;
  onNewChat?: () => void;
  onOpenChatHistory?: () => void;
  onOpenVoiceTutor?: () => void;
  onOpenHelpGuide?: () => void;
  onOpenSupport?: () => void;
}

export default function MobileDrawerNav({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  currentGrade,
  onGradeChange,
  academicXP,
  currentTier,
  studentName,
  studentAvatar,
  fontScale,
  onCycleFontScale,
  onOpenPrivacyPolicy,
  username,
  onLogout,
  isGuest = false,
  onOpenLogin,
  onOpenWidgets,
  onNewChat,
  onOpenChatHistory,
  onOpenVoiceTutor,
  onOpenHelpGuide,
  onOpenSupport
}: MobileDrawerNavProps) {
  const { toggleLanguage, isFinnish } = useTranslation();
  if (!isOpen) return null;

  const isNativeAndroid = isNativeAndroidApp();

  const handleStartNewChat = () => {
    onTabChange('ai_tutor');
    if (onNewChat) onNewChat();
    window.dispatchEvent(new CustomEvent('neonova_new_chat'));
    onClose();
  };

  const handleViewChatHistory = () => {
    onTabChange('ai_tutor');
    if (onOpenChatHistory) onOpenChatHistory();
    window.dispatchEvent(new CustomEvent('neonova_open_chat_history'));
    onClose();
  };

  const navItems: { id: EduTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { id: 'home', label: 'Home Dashboard', icon: Home },
    { id: 'ai_tutor', label: 'AI Tutor Chat', icon: Bot },
    { id: 'neoplanner', label: 'NeoPlanner Study Planner', icon: CalendarClock },
    { id: 'human_body', label: 'Human Body Explorer 3D', icon: Activity },
    { id: 'ar_lab', label: '3D Science Lab', icon: FlaskConical },
    { id: 'study_tools', label: 'All Features & Tools', icon: LayoutGrid },
    { id: 'subjects', label: 'My Subjects & Syllabi', icon: BookOpen },
    { id: 'homework', label: 'AI Homework Helper', icon: FileText },
    { id: 'practice', label: 'Adaptive Practice', icon: Target },
    { id: 'mistakes', label: 'Mistakes Review', icon: AlertTriangle },
    { id: 'stages', label: '4-Stage Testing System', icon: Award },
    { id: 'mission7', label: 'Mission 7 Championship', icon: Trophy },
    { id: 'library', label: 'Classics Reading Library', icon: Library },
    { id: 'career', label: 'Future Career Matcher', icon: Award },
    { id: 'progress', label: 'Progress & Mastery Analytics', icon: TrendingUp },
  ];

  const handleSelectTab = (tab: EduTab) => {
    onTabChange(tab);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation Menu">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative w-4/5 max-w-xs bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto z-10 animate-in slide-in-from-left duration-200">
        <div>
          {/* Drawer Header */}
          <div className="p-4 pt-safe border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs select-none">
                N
              </div>
              <div>
                <span className="font-bold text-slate-900 text-sm leading-none block">
                  NeoNova EDU
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {studentName || 'Student'} • {currentGrade}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          {/* Student Profile & Quick Actions */}
          {isGuest ? (
            <div className="p-3 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 border-b border-indigo-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                  🎓
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Guest Explorer</div>
                  <div className="text-[10px] text-slate-500 font-medium">Free Access Mode</div>
                </div>
              </div>
              {onOpenLogin && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLogin();
                  }}
                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer"
                >
                  Log In
                </button>
              )}
            </div>
          ) : (
            <div className="p-3 bg-indigo-50/50 border-b border-indigo-100/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-lg select-none overflow-hidden shrink-0">
                  <AvatarDisplay avatar={studentAvatar} alt={studentName || 'Student'} imgClassName="w-full h-full object-cover" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">{studentName}</div>
                  <div className="text-[10px] text-indigo-700 font-semibold font-mono">{academicXP} Study XP</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSelectTab('profile')}
                className="px-2.5 py-1 bg-white hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-200 transition-colors"
              >
                Profile
              </button>
            </div>
          )}

          {/* Grade Level Quick Selector */}
          <div className="p-3 border-b border-slate-100">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Academic Grade Level
            </label>
            <select
              value={currentGrade}
              onChange={(e) => onGradeChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              {GRADES.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          {/* AI Tutor Chat Quick Action Buttons */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/50">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleStartNewChat}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-500 hover:to-violet-600 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer active:scale-95 transition-transform"
                title="Start a fresh AI Tutor conversation"
              >
                <Plus size={15} />
                <span>+ New Chat</span>
              </button>
              <button
                type="button"
                onClick={handleViewChatHistory}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs border border-slate-200 cursor-pointer active:scale-95 transition-transform"
                title="Open saved AI chat history"
              >
                <Clock size={15} className="text-indigo-600" />
                <span>Chat History</span>
              </button>
            </div>
          </div>

          {/* Main Navigation Links */}
          <nav className="p-3 space-y-1">
            <div className="px-2 mb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Navigation
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors text-left ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon size={18} className={isActive ? 'text-indigo-600' : 'text-slate-400'} />
                    <span>{item.label}</span>
                    {item.id === 'ar_lab' && (
                      <span className="text-[9px] font-extrabold bg-gradient-to-r from-indigo-500 to-violet-600 text-white px-1.5 py-0.2 rounded-full font-mono shadow-2xs">
                        3D
                      </span>
                    )}
                    {item.id === 'study_tools' && (
                      <span className="text-[9px] font-bold bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full font-mono">
                        All 25+
                      </span>
                    )}
                  </div>
                  {isActive && <span className="w-2 h-2 rounded-full bg-indigo-600" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Settings & Accessibility in Drawer */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/50 space-y-2 pb-safe">
          {/* Quick Language & Text Size Accessibility Row */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center justify-between px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:bg-indigo-50 cursor-pointer"
              title="Switch Language"
            >
              <span className="flex items-center gap-1.5">
                <Globe size={14} className="text-indigo-600" />
                <span>Language</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-indigo-700">
                {isFinnish ? 'FI' : 'EN'}
              </span>
            </button>
            <button
              type="button"
              onClick={onCycleFontScale}
              className="flex items-center justify-between px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:bg-indigo-50 cursor-pointer"
              title="Toggle Text Size"
            >
              <span className="flex items-center gap-1.5">
                <Type size={14} className="text-indigo-600" />
                <span>Size</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-indigo-700">
                {fontScale === 'standard' ? 'A' : fontScale === 'large' ? 'A+' : 'A++'}
              </span>
            </button>
          </div>

          {onOpenVoiceTutor && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenVoiceTutor();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Mic size={15} />
                <span>Real-Time Voice AI Tutor</span>
              </span>
              <ChevronRight size={14} />
            </button>
          )}

          {onOpenHelpGuide && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenHelpGuide();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-white text-left cursor-pointer"
            >
              <HelpCircle size={16} className="text-indigo-600" />
              <span>How to Use & Shortcuts</span>
            </button>
          )}

          {onOpenSupport && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSupport();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200/80 text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <MessageCircle size={16} className="text-indigo-600" />
                <span>Live Support Chat</span>
              </span>
              <ChevronRight size={14} className="text-indigo-400" />
            </button>
          )}

          {/* Subscription Banner */}
          {isNativeAndroid ? (
            <div className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <div className="flex items-center gap-1.5">
                <Sparkles size={14} className="text-emerald-600" />
                <span>Student Edition</span>
              </div>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 bg-white rounded border border-emerald-200">
                FREE • FULL
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectTab('plans')}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 text-xs font-semibold text-indigo-800"
            >
              <div className="flex items-center gap-1.5">
                <Sparkles size={14} className="text-indigo-600" />
                <span>{PLANS[currentTier]?.name || 'Plan'}</span>
              </div>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 bg-white rounded border border-indigo-200">
                {PLANS[currentTier]?.badge || 'STARTER'}
              </span>
            </button>
          )}

          {onOpenWidgets && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWidgets();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/70 border border-indigo-200/60 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Smartphone size={16} className="text-indigo-600" />
                <span>Phone Widgets & Alarms</span>
              </div>
              <span className="text-[10px] font-bold bg-indigo-600 text-white px-1.5 py-0.2 rounded-full">New</span>
            </button>
          )}

          <button
            onClick={() => handleSelectTab('settings')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left ${
              activeTab === 'settings' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700 hover:bg-white'
            }`}
          >
            <Settings size={16} className="text-slate-400" />
            <span>Settings & Preferences</span>
          </button>

          <button
            onClick={() => {
              onOpenPrivacyPolicy();
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-white text-left"
          >
            <ShieldCheck size={16} className="text-slate-400" />
            <span>COPPA Privacy & Safety</span>
          </button>

          {isGuest && onOpenLogin && (
            <button
              onClick={() => {
                onClose();
                onOpenLogin();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-left cursor-pointer transition-colors shadow-2xs"
            >
              <User size={16} />
              <span>Login / My Account</span>
            </button>
          )}

          {!isGuest && onLogout && (
            <button
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 text-left cursor-pointer transition-colors"
            >
              <LogOut size={16} className="text-rose-500" />
              <span>Sign Out of NeoNova</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
