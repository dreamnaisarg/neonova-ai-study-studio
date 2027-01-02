import React from 'react';
import { Home, BookOpen, Award, FileText, LayoutGrid, User, Bot, Plus, Clock } from 'lucide-react';
import { EduTab } from './EduSidebar';
import { useTranslation } from '../../lib/i18n';

interface EduMobileNavProps {
  activeTab: EduTab;
  onTabChange: (tab: EduTab) => void;
  onOpenProfile: () => void;
  onNewChat?: () => void;
  onOpenChatHistory?: () => void;
  hidden?: boolean;
}

export default function EduMobileNav({
  activeTab,
  onTabChange,
  onOpenProfile,
  hidden = false
}: EduMobileNavProps) {
  const { t, isFinnish } = useTranslation();

  if (hidden) return null;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-1 pt-1 z-40 flex items-center justify-around shadow-sm select-none"
      style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom, 4px))' }}
      aria-label="Mobile Navigation"
    >
      <button
        type="button"
        onClick={() => onTabChange('home')}
        className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] py-0.5 px-1 cursor-pointer transition-colors rounded-xl ${
          activeTab === 'home' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
        aria-label="Home Dashboard"
      >
        <Home size={18} />
        <span className="text-[10px] mt-0.5 leading-none">{t.home}</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('ai_tutor')}
        className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] py-0.5 px-1 cursor-pointer transition-colors rounded-xl ${
          activeTab === 'ai_tutor' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
        aria-label="NeoNova AI Chat"
      >
        <Bot size={18} />
        <span className="text-[10px] mt-0.5 leading-none">{isFinnish ? 'Keskustelu' : 'AI Chat'}</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('homework')}
        className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] py-0.5 px-1 cursor-pointer transition-colors rounded-xl ${
          activeTab === 'homework' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
        aria-label="NeoNova Chat & Solver"
      >
        <FileText size={18} />
        <span className="text-[10px] mt-0.5 leading-none">{isFinnish ? 'Ratkaise' : 'Solve'}</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('subjects')}
        className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] py-0.5 px-1 cursor-pointer transition-colors rounded-xl ${
          activeTab === 'subjects' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
        aria-label="Subjects and Syllabus"
      >
        <BookOpen size={18} />
        <span className="text-[10px] mt-0.5 leading-none">{t.subjects}</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('stages')}
        className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] py-0.5 px-1 cursor-pointer transition-colors rounded-xl ${
          activeTab === 'stages' ? 'text-purple-700 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
        aria-label="4-Stage Testing System"
      >
        <Award size={18} className={activeTab === 'stages' ? 'text-purple-600' : ''} />
        <span className="text-[10px] mt-0.5 leading-none">{isFinnish ? '4-Vaihe' : '4-Stage'}</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('study_tools')}
        className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] py-0.5 px-1 cursor-pointer transition-colors rounded-xl ${
          activeTab === 'study_tools' || ['quiz', 'memory', 'notes', 'three_d_lab', 'human_body', 'animation_lab'].includes(activeTab)
            ? 'text-indigo-600 font-bold'
            : 'text-slate-500 hover:text-slate-800'
        }`}
        aria-label="Access All Features"
      >
        <LayoutGrid size={18} />
        <span className="text-[10px] mt-0.5 leading-none whitespace-nowrap">{isFinnish ? 'Työkalut' : 'Tools'}</span>
      </button>

      <button
        type="button"
        onClick={onOpenProfile}
        className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] py-0.5 px-1 cursor-pointer transition-colors rounded-xl ${
          activeTab === 'profile' || activeTab === 'settings' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
        aria-label="Student Profile"
      >
        <User size={18} />
        <span className="text-[10px] mt-0.5 leading-none">{isFinnish ? 'Profiili' : 'Profile'}</span>
      </button>
    </nav>
  );
}
