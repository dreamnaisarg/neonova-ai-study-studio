import React from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Lightbulb,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  TrendingUp
} from 'lucide-react';
import type { NeoPlannerTab, PlannerState, PlannerTask } from '../../types/neoplanner';
import {
  calculateDailyCompletion,
  calculateWeeklyOverview,
  daysUntil,
  todayISO
} from '../../lib/plannerEngine';

interface PlannerDashboardProps {
  state: PlannerState;
  refreshingRecs: boolean;
  onRefreshRecommendations: () => void;
  onQuickAdd: () => void;
  onEditTask: (task: PlannerTask) => void;
  onToggleComplete: (taskId: string) => void;
  onMarkMissed: (taskId: string) => void;
  onRequestReschedule: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onNavigateTab: (tab: NeoPlannerTab) => void;
}

const PRIORITY_STYLES: Record<PlannerTask['priority'], string> = {
  low: 'bg-slate-100 text-slate-600 border-slate-200',
  medium: 'bg-blue-50 text-blue-700 border-blue-200',
  high: 'bg-violet-50 text-violet-700 border-violet-200',
  critical: 'bg-pink-50 text-pink-700 border-pink-200'
};

const TYPE_LABELS: Record<PlannerTask['type'], string> = {
  study: 'Study',
  homework: 'Homework',
  revision: 'Revision',
  exam_prep: 'Exam Prep',
  mock_test: 'Mock Test'
};

export default function PlannerDashboard({
  state,
  refreshingRecs,
  onRefreshRecommendations,
  onQuickAdd,
  onEditTask,
  onToggleComplete,
  onMarkMissed,
  onRequestReschedule,
  onDeleteTask,
  onNavigateTab
}: PlannerDashboardProps) {
  const today = todayISO();
  const todayStats = calculateDailyCompletion(state.tasks, today);
  const weekly = calculateWeeklyOverview(state.tasks, today);
  const maxWeeklyMinutes = Math.max(60, ...weekly.map(d => d.plannedMinutes));

  const todaySchedule = [...todayStats.dayTasks].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const pendingTasks = state.tasks
    .filter(t => t.status === 'pending' || t.status === 'missed')
    .sort((a, b) => {
      if (a.status === 'missed' && b.status !== 'missed') return -1;
      if (b.status === 'missed' && a.status !== 'missed') return 1;
      return `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`);
    })
    .slice(0, 8);

  const missedCount = state.tasks.filter(t => t.status === 'missed').length;
  const upcomingExams = state.exams
    .map(e => ({ exam: e, days: daysUntil(e.examDate) }))
    .filter(x => x.days >= 0)
    .sort((a, b) => a.days - b.days)
    .slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Daily completion */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex items-center gap-4">
          <div className="relative w-14 h-14 shrink-0">
            <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e2e8f0" strokeWidth="3.5" />
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="url(#npGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={`${(todayStats.percent / 100) * 97.4} 97.4`}
              />
              <defs>
                <linearGradient id="npGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="55%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-slate-900">
              {todayStats.percent}%
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Today's Progress</p>
            <p className="text-lg font-extrabold text-slate-900 leading-tight mt-0.5">
              {todayStats.completed}/{todayStats.total} tasks
            </p>
            <p className="text-[11px] text-slate-500">
              {Math.round(todayStats.completedMinutes)}/{Math.round(todayStats.plannedMinutes)} min done
            </p>
          </div>
        </div>

        {/* Pending */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Pending Tasks</span>
            <Clock size={16} className="text-blue-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-extrabold text-slate-900">
              {state.tasks.filter(t => t.status === 'pending').length}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {missedCount > 0 ? `${missedCount} missed — ready to reschedule` : 'All sessions on track'}
            </p>
          </div>
        </div>

        {/* Upcoming Exams */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Next Examination</span>
            <CalendarClock size={16} className="text-violet-500" />
          </div>
          <div className="mt-2">
            {upcomingExams.length > 0 ? (
              <>
                <p className="text-2xl font-extrabold text-slate-900">
                  {upcomingExams[0].days === 0 ? 'Today' : `${upcomingExams[0].days}d`}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {upcomingExams[0].exam.subject}: {upcomingExams[0].exam.title}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold text-slate-700">None added</p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('exams')}
                  className="text-[11px] font-semibold text-violet-600 hover:underline mt-0.5 cursor-pointer"
                >
                  Open Exam Mode →
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-gradient-to-br from-cyan-50 via-blue-50 to-violet-50 rounded-2xl border border-blue-200/70 p-4 flex flex-col justify-between gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-800">Quick Actions</p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onQuickAdd}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:opacity-95 shadow-xs transition-opacity cursor-pointer"
            >
              <Plus size={14} /> Quick Add Task
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('generator')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50/70 transition-colors cursor-pointer"
            >
              <Sparkles size={13} /> Generate AI Schedule
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Study Schedule (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Today's Study Schedule</h3>
              <p className="text-[11px] text-slate-500">{today} • Target {state.preferences.dailyStudyHours}h/day</p>
            </div>
            <button
              type="button"
              onClick={onQuickAdd}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
            >
              <Plus size={13} /> Add
            </button>
          </div>

          <div className="p-4">
            {todaySchedule.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-cyan-50 text-cyan-600 mx-auto flex items-center justify-center">
                  <CalendarClock size={22} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">No sessions planned for today yet</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Add a quick study task or let the AI Schedule Generator build a balanced week around your school timings.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('generator')}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 cursor-pointer"
                  >
                    Build AI Schedule
                  </button>
                  <button
                    type="button"
                    onClick={onQuickAdd}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    Add Task Manually
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todaySchedule.map(task => {
                  const isDone = task.status === 'completed';
                  const isMissed = task.status === 'missed';
                  return (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-3.5 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center gap-3 ${
                        isDone
                          ? 'bg-emerald-50/40 border-emerald-200/70'
                          : isMissed
                          ? 'bg-rose-50/50 border-rose-200'
                          : 'bg-slate-50/50 border-slate-200/80 hover:border-blue-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleComplete(task.id)}
                        className="shrink-0 text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer self-start sm:self-center"
                        aria-label={isDone ? 'Mark task pending' : 'Mark task complete'}
                      >
                        {isDone ? (
                          <CheckCircle2 size={20} className="text-emerald-600" />
                        ) : (
                          <Circle size={20} />
                        )}
                      </button>

                      <div className="min-w-0 flex-1" onClick={() => onEditTask(task)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onEditTask(task); }}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-sm font-semibold ${isDone ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                            {task.title}
                          </span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${PRIORITY_STYLES[task.priority]}`}>
                            {task.priority}
                          </span>
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                            {TYPE_LABELS[task.type]}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                          <span className="font-mono font-semibold text-blue-700">{task.startTime}–{task.endTime}</span>
                          <span>• {task.subject}</span>
                          <span>• {task.durationMinutes} min</span>
                          {task.deadline && <span className="text-pink-700 font-medium">• Due {task.deadline}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                        {!isDone && !isMissed && (
                          <button
                            type="button"
                            onClick={() => onMarkMissed(task.id)}
                            className="px-2 py-1 rounded-lg text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                          >
                            Missed
                          </button>
                        )}
                        {isMissed && (
                          <button
                            type="button"
                            onClick={() => onRequestReschedule(task.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-violet-600 hover:bg-violet-700 cursor-pointer"
                          >
                            <RefreshCw size={11} /> Reschedule
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label="Delete task"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Weekly Overview + AI Recommendations */}
        <div className="space-y-5">
          {/* 7-Day Weekly Overview */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Weekly Study Overview</h3>
                <p className="text-[11px] text-slate-500">Next 7 days planned vs completed</p>
              </div>
              <TrendingUp size={16} className="text-cyan-600" />
            </div>

            <div className="grid grid-cols-7 gap-1.5 pt-2 items-end h-32">
              {weekly.map(day => {
                const plannedH = Math.max(6, Math.round((day.plannedMinutes / maxWeeklyMinutes) * 86));
                const doneH = day.plannedMinutes > 0
                  ? Math.round((day.completedMinutes / day.plannedMinutes) * plannedH)
                  : 0;
                return (
                  <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-mono text-slate-500">
                      {day.plannedMinutes > 0 ? `${Math.round(day.plannedMinutes / 60 * 10) / 10}h` : '–'}
                    </span>
                    <div
                      className="relative w-full max-w-[26px] rounded-t-lg bg-slate-100 overflow-hidden"
                      style={{ height: `${plannedH}px` }}
                      title={`${day.date}: ${day.completed}/${day.total} tasks (${day.plannedMinutes} min)`}
                    >
                      <div
                        className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-cyan-500 via-blue-500 to-violet-500 transition-all duration-300"
                        style={{ height: `${doneH}px` }}
                      />
                    </div>
                    <span className={`text-[10px] font-semibold ${day.isToday ? 'text-blue-700' : 'text-slate-500'}`}>
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Recommendations */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lightbulb size={16} className="text-violet-600" />
                <h3 className="text-sm font-bold text-slate-900">AI Study Recommendations</h3>
              </div>
              <button
                type="button"
                onClick={onRefreshRecommendations}
                disabled={refreshingRecs}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-50 px-2 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={11} className={refreshingRecs ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>

            {state.recommendations.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Add a few tasks or chapters and tap Refresh for tailored pacing tips.
              </p>
            ) : (
              <div className="space-y-2.5">
                {state.recommendations.slice(0, 4).map(rec => (
                  <div
                    key={rec.id}
                    className="p-3 rounded-xl bg-gradient-to-r from-violet-50/50 via-white to-cyan-50/40 border border-slate-200/70 space-y-1"
                  >
                    <p className="text-xs font-bold text-slate-900">{rec.title}</p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{rec.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom 2-column: Pending/Missed Queue + Upcoming Examinations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Pending & Missed Tasks</h3>
            <span className="text-[11px] font-medium text-slate-500">Top {pendingTasks.length}</span>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No pending tasks — nice work!</p>
          ) : (
            <div className="space-y-2">
              {pendingTasks.map(task => (
                <div
                  key={task.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    task.status === 'missed'
                      ? 'bg-rose-50/50 border-rose-200'
                      : 'bg-slate-50/50 border-slate-200/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {task.status === 'missed' && <AlertCircle size={13} className="text-rose-600 shrink-0" />}
                      <p className="text-xs font-semibold text-slate-900 truncate">{task.title}</p>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {task.date} • {task.startTime} • {task.subject}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {task.status === 'missed' ? (
                      <button
                        type="button"
                        onClick={() => onRequestReschedule(task.id)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-violet-600 hover:bg-violet-700 cursor-pointer"
                      >
                        Smart Reschedule
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleComplete(task.id)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                      >
                        Done
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Upcoming Examinations</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('exams')}
              className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Manage in Exam Mode →
            </button>
          </div>
          {upcomingExams.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-xs text-slate-500">No upcoming exam dates added yet.</p>
              <button
                type="button"
                onClick={() => onNavigateTab('exams')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-violet-700 bg-violet-50 border border-violet-200 hover:bg-violet-100 cursor-pointer"
              >
                Add Examination Date
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {upcomingExams.map(({ exam, days }) => (
                <div
                  key={exam.id}
                  className="p-3 rounded-xl border border-slate-200/80 bg-gradient-to-r from-white to-pink-50/35 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{exam.title}</p>
                    <p className="text-[11px] text-slate-500">{exam.subject} • {exam.examDate}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 border ${
                      days <= 3
                        ? 'bg-pink-50 text-pink-700 border-pink-200'
                        : days <= 7
                        ? 'bg-violet-50 text-violet-700 border-violet-200'
                        : 'bg-cyan-50 text-cyan-700 border-cyan-200'
                    }`}
                  >
                    {days === 0 ? 'Today' : `${days}d left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
