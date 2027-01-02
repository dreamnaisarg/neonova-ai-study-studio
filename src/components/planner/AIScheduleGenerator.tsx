import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import type {
  PlannerHomeworkInput,
  PlannerPreferences,
  PlannerScheduleInput,
  PlannerScheduleProposal,
  PlannerState
} from '../../types/neoplanner';
import { addDays, todayISO } from '../../lib/plannerEngine';

interface AIScheduleGeneratorProps {
  state: PlannerState;
  authToken: string | null;
  onApplyProposal: (proposal: PlannerScheduleProposal, updatedPrefs: Partial<PlannerPreferences>) => void;
}

const DEFAULT_SUBJECT_CHOICES = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Science',
  'English',
  'History',
  'Geography',
  'Computer Science',
  'Economics'
];

const GRADE_OPTIONS = Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`);

export default function AIScheduleGenerator({
  state,
  authToken,
  onApplyProposal
}: AIScheduleGeneratorProps) {
  const [grade, setGrade] = useState(state.preferences.grade || 'Grade 10');
  const [subjects, setSubjects] = useState<string[]>(state.preferences.subjects || ['Mathematics', 'Science', 'English']);
  const [customSubject, setCustomSubject] = useState('');
  const [difficultSubjects, setDifficultSubjects] = useState<string[]>(state.preferences.difficultSubjects || []);
  const [schoolStartTime, setSchoolStartTime] = useState(state.preferences.schoolStartTime || '08:00');
  const [schoolEndTime, setSchoolEndTime] = useState(state.preferences.schoolEndTime || '14:30');
  const [preferredStartTime, setPreferredStartTime] = useState(state.preferences.preferredStartTime || '16:30');
  const [dailyStudyHours, setDailyStudyHours] = useState(state.preferences.dailyStudyHours || 2.5);
  const [maxDailyHours, setMaxDailyHours] = useState(state.preferences.maxDailyHours || 4.5);
  const [daysToPlan, setDaysToPlan] = useState(7);

  const [completedText, setCompletedText] = useState(() =>
    state.chapters.filter(c => c.status === 'completed').map(c => `${c.subject}: ${c.title}`).join('\n')
  );
  const [incompleteText, setIncompleteText] = useState(() =>
    state.chapters.filter(c => c.status !== 'completed').map(c => `${c.subject}: ${c.title}`).join('\n')
  );

  const [exams, setExams] = useState<Array<{ subject: string; title: string; examDate: string }>>(() =>
    state.exams.map(e => ({ subject: e.subject, title: e.title, examDate: e.examDate }))
  );
  const [newExam, setNewExam] = useState({ subject: subjects[0] || 'Mathematics', title: '', examDate: addDays(todayISO(), 10) });

  const [homework, setHomework] = useState<PlannerHomeworkInput[]>([]);
  const [newHw, setNewHw] = useState<PlannerHomeworkInput>({
    title: '',
    subject: subjects[0] || 'Mathematics',
    dueDate: addDays(todayISO(), 2),
    estimatedMinutes: 40
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [proposal, setProposal] = useState<PlannerScheduleProposal | null>(null);

  const toggleSubject = (sub: string) => {
    setSubjects(prev => (prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]));
    setDifficultSubjects(prev => prev.filter(s => s !== sub || !subjects.includes(sub)));
  };

  const addCustomSubject = () => {
    const clean = customSubject.trim();
    if (!clean) return;
    if (!subjects.includes(clean)) setSubjects(prev => [...prev, clean]);
    setCustomSubject('');
  };

  const toggleDifficult = (sub: string) => {
    setDifficultSubjects(prev => (prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]));
  };

  const addExamRow = () => {
    if (!newExam.title.trim() || !newExam.examDate) return;
    setExams(prev => [...prev, { ...newExam, title: newExam.title.trim() }]);
    setNewExam({ subject: subjects[0] || 'Mathematics', title: '', examDate: addDays(todayISO(), 10) });
  };

  const addHwRow = () => {
    if (!newHw.title.trim()) return;
    setHomework(prev => [...prev, { ...newHw, title: newHw.title.trim() }]);
    setNewHw({ title: '', subject: subjects[0] || 'Mathematics', dueDate: addDays(todayISO(), 2), estimatedMinutes: 40 });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (subjects.length === 0) {
      setError('Select at least one subject to generate a study plan.');
      return;
    }
    setLoading(true);
    setProposal(null);

    const payload: PlannerScheduleInput = {
      grade,
      subjects,
      schoolStartTime,
      schoolEndTime,
      dailyStudyHours: Math.max(0.5, Math.min(6, dailyStudyHours)),
      maxDailyHours: Math.max(dailyStudyHours, Math.min(7.5, maxDailyHours)),
      preferredStartTime,
      difficultSubjects,
      completedChapters: completedText.split('\n').map(s => s.trim()).filter(Boolean),
      incompleteChapters: incompleteText.split('\n').map(s => s.trim()).filter(Boolean),
      exams,
      homeworkDeadlines: homework,
      startDate: todayISO(),
      daysToPlan
    };

    try {
      const res = await fetch('/api/planner/generate-schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
        },
        body: JSON.stringify({
          input: payload,
          existingTasks: state.tasks
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data.proposal) {
        setError(data?.error || 'Could not generate a schedule right now. Please try again.');
      } else {
        setProposal(data.proposal);
      }
    } catch {
      setError('Network error while generating your schedule. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmApply = () => {
    if (!proposal) return;
    onApplyProposal(proposal, {
      grade,
      subjects,
      difficultSubjects,
      schoolStartTime,
      schoolEndTime,
      preferredStartTime,
      dailyStudyHours,
      maxDailyHours
    });
    setProposal(null);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleGenerate} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">AI Study Schedule Generator</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Builds a realistic, non-overlapping plan after school hours. Shows a preview first — never overwrites existing tasks.
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200">
            Safe Preview Mode
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Grade & Plan Length */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Grade (1–12)</label>
            <select
              value={grade}
              onChange={e => setGrade(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              {GRADE_OPTIONS.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Available Study Hours / Day</label>
            <input
              type="number"
              min={0.5}
              max={6}
              step={0.5}
              value={dailyStudyHours}
              onChange={e => setDailyStudyHours(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Max Daily Overload Cap (hrs)</label>
            <input
              type="number"
              min={dailyStudyHours}
              max={7.5}
              step={0.5}
              value={maxDailyHours}
              onChange={e => setMaxDailyHours(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>
        </div>

        {/* School Timings & Days */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">School Start</label>
            <input
              type="time"
              value={schoolStartTime}
              onChange={e => setSchoolStartTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">School End</label>
            <input
              type="time"
              value={schoolEndTime}
              onChange={e => setSchoolEndTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Study Start</label>
            <input
              type="time"
              value={preferredStartTime}
              onChange={e => setPreferredStartTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Days to Plan</label>
            <select
              value={daysToPlan}
              onChange={e => setDaysToPlan(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {[3, 5, 7, 10, 14].map(d => (
                <option key={d} value={d}>{d} days</option>
              ))}
            </select>
          </div>
        </div>

        {/* Subjects & Difficult Subjects */}
        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-slate-700">Subjects</label>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set([...DEFAULT_SUBJECT_CHOICES, ...subjects])).map(sub => {
              const selected = subjects.includes(sub);
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => toggleSubject(sub)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 max-w-sm">
            <input
              type="text"
              value={customSubject}
              onChange={e => setCustomSubject(e.target.value)}
              placeholder="Add custom subject..."
              className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
              maxLength={40}
            />
            <button
              type="button"
              onClick={addCustomSubject}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              Add
            </button>
          </div>

          {subjects.length > 0 && (
            <div className="pt-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Difficult Subjects (get extra focus & earlier evening slots)
              </label>
              <div className="flex flex-wrap gap-2">
                {subjects.map(sub => {
                  const isDiff = difficultSubjects.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => toggleDifficult(sub)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        isDiff
                          ? 'bg-pink-50 text-pink-700 border-pink-300'
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-pink-200'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Chapters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Completed Chapters (one per line: Subject: Chapter)
            </label>
            <textarea
              value={completedText}
              onChange={e => setCompletedText(e.target.value)}
              rows={3}
              placeholder="Mathematics: Linear Equations&#10;Science: Light & Reflection"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-y"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Incomplete Chapters (prioritized first)
            </label>
            <textarea
              value={incompleteText}
              onChange={e => setIncompleteText(e.target.value)}
              rows={3}
              placeholder="Mathematics: Quadratic Equations&#10;Physics: Electricity"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-y"
            />
          </div>
        </div>

        {/* Exams & Homework */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-1">
          <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70">
            <p className="text-xs font-bold text-slate-800">Examination Dates</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Subject"
                value={newExam.subject}
                onChange={e => setNewExam({ ...newExam, subject: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <input
                type="text"
                placeholder="Exam title"
                value={newExam.title}
                onChange={e => setNewExam({ ...newExam, title: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={newExam.examDate}
                  onChange={e => setNewExam({ ...newExam, examDate: e.target.value })}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={addExamRow}
                  className="px-2.5 rounded-lg bg-violet-600 text-white hover:bg-violet-700 cursor-pointer"
                  aria-label="Add exam date"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
            {exams.length > 0 && (
              <div className="space-y-1.5">
                {exams.map((ex, i) => (
                  <div key={i} className="flex items-center justify-between text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                    <span className="truncate"><strong>{ex.subject}:</strong> {ex.title} ({ex.examDate})</span>
                    <button type="button" onClick={() => setExams(prev => prev.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70">
            <p className="text-xs font-bold text-slate-800">Homework & Assignment Deadlines</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Homework title"
                value={newHw.title}
                onChange={e => setNewHw({ ...newHw, title: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <input
                type="text"
                placeholder="Subject"
                value={newHw.subject}
                onChange={e => setNewHw({ ...newHw, subject: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={newHw.dueDate}
                  onChange={e => setNewHw({ ...newHw, dueDate: e.target.value })}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={addHwRow}
                  className="px-2.5 rounded-lg bg-cyan-600 text-white hover:bg-cyan-700 cursor-pointer"
                  aria-label="Add homework deadline"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
            {homework.length > 0 && (
              <div className="space-y-1.5">
                {homework.map((hw, i) => (
                  <div key={i} className="flex items-center justify-between text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                    <span className="truncate"><strong>{hw.subject}:</strong> {hw.title} (due {hw.dueDate})</span>
                    <button type="button" onClick={() => setHomework(prev => prev.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:opacity-95 shadow-sm transition-opacity cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {loading ? 'Generating Preview...' : 'Generate Personalized Preview'}
          </button>
        </div>
      </form>

      {/* Preview Proposal */}
      {proposal && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border-2 border-blue-200 shadow-sm overflow-hidden"
        >
          <div className="px-5 py-4 bg-gradient-to-r from-cyan-50 via-blue-50 to-violet-50 border-b border-blue-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Schedule Preview ({proposal.tasks.length} new tasks)</h3>
              <p className="text-xs text-slate-600 mt-0.5">{proposal.summary}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setProposal(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                Discard Preview
              </button>
              <button
                type="button"
                onClick={handleConfirmApply}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:opacity-95 cursor-pointer"
              >
                <CheckCircle2 size={14} /> Add to Schedule (Keep Existing)
              </button>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {proposal.warnings.length > 0 && (
              <div className="space-y-1.5">
                {proposal.warnings.map((w, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
              {proposal.tasks.map(t => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{t.title}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-violet-700 shrink-0">
                      {t.subject}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-blue-700">
                    {t.date} • {t.startTime}–{t.endTime} ({t.durationMinutes} min)
                  </p>
                  {t.notes && <p className="text-[11px] text-slate-500">{t.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
