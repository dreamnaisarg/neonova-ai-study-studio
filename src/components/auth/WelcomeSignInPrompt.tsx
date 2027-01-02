import React from 'react';
import { ShieldCheck, Cloud, ArrowRight, X } from 'lucide-react';
import NeoNovaLogo from '../common/NeoNovaLogo';

interface WelcomeSignInPromptProps {
  isOpen: boolean;
  onSignIn: () => void;
  onContinueAsGuest: () => void;
}

export default function WelcomeSignInPrompt({
  isOpen,
  onSignIn,
  onContinueAsGuest,
}: WelcomeSignInPromptProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-signin-title"
    >
      <div className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5">
        <button
          type="button"
          onClick={onContinueAsGuest}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          aria-label="Continue as guest"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col items-center text-center space-y-3 pt-1">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
            <NeoNovaLogo size={34} />
          </div>
          <div className="space-y-1.5">
            <h2
              id="welcome-signin-title"
              className="text-xl font-extrabold text-slate-900 tracking-tight"
            >
              Save &amp; Protect Your Progress
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in to keep your study progress, saved notes, and quiz history safe—and access them anytime from any phone, tablet, or computer.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2">
            <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
            <span className="text-slate-700 font-medium leading-snug">
              Backed up &amp; securely protected
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2">
            <Cloud size={16} className="text-cyan-600 shrink-0 mt-0.5" />
            <span className="text-slate-700 font-medium leading-snug">
              Synced across all your devices
            </span>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onSignIn}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
          >
            <span>Sign In or Create Account</span>
            <ArrowRight size={15} />
          </button>
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-semibold cursor-pointer transition-colors"
          >
            Continue as Guest for Now
          </button>
        </div>
      </div>
    </div>
  );
}
