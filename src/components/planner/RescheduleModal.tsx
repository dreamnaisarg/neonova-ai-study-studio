import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowRight, CheckCircle2, Loader2, RefreshCw, ShieldCheck, X } from 'lucide-react';
import type { RescheduleProposal } from '../../types/neoplanner';

interface RescheduleModalProps {
  isOpen: boolean;
  loading: boolean;
  proposal: RescheduleProposal | null;
  error?: string;
  onConfirm: (proposal: RescheduleProposal) => void;
  onCancel: () => void;
}

export default function RescheduleModal({
  isOpen,
  loading,
  proposal,
  error,
  onConfirm,
  onCancel
}: RescheduleModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Smart Reschedule"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={onCancel}
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-violet-50/80 via-blue-50/60 to-pink-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white border border-violet-200 text-violet-600 flex items-center justify-center">
                  <RefreshCw size={16} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Smart Reschedule Proposal</h2>
                  <p className="text-xs text-slate-500">Nothing changes until you confirm.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 cursor-pointer"
                aria-label="Close reschedule proposal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {loading && (
                <div className="py-10 flex flex-col items-center justify-center text-slate-500 gap-2.5">
                  <Loader2 size={24} className="animate-spin text-blue-600" />
                  <p className="text-xs font-medium">Finding the safest conflict-free slot...</p>
                </div>
              )}

              {!loading && error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {!loading && !error && proposal && (
                <>
                  <div className="space-y-1.5">
                    <p className="text-sm font-bold text-slate-900">{proposal.summary}</p>
                    <p className="text-xs text-slate-600 leading-relaxed">{proposal.reasoning}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        proposal.overloadPrevented
                          ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      <ShieldCheck size={13} />
                      Daily workload cap respected
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        proposal.preservesDeadlines
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      <CheckCircle2 size={13} />
                      {proposal.preservesDeadlines ? 'Deadlines preserved' : 'Deadline attention needed'}
                    </span>
                  </div>

                  {proposal.changes.length > 0 && (
                    <div className="space-y-2.5">
                      {proposal.changes.map(ch => (
                        <div
                          key={ch.taskId}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">{ch.taskTitle}</span>
                            <span className="text-[11px] font-medium text-violet-700 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-md shrink-0">
                              {ch.subject}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="line-through text-slate-400 font-mono">
                              {ch.oldDate} • {ch.oldStart}–{ch.oldEnd}
                            </span>
                            <ArrowRight size={13} className="text-blue-500 shrink-0" />
                            <span className="font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                              {ch.newDate} • {ch.newStart}–{ch.newEnd}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">{ch.reason}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {proposal.warnings.length > 0 && (
                    <div className="space-y-1.5">
                      {proposal.warnings.map((w, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs"
                        >
                          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                Keep As Is
              </button>
              {proposal && proposal.changes.length > 0 && !loading && (
                <button
                  type="button"
                  onClick={() => onConfirm(proposal)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:opacity-95 shadow-sm transition-opacity cursor-pointer"
                >
                  Confirm Reschedule
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
