import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Circle, Clock, Filter, Plus, Trash2 } from 'lucide-react';
import type {
  ChapterDifficulty,
  ChapterStatus,
  PlannerChapter,
  RevisionStatus
} from '../../types/neoplanner';
import { makeChapterDedupeKey, makeId } from '../../lib/plannerEngine';

interface ChapterManagerProps {
  chapters: PlannerChapter[];
  defaultSubjects: string[];
  onAddChapter: (chapter: PlannerChapter) => void;
  onUpdateChapter: (chapterId: string, patch: Partial<PlannerChapter>) => void;
  onDeleteChapter: (chapterId: string) => void;
}

const STATUS_OPTIONS: { id: ChapterStatus; label: string }[] = [
  { id: 'not_started', label: 'Not Started' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' }
];

const DIFFICULTY_OPTIONS: { id: ChapterDifficulty; label: string; style: string }[] = [
  { id: 'easy', label: 'Easy', style: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { id: 'medium', label: 'Medium', style: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'hard', label: 'Hard', style: 'bg-pink-50 text-pink-700 border-pink-200' }
];

const REVISION_OPTIONS: { id: RevisionStatus; label: string }[] = [
  { id: 'not_revised', label: 'Not Revised' },
  { id: 'first_pass', label: '1st Pass' },
  { id: 'revised', label: 'Revised' },
  { id: 'mastered', label: 'Mastered' }
];

export default function ChapterManager({
  chapters,
  defaultSubjects,
  onAddChapter,
  onUpdateChapter,
  onDeleteChapter
}: ChapterManagerProps) {
  const [subject, setSubject] = useState(defaultSubjects[0] || 'Mathematics');
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<ChapterDifficulty>('medium');
  const [formError, setFormError] = useState('');

  const [filterSubject, setFilterSubject] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | ChapterStatus>('all');
  const [filterDifficulty, setFilterDifficulty] = useState<'all' | ChapterDifficulty>('all');

  const allSubjects = useMemo(() => {
    const s = new Set([...defaultSubjects, ...chapters.map(c => c.subject)]);
    return Array.from(s).filter(Boolean).sort();
  }, [defaultSubjects, chapters]);

  const filtered = useMemo(() => {
    return chapters.filter(c => {
      if (filterSubject !== 'all' && c.subject !== filterSubject) return false;
      if (filterStatus !== 'all' && c.status !== filterStatus) return false;
      if (filterDifficulty !== 'all' && c.difficulty !== filterDifficulty) return false;
      return true;
    });
  }, [chapters, filterSubject, filterStatus, filterDifficulty]);

  const grouped = useMemo(() => {
    const map = new Map<string, PlannerChapter[]>();
    for (const ch of filtered) {
      const list = map.get(ch.subject) || [];
      list.push(ch);
      map.set(ch.subject, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  const overallStats = useMemo(() => {
    const total = chapters.length;
    const completed = chapters.filter(c => c.status === 'completed').length;
    const mastered = chapters.filter(c => c.revisionStatus === 'mastered').length;
    const hardOpen = chapters.filter(c => c.difficulty === 'hard' && c.status !== 'completed').length;
    return { total, completed, mastered, hardOpen, percent: total > 0 ? Math.round((completed / total) * 100) : 0 };
  }, [chapters]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanSub = subject.trim();
    const cleanTitle = title.trim();
    if (!cleanSub || !cleanTitle) {
      setFormError('Enter both subject and chapter title.');
      return;
    }
    const dedupeKey = makeChapterDedupeKey(cleanSub, cleanTitle);
    if (chapters.some(c => c.dedupeKey === dedupeKey)) {
      setFormError('This chapter is already listed under this subject.');
      return;
    }
    onAddChapter({
      id: makeId('ch'),
      dedupeKey,
      subject: cleanSub,
      title: cleanTitle,
      status: 'not_started',
      difficulty,
      revisionStatus: 'not_revised',
      updatedAt: new Date().toISOString()
    });
    setTitle('');
  };

  const cycleStatus = (ch: PlannerChapter) => {
    const order: ChapterStatus[] = ['not_started', 'in_progress', 'completed'];
    const next = order[(order.indexOf(ch.status) + 1) % order.length];
    onUpdateChapter(ch.id, { status: next });
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total Chapters</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{overallStats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Syllabus Done</p>
          <p className="text-2xl font-extrabold text-blue-700 mt-1">{overallStats.percent}%</p>
          <p className="text-[11px] text-slate-500">{overallStats.completed}/{overallStats.total} completed</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Mastered Revision</p>
          <p className="text-2xl font-extrabold text-violet-700 mt-1">{overallStats.mastered}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Hard Unfinished</p>
          <p className="text-2xl font-extrabold text-pink-600 mt-1">{overallStats.hardOpen}</p>
        </div>
      </div>

      {/* Add Chapter Form */}
      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Add Syllabus Chapter</h3>
        {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="text"
            list="chapter-subject-list"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            placeholder="Subject"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            maxLength={48}
          />
          <datalist id="chapter-subject-list">
            {allSubjects.map(s => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Chapter title (e.g., Electrostatics)"
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs"
            maxLength={120}
          />
          <div className="flex gap-2">
            <select
              value={difficulty}
              onChange={e => setDifficulty(e.target.value as ChapterDifficulty)}
              className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              {DIFFICULTY_OPTIONS.map(d => (
                <option key={d.id} value={d.id}>{d.label}</option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-95 cursor-pointer shrink-0"
            >
              <Plus size={14} /> Add
            </button>
          </div>
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 bg-white rounded-2xl border border-slate-200/80 px-4 py-3">
        <Filter size={14} className="text-slate-400" />
        <select
          value={filterSubject}
          onChange={e => setFilterSubject(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50"
        >
          <option value="all">All Subjects</option>
          {allSubjects.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value as 'all' | ChapterStatus)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map(s => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
        <select
          value={filterDifficulty}
          onChange={e => setFilterDifficulty(e.target.value as 'all' | ChapterDifficulty)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50"
        >
          <option value="all">All Difficulties</option>
          {DIFFICULTY_OPTIONS.map(d => (
            <option key={d.id} value={d.id}>{d.label}</option>
          ))}
        </select>
      </div>

      {/* Grouped Subject Lists */}
      {grouped.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <BookOpen size={24} className="mx-auto text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">No chapters match your view</p>
          <p className="text-xs text-slate-500">Add your syllabus chapters above to track completion and revision passes.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([sub, list]) => {
            const done = list.filter(c => c.status === 'completed').length;
            const pct = Math.round((done / list.length) * 100);
            return (
              <div key={sub} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{sub}</h4>
                    <span className="text-[11px] font-medium text-slate-500">({done}/{list.length} done)</span>
                  </div>
                  <div className="flex items-center gap-2.5 w-full sm:w-48">
                    <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-blue-700 w-9 text-right">{pct}%</span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {list.map(ch => (
                    <div key={ch.id} className="px-5 py-3 flex flex-col md:flex-row md:items-center gap-3">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => cycleStatus(ch)}
                          className="shrink-0 cursor-pointer"
                          title="Click to cycle status"
                          aria-label={`Cycle status for ${ch.title}`}
                        >
                          {ch.status === 'completed' ? (
                            <CheckCircle2 size={18} className="text-emerald-600" />
                          ) : ch.status === 'in_progress' ? (
                            <Clock size={18} className="text-blue-600" />
                          ) : (
                            <Circle size={18} className="text-slate-300" />
                          )}
                        </button>
                        <span className={`text-xs font-semibold truncate ${ch.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                          {ch.title}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={ch.status}
                          onChange={e => onUpdateChapter(ch.id, { status: e.target.value as ChapterStatus })}
                          className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-medium bg-white"
                          aria-label="Chapter status"
                        >
                          {STATUS_OPTIONS.map(s => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                          ))}
                        </select>

                        <select
                          value={ch.difficulty}
                          onChange={e => onUpdateChapter(ch.id, { difficulty: e.target.value as ChapterDifficulty })}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-semibold ${
                            DIFFICULTY_OPTIONS.find(d => d.id === ch.difficulty)?.style || ''
                          }`}
                          aria-label="Chapter difficulty"
                        >
                          {DIFFICULTY_OPTIONS.map(d => (
                            <option key={d.id} value={d.id}>{d.label}</option>
                          ))}
                        </select>

                        <select
                          value={ch.revisionStatus}
                          onChange={e =>
                            onUpdateChapter(ch.id, {
                              revisionStatus: e.target.value as RevisionStatus,
                              lastRevisedAt: e.target.value !== 'not_revised' ? new Date().toISOString() : undefined
                            })
                          }
                          className="px-2 py-1 rounded-lg border border-violet-200 bg-violet-50/70 text-violet-800 text-[11px] font-medium"
                          aria-label="Revision status"
                        >
                          {REVISION_OPTIONS.map(r => (
                            <option key={r.id} value={r.id}>{r.label}</option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => onDeleteChapter(ch.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label={`Delete ${ch.title}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
