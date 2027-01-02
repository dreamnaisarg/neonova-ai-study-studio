import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Calendar, Clock, Plus, X } from 'lucide-react';
import type { PlannerPriority, PlannerTask, PlannerTaskType } from '../../types/neoplanner';
import { makeId, makeTaskDedupeKey, minutesToTime, timeToMinutes, todayISO } from '../../lib/plannerEngine';

interface QuickAddTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTask: (task: PlannerTask) => void;
  existingTasks: PlannerTask[];
  defaultSubjects: string[];
  defaultStartTime?: string;
  editingTask?: PlannerTask | null;
}

const TASK_TYPES: { id: PlannerTaskType; label: string }[] = [
  { id: 'study', label: 'Study Session' },
  { id: 'homework', label: 'Homework' },
  { id: 'revision', label: 'Revision' },
  { id: 'exam_prep', label: 'Exam Prep' },
  { id: 'mock_test', label: 'Mock Test' }
];

const PRIORITIES: { id: PlannerPriority; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'critical', label: 'Critical' }
];

export default function QuickAddTaskModal({
  isOpen,
  onClose,
  onSaveTask,
  existingTasks,
  defaultSubjects,
  defaultStartTime = '17:00',
  editingTask
}: QuickAddTaskModalProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(defaultSubjects[0] || 'Mathematics');
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState(defaultStartTime);
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [type, setType] = useState<PlannerTaskType>('study');
  const [priority, setPriority] = useState<PlannerPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingTask) {
      setTitle(editingTask.title);
      setSubject(editingTask.subject);
      setDate(editingTask.date);
      setStartTime(editingTask.startTime);
      setDurationMinutes(editingTask.durationMinutes);
      setType(editingTask.type);
      setPriority(editingTask.priority);
      setDeadline(editingTask.deadline || '');
      setNotes(editingTask.notes || '');
      setReminderEnabled(editingTask.reminderEnabled);
    } else {
      setTitle('');
      setSubject(defaultSubjects[0] || 'Mathematics');
      setDate(todayISO());
      setStartTime(defaultStartTime || '17:00');
      setDurationMinutes(45);
      setType('study');
      setPriority('medium');
      setDeadline('');
      setNotes('');
      setReminderEnabled(true);
    }
  }, [isOpen, editingTask, defaultSubjects, defaultStartTime]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanSubject = subject.trim();
    if (!cleanTitle) {
      setError('Please enter a task title.');
      return;
    }
    if (!cleanSubject) {
      setError('Please enter a subject.');
      return;
    }
    const dedupeKey = makeTaskDedupeKey({
      subject: cleanSubject,
      title: cleanTitle,
      date,
      type
    });

    const isDuplicate = existingTasks.some(
      t => t.dedupeKey === dedupeKey && t.id !== editingTask?.id && t.status !== 'rescheduled'
    );
    if (isDuplicate) {
      setError('A matching task for this subject, date, and type already exists in your schedule.');
      return;
    }

    const dur = Math.max(15, Math.min(180, Number(durationMinutes) || 45));
    const startMin = timeToMinutes(startTime, 17 * 60);
    const endTime = minutesToTime(Math.min(23 * 60 + 55, startMin + dur));
    const nowIso = new Date().toISOString();

    const task: PlannerTask = {
      id: editingTask?.id || makeId('task'),
      dedupeKey,
      title: cleanTitle,
      subject: cleanSubject,
      chapterId: editingTask?.chapterId,
      date,
      startTime: minutesToTime(startMin),
      endTime,
      durationMinutes: dur,
      type,
      priority,
      status: editingTask?.status || 'pending',
      deadline: deadline || undefined,
      notes: notes.trim() || undefined,
      source: editingTask?.source || 'manual',
      reminderEnabled,
      createdAt: editingTask?.createdAt || nowIso,
      updatedAt: nowIso
    };
    onSaveTask(task);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingTask ? 'Edit Study Task' : 'Quick Add Study Task'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-cyan-50/70 via-blue-50/60 to-violet-50/70">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingTask ? 'Edit Study Task' : 'Quick Add Task'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Duplicate tasks on the same day are blocked automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
              {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g., Quadratic Equations Exercise 4.2"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  maxLength={120}
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
                  <input
                    type="text"
                    list="neoplanner-subjects-list"
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="Mathematics"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                    maxLength={48}
                  />
                  <datalist id="neoplanner-subjects-list">
                    {defaultSubjects.map(s => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Task Type</label>
                  <select
                    value={type}
                    onChange={e => setType(e.target.value as PlannerTaskType)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  >
                    {TASK_TYPES.map(t => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
                    <Calendar size={12} className="text-cyan-600" /> Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                    required
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
                    <Clock size={12} className="text-blue-600" /> Start Time
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min={15}
                    max={180}
                    step={5}
                    value={durationMinutes}
                    onChange={e => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as PlannerPriority)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  >
                    {PRIORITIES.map(p => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Deadline (optional)</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={e => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes (optional)</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={2}
                  maxLength={320}
                  placeholder="Key formulas, pages, or submission link..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 resize-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={e => setReminderEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                />
                Queue a study reminder for this session
              </label>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:opacity-95 shadow-sm transition-opacity cursor-pointer"
                >
                  <Plus size={14} />
                  {editingTask ? 'Save Changes' : 'Add to Schedule'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
