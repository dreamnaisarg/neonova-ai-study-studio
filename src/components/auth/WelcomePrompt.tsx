import React from 'react';
import LoginBuddy from './LoginBuddy';

interface WelcomePromptProps {
  onYes: () => void;
  onNo: () => void;
}

/** Asked once, to new visitors only. */
export default function WelcomePrompt({ onYes, onNo }: WelcomePromptProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      role="dialog" aria-modal="true" aria-labelledby="welcome-question">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <LoginBuddy mood="idle" progress={0} />
        <h2 id="welcome-question" className="mt-2 text-xl font-bold text-slate-900">
          Do you want to log in or sign up?
        </h2>
        <p className="mt-1 text-sm text-slate-500">Save your progress and study XP with a free account.</p>
        <button type="button" autoFocus onClick={onYes}
          className="mt-5 w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-3 text-sm font-semibold text-white cursor-pointer">
          Yes, let's go
        </button>
        <button type="button" onClick={onNo}
          className="mt-2 w-full rounded-xl py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">
          Not now
        </button>
      </div>
    </div>
  );
}
