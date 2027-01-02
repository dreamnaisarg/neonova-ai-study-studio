import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Cloud,
  CloudOff,
  LayoutDashboard,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import type {
  NeoPlannerTab,
  PlannerChapter,
  PlannerExam,
  PlannerPreferences,
  PlannerScheduleProposal,
  PlannerState,
  PlannerTask,
  RescheduleProposal
} from '../../types/neoplanner';
import {
  buildLocalRecommendations,
  buildRemindersFromState,
  createEmptyPlannerState,
  makeTaskDedupeKey
} from '../../lib/plannerEngine';
import {
  fetchSyncedPlannerState,
  loadLocalPlannerState,
  pushPlannerSummaryToAndroidWidgets,
  saveSyncedPlannerState
} from '../../lib/plannerStorage';
import PlannerDashboard from './PlannerDashboard';
import AIScheduleGenerator from './AIScheduleGenerator';
import ChapterManager from './ChapterManager';
import ExamModePanel from './ExamModePanel';
import PlannerRemindersPanel from './PlannerRemindersPanel';
import QuickAddTaskModal from './QuickAddTaskModal';
import RescheduleModal from './RescheduleModal';

interface NeoPlannerViewProps {
  currentGrade?: string;
  userId?: string | null;
}

const TABS: { id: NeoPlannerTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'generator', label: 'AI Schedule', icon: Sparkles },
  { id: 'chapters', label: 'Chapters', icon: BookOpen },
  { id: 'exams', label: 'Exam Mode', icon: CalendarClock },
  { id: 'reminders', label: 'Reminders', icon: Bell }
];

function readAuthToken(): string | null {
  try {
    return localStorage.getItem('neonova_auth_token');
  } catch {
    return null;
  }
}

export default function NeoPlannerView({ currentGrade = 'Grade 10', userId = null }: NeoPlannerViewProps) {
  const [activeTab, setActiveTab] = useState<NeoPlannerTab>('dashboard');
  const [state, setState] = useState<PlannerState>(() => createEmptyPlannerState(currentGrade));
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'local' | 'syncing' | 'offline'>('local');
  const [bannerError, setBannerError] = useState('');
  const [toast, setToast] = useState('');

  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleProposal, setRescheduleProposal] = useState<RescheduleProposal | null>(null);
  const [rescheduleError, setRescheduleError] = useState('');

  const [refreshingRecs, setRefreshingRecs] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const authToken = readAuthToken();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast(prev => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  // Load local immediately + merge with server cross-device state if logged in
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      setLoading(true);
      setBannerError('');
      const local = loadLocalPlannerState(userId, currentGrade);
      if (mounted) {
        setState({
          ...local,
          reminders: buildRemindersFromState(local),
          recommendations: local.recommendations.length > 0 ? local.recommendations : buildLocalRecommendations(local)
        });
      }
      const token = readAuthToken();
      if (token) {
        setSyncStatus('syncing');
        const res = await fetchSyncedPlannerState({
          authToken: token,
          localState: local,
          userId
        });
        if (!mounted) return;
        setState(res.state);
        setSyncStatus(res.synced ? 'synced' : 'offline');
        if (res.error) setBannerError(res.error);
      } else if (mounted) {
        setSyncStatus('local');
      }
      if (mounted) setLoading(false);
    };
    init();
    return () => {
      mounted = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [userId, currentGrade]);

  const persistState = useCallback(
    (next: PlannerState) => {
      const prepared: PlannerState = {
        ...next,
        updatedAt: new Date().toISOString(),
        reminders: buildRemindersFromState(next)
      };
      setState(prepared);

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      const token = readAuthToken();
      if (token) setSyncStatus('syncing');

      saveTimerRef.current = setTimeout(async () => {
        const res = await saveSyncedPlannerState({
          authToken: readAuthToken(),
          state: prepared,
          userId
        });
        if (readAuthToken()) {
          setSyncStatus(res.synced ? 'synced' : 'offline');
          if (res.error) setBannerError(res.error);
          else setBannerError('');
        } else {
          setSyncStatus('local');
        }
      }, 450);
    },
    [userId]
  );

  const handleSaveTask = (task: PlannerTask) => {
    const exists = state.tasks.some(t => t.id === task.id);
    const updatedTasks = exists
      ? state.tasks.map(t => (t.id === task.id ? task : t))
      : [...state.tasks, task];
    persistState({
      ...state,
      tasks: updatedTasks.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
    });
    setEditingTask(null);
    showToast(exists ? 'Task updated.' : 'Task added to your schedule.');
  };

  const handleToggleComplete = (taskId: string) => {
    const nowIso = new Date().toISOString();
    persistState({
      ...state,
      tasks: state.tasks.map(t =>
        t.id === taskId
          ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed', updatedAt: nowIso }
          : t
      )
    });
  };

  const handleMarkMissed = (taskId: string) => {
    const nowIso = new Date().toISOString();
    persistState({
      ...state,
      tasks: state.tasks.map(t =>
        t.id === taskId ? { ...t, status: 'missed', updatedAt: nowIso } : t
      )
    });
    showToast('Marked as missed — tap Smart Reschedule to find an open slot.');
  };

  const handleDeleteTask = (taskId: string) => {
    persistState({
      ...state,
      tasks: state.tasks.filter(t => t.id !== taskId)
    });
    showToast('Task removed.');
  };

  const handleRequestReschedule = async (taskId: string) => {
    setRescheduleOpen(true);
    setRescheduleLoading(true);
    setRescheduleError('');
    setRescheduleProposal(null);
    try {
      const token = readAuthToken();
      const res = await fetch('/api/planner/reschedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ state, missedTaskId: taskId })
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data.proposal) {
        setRescheduleError(data?.error || 'Could not compute a reschedule proposal.');
      } else {
        setRescheduleProposal(data.proposal);
      }
    } catch {
      setRescheduleError('Network error while checking available slots.');
    } finally {
      setRescheduleLoading(false);
    }
  };

  const handleConfirmReschedule = (proposal: RescheduleProposal) => {
    const nowIso = new Date().toISOString();
    const changeMap = new Map(proposal.changes.map(c => [c.taskId, c]));
    const updatedTasks = state.tasks.map(t => {
      const ch = changeMap.get(t.id);
      if (!ch) return t;
      const nextDedupe = makeTaskDedupeKey({
        subject: t.subject,
        title: t.title,
        date: ch.newDate,
        type: t.type
      });
      return {
        ...t,
        date: ch.newDate,
        startTime: ch.newStart,
        endTime: ch.newEnd,
        dedupeKey: nextDedupe,
        status: 'pending' as const,
        source: 'rescheduled' as const,
        updatedAt: nowIso
      };
    });
    persistState({
      ...state,
      tasks: updatedTasks.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
    });
    setRescheduleOpen(false);
    setRescheduleProposal(null);
    showToast('Task rescheduled safely without overloading your day.');
  };

  const mergeProposalTasks = (proposal: PlannerScheduleProposal, updatedPrefs?: Partial<PlannerPreferences>) => {
    const existingKeys = new Set(state.tasks.map(t => t.dedupeKey));
    const uniqueNew = proposal.tasks.filter(t => !existingKeys.has(t.dedupeKey));
    persistState({
      ...state,
      preferences: updatedPrefs ? { ...state.preferences, ...updatedPrefs } : state.preferences,
      tasks: [...state.tasks, ...uniqueNew].sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
      recommendations: proposal.recommendations.length > 0 ? proposal.recommendations : state.recommendations,
      lastGeneratedPlanSummary: proposal.summary
    });
    setActiveTab('dashboard');
    showToast(`Added ${uniqueNew.length} new task${uniqueNew.length === 1 ? '' : 's'} while preserving your existing schedule.`);
  };

  const handleRefreshRecommendations = async () => {
    setRefreshingRecs(true);
    try {
      const token = readAuthToken();
      const res = await fetch('/api/planner/recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ state })
      });
      const data = await res.json();
      if (res.ok && data?.success && Array.isArray(data.recommendations)) {
        persistState({ ...state, recommendations: data.recommendations });
        showToast('Recommendations updated.');
      } else {
        persistState({ ...state, recommendations: buildLocalRecommendations(state) });
      }
    } catch {
      persistState({ ...state, recommendations: buildLocalRecommendations(state) });
    } finally {
      setRefreshingRecs(false);
    }
  };

  const handleAddChapter = (chapter: PlannerChapter) => {
    persistState({ ...state, chapters: [...state.chapters, chapter] });
    showToast('Chapter added.');
  };

  const handleUpdateChapter = (chapterId: string, patch: Partial<PlannerChapter>) => {
    const nowIso = new Date().toISOString();
    persistState({
      ...state,
      chapters: state.chapters.map(c => (c.id === chapterId ? { ...c, ...patch, updatedAt: nowIso } : c))
    });
  };

  const handleDeleteChapter = (chapterId: string) => {
    persistState({ ...state, chapters: state.chapters.filter(c => c.id !== chapterId) });
  };

  const handleAddExam = (exam: PlannerExam) => {
    persistState({
      ...state,
      exams: [...state.exams, exam].sort((a, b) => a.examDate.localeCompare(b.examDate))
    });
    showToast('Examination added.');
  };

  const handleDeleteExam = (examId: string) => {
    persistState({ ...state, exams: state.exams.filter(e => e.id !== examId) });
  };

  const handleUpdatePreferences = (patch: Partial<PlannerPreferences>) => {
    persistState({
      ...state,
      preferences: { ...state.preferences, ...patch }
    });
  };

  const handleDismissReminder = (reminderId: string) => {
    persistState({
      ...state,
      reminders: state.reminders.map(r => (r.id === reminderId ? { ...r, status: 'dismissed' } : r))
    });
  };

  const handleRetrySync = async () => {
    const token = readAuthToken();
    if (!token) return;
    setSyncStatus('syncing');
    const res = await saveSyncedPlannerState({ authToken: token, state, userId });
    setSyncStatus(res.synced ? 'synced' : 'offline');
    if (res.error) setBannerError(res.error);
    else {
      setBannerError('');
      showToast('NeoPlanner synced across your devices.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 bg-gradient-to-r from-white via-cyan-50/35 to-violet-50/45 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              NeoPlanner
            </h1>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-cyan-500/15 via-blue-500/15 to-violet-500/15 text-blue-700 border border-blue-200/60">
              AI Study Planner
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            Realistic daily schedules, smart rescheduling, chapter tracking, and exam countdowns built for {state.preferences.grade}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sync Indicator */}
          <button
            type="button"
            onClick={syncStatus === 'offline' ? handleRetrySync : undefined}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border ${
              syncStatus === 'synced'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : syncStatus === 'syncing'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : syncStatus === 'offline'
                ? 'bg-amber-50 text-amber-800 border-amber-200 cursor-pointer'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
            title={syncStatus === 'offline' ? 'Tap to retry cloud sync' : 'Persistence status'}
          >
            {syncStatus === 'syncing' ? (
              <Loader2 size={12} className="animate-spin" />
            ) : syncStatus === 'synced' ? (
              <Cloud size={12} />
            ) : syncStatus === 'offline' ? (
              <CloudOff size={12} />
            ) : (
              <CheckCircle2 size={12} />
            )}
            {syncStatus === 'synced'
              ? 'Synced'
              : syncStatus === 'syncing'
              ? 'Syncing...'
              : syncStatus === 'offline'
              ? 'Saved Locally • Retry'
              : 'Saved on Device'}
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setIsQuickAddOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:opacity-95 shadow-xs cursor-pointer"
          >
            <Plus size={14} /> Quick Add
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white border-transparent shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-700'
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
      {bannerError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} className="shrink-0" />
            <span>{bannerError}</span>
          </div>
          {authToken && (
            <button
              type="button"
              onClick={handleRetrySync}
              className="inline-flex items-center gap-1 font-bold underline cursor-pointer shrink-0"
            >
              <RefreshCw size={12} /> Retry
            </button>
          )}
        </div>
      )}

      {/* Toast */}
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 size={14} /> {toast}
        </motion.div>
      )}

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 size={24} className="animate-spin text-blue-600" />
          <p className="text-xs font-medium">Loading your NeoPlanner schedule...</p>
        </div>
      ) : (
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
        >
          {activeTab === 'dashboard' && (
            <PlannerDashboard
              state={state}
              refreshingRecs={refreshingRecs}
              onRefreshRecommendations={handleRefreshRecommendations}
              onQuickAdd={() => {
                setEditingTask(null);
                setIsQuickAddOpen(true);
              }}
              onEditTask={task => {
                setEditingTask(task);
                setIsQuickAddOpen(true);
              }}
              onToggleComplete={handleToggleComplete}
              onMarkMissed={handleMarkMissed}
              onRequestReschedule={handleRequestReschedule}
              onDeleteTask={handleDeleteTask}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'generator' && (
            <AIScheduleGenerator
              state={state}
              authToken={readAuthToken()}
              onApplyProposal={mergeProposalTasks}
            />
          )}

          {activeTab === 'chapters' && (
            <ChapterManager
              chapters={state.chapters}
              defaultSubjects={state.preferences.subjects}
              onAddChapter={handleAddChapter}
              onUpdateChapter={handleUpdateChapter}
              onDeleteChapter={handleDeleteChapter}
            />
          )}

          {activeTab === 'exams' && (
            <ExamModePanel
              exams={state.exams}
              chapters={state.chapters}
              tasks={state.tasks}
              preferences={state.preferences}
              onAddExam={handleAddExam}
              onDeleteExam={handleDeleteExam}
              onApplyRevisionProposal={proposal => mergeProposalTasks(proposal)}
            />
          )}

          {activeTab === 'reminders' && (
            <PlannerRemindersPanel
              preferences={state.preferences}
              reminders={state.reminders}
              onUpdatePreferences={handleUpdatePreferences}
              onDismissReminder={handleDismissReminder}
              onRefreshReminders={() => {
                persistState({ ...state, reminders: buildRemindersFromState(state) });
                showToast('Reminder queue rebuilt.');
              }}
              onSyncWidgetsNow={() => {
                pushPlannerSummaryToAndroidWidgets(state);
                showToast('Sent latest schedule & reminder summary to Android Study Widget.');
              }}
            />
          )}
        </motion.div>
      )}

      {/* Modals */}
      <QuickAddTaskModal
        isOpen={isQuickAddOpen}
        onClose={() => {
          setIsQuickAddOpen(false);
          setEditingTask(null);
        }}
        onSaveTask={handleSaveTask}
        existingTasks={state.tasks}
        defaultSubjects={state.preferences.subjects}
        defaultStartTime={state.preferences.preferredStartTime}
        editingTask={editingTask}
      />

      <RescheduleModal
        isOpen={rescheduleOpen}
        loading={rescheduleLoading}
        proposal={rescheduleProposal}
        error={rescheduleError}
        onConfirm={handleConfirmReschedule}
        onCancel={() => {
          setRescheduleOpen(false);
          setRescheduleProposal(null);
        }}
      />
    </div>
  );
}
