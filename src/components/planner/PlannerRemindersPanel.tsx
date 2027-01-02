import React from 'react';
import { Bell, BookOpen, CalendarClock, FileText, Info, RefreshCw, Smartphone, Trash2 } from 'lucide-react';
import type { PlannerPreferences, PlannerReminder, ReminderTargetType } from '../../types/neoplanner';

interface PlannerRemindersPanelProps {
  preferences: PlannerPreferences;
  reminders: PlannerReminder[];
  onUpdatePreferences: (patch: Partial<PlannerPreferences>) => void;
  onDismissReminder: (reminderId: string) => void;
  onRefreshReminders: () => void;
  onSyncWidgetsNow: () => void;
}

const TYPE_META: Record<ReminderTargetType, { label: string; style: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = {
  study_session: { label: 'Study Session', style: 'bg-cyan-50 text-cyan-800 border-cyan-200', icon: BookOpen },
  homework: { label: 'Homework Deadline', style: 'bg-blue-50 text-blue-800 border-blue-200', icon: FileText },
  exam: { label: 'Exam Prep', style: 'bg-pink-50 text-pink-800 border-pink-200', icon: CalendarClock },
  revision: { label: 'Scheduled Revision', style: 'bg-violet-50 text-violet-800 border-violet-200', icon: RefreshCw }
};

export default function PlannerRemindersPanel({
  preferences,
  reminders,
  onUpdatePreferences,
  onDismissReminder,
  onRefreshReminders,
  onSyncWidgetsNow
}: PlannerRemindersPanelProps) {
  const active = reminders.filter(r => r.status !== 'dismissed');
  const dismissedCount = reminders.filter(r => r.status === 'dismissed').length;

  return (
    <div className="space-y-5">
      {/* Preferences Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-violet-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Reminder Preferences</h3>
              <p className="text-[11px] text-slate-500">Covers study sessions, homework deadlines, exams, and revision.</p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.remindersEnabled}
              onChange={e => onUpdatePreferences({ remindersEnabled: e.target.checked })}
              className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            Enabled
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1 block">
            <span className="text-[11px] font-semibold text-slate-600">Study Session Lead (min)</span>
            <input
              type="number"
              min={5}
              max={180}
              value={preferences.studyReminderLeadMin}
              onChange={e => onUpdatePreferences({ studyReminderLeadMin: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-semibold text-slate-600">Homework Lead (min)</span>
            <input
              type="number"
              min={15}
              max={1440}
              value={preferences.homeworkReminderLeadMin}
              onChange={e => onUpdatePreferences({ homeworkReminderLeadMin: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-semibold text-slate-600">Exam Alert (days before)</span>
            <input
              type="number"
              min={1}
              max={14}
              value={preferences.examReminderDaysBefore}
              onChange={e => onUpdatePreferences({ examReminderDaysBefore: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </label>

          <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-700 cursor-pointer self-end">
            <input
              type="checkbox"
              checked={preferences.revisionRemindersEnabled}
              onChange={e => onUpdatePreferences({ revisionRemindersEnabled: e.target.checked })}
              className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            Revision reminders
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={onRefreshReminders}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 cursor-pointer"
          >
            <RefreshCw size={13} /> Rebuild Queue
          </button>
          <button
            type="button"
            onClick={onSyncWidgetsNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-violet-700 bg-violet-50 border border-violet-200 hover:bg-violet-100 cursor-pointer"
          >
            <Smartphone size={13} /> Sync Android Study Widget
          </button>
        </div>
      </div>

      {/* Reminder Queue */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Queued Reminders ({active.length})</h3>
          {dismissedCount > 0 && (
            <span className="text-[11px] text-slate-400">{dismissedCount} dismissed</span>
          )}
        </div>

        {active.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <Bell size={22} className="mx-auto text-slate-300" />
            <p className="text-xs font-semibold text-slate-600">No upcoming reminders queued</p>
            <p className="text-[11px] text-slate-400">Add tasks or exam dates to populate your reminder queue automatically.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {active.map(rem => {
              const meta = TYPE_META[rem.targetType];
              const Icon = meta.icon;
              const triggerText = new Date(rem.triggerAt).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });
              return (
                <div key={rem.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${meta.style}`}>
                        <Icon size={11} /> {meta.label}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">{triggerText}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-900">{rem.title}</p>
                    <p className="text-[11px] text-slate-600">{rem.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDismissReminder(rem.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                    aria-label="Dismiss reminder"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
