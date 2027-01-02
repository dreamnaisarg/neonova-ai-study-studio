import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CalendarClock, CheckCircle2, Plus, Sparkles, Trash2 } from 'lucide-react';
import type {
  PlannerChapter,
  PlannerExam,
  PlannerPreferences,
  PlannerScheduleProposal,
  PlannerTask
} from '../../types/neoplanner';
import {
  addDays,
  daysUntil,
  generateExamRevisionTasks,
  makeId,
  normalizeTextKey,
  todayISO
} from '../../lib/plannerEngine';

interface ExamModePanelProps {
  exams: PlannerExam[];
  chapters: PlannerChapter[];
  tasks: PlannerTask[];
  preferences: PlannerPreferences;
  onAddExam: (exam: PlannerExam) => void;
  onDeleteExam: (examId: string) => void;
  onApplyRevisionProposal: (proposal: PlannerScheduleProposal) => void;
}

export default function ExamModePanel({
  exams,
  chapters,
  tasks,
  preferences,
  onAddExam,
  onDeleteExam,
  onApplyRevisionProposal
}: ExamModePanelProps) {
  const [subject, setSubject] = useState(preferences.subjects[0] || 'Mathematics');
  const [title, setTitle] = useState('');
  const [examDate, setExamDate] = useState(addDays(todayISO(), 10));
  const [priority, setPriority] = useState<PlannerExam['priority']>('high');
  const [targetHours, setTargetHours] = useState(8);
  const [chaptersText, setChaptersText] = useState('');
  const [formError, setFormError] = useState('');
  const [preview, setPreview] = useState<{ examTitle: string; proposal: PlannerScheduleProposal } | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!subject.trim() || !title.trim() || !examDate) {
      setFormError('Fill in subject, exam title, and exam date.');
      return;
    }
    const nowIso = new Date().toISOString();
    onAddExam({
      id: makeId('exam'),
      subject: subject.trim(),
      title: title.trim(),
      examDate,
      chapters: chaptersText.split(',').map(s => s.trim()).filter(Boolean),
      priority,
      targetHours: Math.max(1, Math.min(60, Number(targetHours) || 6)),
      createdAt: nowIso,
      updatedAt: nowIso
    });
    setTitle('');
    setChaptersText('');
  };

  const handleBuildRevisionPlan = (exam: PlannerExam) => {
    const proposal = generateExamRevisionTasks(exam, chapters, preferences, tasks);
    setPreview({ examTitle: exam.title, proposal });
  };

  const sortedExams = [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate));

  return (
    <div className="space-y-5">
      {/* Add Exam */}
      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3.5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Examination Mode</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Track exam countdowns, prioritize unfinished chapters, and generate conflict-free revision plans.
          </p>
        </div>
        {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="text"
            list="exam-subjects-list"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            placeholder="Subject"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            maxLength={48}
          />
          <datalist id="exam-subjects-list">
            {preferences.subjects.map(s => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Exam name (e.g., Unit Test 2)"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            maxLength={100}
          />
          <input
            type="date"
            value={examDate}
            onChange={e => setExamDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            required
          />
          <select
            value={priority}
            onChange={e => setPriority(e.target.value as PlannerExam['priority'])}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
            <option value="critical">Critical Priority</option>
          </select>
          <input
            type="number"
            min={1}
            max={60}
            value={targetHours}
            onChange={e => setTargetHours(Number(e.target.value))}
            placeholder="Target hrs"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={chaptersText}
            onChange={e => setChaptersText(e.target.value)}
            placeholder="Optional chapters (comma-separated) — otherwise uses your Chapter Manager automatically"
            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-95 cursor-pointer shrink-0"
          >
            <Plus size={14} /> Add Exam
          </button>
        </div>
      </form>

      {/* Revision Preview Banner */}
      {preview && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border-2 border-violet-200 shadow-sm overflow-hidden"
        >
          <div className="px-5 py-3.5 bg-gradient-to-r from-violet-50 to-pink-50 border-b border-violet-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900">Revision Plan Preview: {preview.examTitle}</p>
              <p className="text-xs text-slate-600">{preview.proposal.summary}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyRevisionProposal(preview.proposal);
                  setPreview(null);
                }}
                disabled={preview.proposal.tasks.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 size={13} /> Confirm & Add Sessions
              </button>
            </div>
          </div>
          <div className="p-4 space-y-2.5">
            {preview.proposal.warnings.map((w, i) => (
              <div key={i} className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
                <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {preview.proposal.tasks.map(t => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <p className="text-xs font-bold text-slate-900">{t.title}</p>
                  <p className="text-[11px] font-mono text-violet-700">{t.date} • {t.startTime}–{t.endTime} ({t.durationMinutes} min)</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Exam Cards */}
      {sortedExams.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <CalendarClock size={26} className="mx-auto text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">No examinations scheduled yet</p>
          <p className="text-xs text-slate-500">Add an exam date above to unlock countdowns and smart revision schedules.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedExams.map(exam => {
            const left = daysUntil(exam.examDate);
            const subChapters = chapters.filter(
              c => normalizeTextKey(c.subject) === normalizeTextKey(exam.subject)
            );
            const doneCount = subChapters.filter(c => c.status === 'completed').length;
            const unfinished = subChapters.filter(c => c.status !== 'completed');
            const readiness = subChapters.length > 0 ? Math.round((doneCount / subChapters.length) * 100) : 0;

            return (
              <div
                key={exam.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-violet-700 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-md">
                      {exam.subject}
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 mt-1.5 truncate">{exam.title}</h4>
                    <p className="text-xs text-slate-500">{exam.examDate} • Target {exam.targetHours}h prep</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-extrabold border ${
                        left < 0
                          ? 'bg-slate-100 text-slate-500 border-slate-200'
                          : left <= 3
                          ? 'bg-pink-50 text-pink-700 border-pink-200'
                          : left <= 7
                          ? 'bg-violet-50 text-violet-700 border-violet-200'
                          : 'bg-cyan-50 text-cyan-700 border-cyan-200'
                      }`}
                    >
                      {left < 0 ? 'Past' : left === 0 ? 'Today' : `${left}d left`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Delete ${exam.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Syllabus Readiness */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                    <span>Syllabus readiness</span>
                    <span>{subChapters.length > 0 ? `${doneCount}/${subChapters.length} (${readiness}%)` : 'No chapters tracked'}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 transition-all"
                      style={{ width: `${readiness}%` }}
                    />
                  </div>
                </div>

                {unfinished.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-pink-700">
                      Priority unfinished chapters ({unfinished.length}):
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      {unfinished.slice(0, 3).map(c => c.title).join(', ')}
                      {unfinished.length > 3 ? ` +${unfinished.length - 3} more` : ''}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleBuildRevisionPlan(exam)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 via-violet-600 to-pink-500 hover:opacity-95 cursor-pointer"
                >
                  <Sparkles size={13} /> Generate Revision Schedule
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
