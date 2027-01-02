import type {
  PlannerChapter,
  PlannerExam,
  PlannerPreferences,
  PlannerRecommendation,
  PlannerReminder,
  PlannerScheduleInput,
  PlannerScheduleProposal,
  PlannerState,
  PlannerTask,
  RescheduleProposal
} from '../types/neoplanner';

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = (dateStr || todayISO()).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, '0');
  const rd = String(dt.getDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function daysUntil(dateStr: string): number {
  const [ty, tm, td] = todayISO().split('-').map(Number);
  const [y, m, d] = (dateStr || todayISO()).split('-').map(Number);
  const start = new Date(ty, tm - 1, td).getTime();
  const target = new Date(y, (m || 1) - 1, d || 1).getTime();
  return Math.round((target - start) / 86400000);
}

export function timeToMinutes(hhmm: string, fallback = 990): number {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm.trim())) return fallback;
  const [h, m] = hhmm.trim().split(':').map(Number);
  return Math.max(0, Math.min(23, h)) * 60 + Math.max(0, Math.min(59, m));
}

export function minutesToTime(totalMin: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMin)));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function normalizeTextKey(value: string): string {
  return (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function makeTaskDedupeKey(params: {
  subject: string;
  title: string;
  date: string;
  type: string;
}): string {
  return `${normalizeTextKey(params.subject)}|${normalizeTextKey(params.title)}|${params.date}|${params.type}`;
}

export function makeChapterDedupeKey(subject: string, title: string): string {
  return `${normalizeTextKey(subject)}|${normalizeTextKey(title)}`;
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultPreferences(grade = 'Grade 10', subjects?: string[]): PlannerPreferences {
  return {
    grade,
    subjects: subjects && subjects.length > 0 ? subjects.slice(0, 8) : ['Mathematics', 'Science', 'English'],
    schoolStartTime: '08:00',
    schoolEndTime: '14:30',
    dailyStudyHours: 2.5,
    maxDailyHours: 4.5,
    preferredStartTime: '16:30',
    difficultSubjects: ['Mathematics'],
    remindersEnabled: true,
    studyReminderLeadMin: 15,
    homeworkReminderLeadMin: 120,
    examReminderDaysBefore: 3,
    revisionRemindersEnabled: true
  };
}

export function createEmptyPlannerState(grade = 'Grade 10', subjects?: string[]): PlannerState {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    preferences: createDefaultPreferences(grade, subjects),
    tasks: [],
    chapters: [],
    exams: [],
    reminders: [],
    recommendations: []
  };
}

export function calculateDailyCompletion(tasks: PlannerTask[], dateStr: string = todayISO()) {
  const dayTasks = tasks.filter(t => t.date === dateStr && t.status !== 'rescheduled');
  const completed = dayTasks.filter(t => t.status === 'completed').length;
  const pending = dayTasks.filter(t => t.status === 'pending').length;
  const missed = dayTasks.filter(t => t.status === 'missed').length;
  const total = dayTasks.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const plannedMinutes = dayTasks.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
  const completedMinutes = dayTasks
    .filter(t => t.status === 'completed')
    .reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
  return { total, completed, pending, missed, percent, plannedMinutes, completedMinutes, dayTasks };
}

export interface DayOverview {
  date: string;
  label: string;
  isToday: boolean;
  total: number;
  completed: number;
  missed: number;
  plannedMinutes: number;
  completedMinutes: number;
  percent: number;
}

export function calculateWeeklyOverview(tasks: PlannerTask[], startDate: string = todayISO()): DayOverview[] {
  const today = todayISO();
  const days: DayOverview[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(startDate, i);
    const [y, m, d] = date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const label = dt.toLocaleDateString(undefined, { weekday: 'short' });
    const stats = calculateDailyCompletion(tasks, date);
    days.push({
      date,
      label,
      isToday: date === today,
      total: stats.total,
      completed: stats.completed,
      missed: stats.missed,
      plannedMinutes: stats.plannedMinutes,
      completedMinutes: stats.completedMinutes,
      percent: stats.percent
    });
  }
  return days;
}

export function hasOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function findNextAvailableSlot(params: {
  date: string;
  durationMinutes: number;
  existingTasks: PlannerTask[];
  preferences: PlannerPreferences;
  excludeTaskId?: string;
  enforceMaxCap?: boolean;
}): { startTime: string; endTime: string; startMin: number; endMin: number } | null {
  const { date, durationMinutes, existingTasks, preferences, excludeTaskId, enforceMaxCap = true } = params;
  const maxMinutes = Math.round(Math.max(1, preferences.maxDailyHours || 4.5) * 60);
  const schoolStart = timeToMinutes(preferences.schoolStartTime, 8 * 60);
  const schoolEnd = timeToMinutes(preferences.schoolEndTime, 14 * 60 + 30);
  const prefStart = Math.max(schoolEnd + 30, timeToMinutes(preferences.preferredStartTime, 16 * 60 + 30));
  const latestEnd = 22 * 60;

  const dayActive = existingTasks
    .filter(t => t.date === date && t.id !== excludeTaskId && t.status !== 'rescheduled' && t.status !== 'missed')
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const usedMinutes = dayActive.reduce((sum, t) => sum + (t.durationMinutes || 0), 0);
  if (enforceMaxCap && usedMinutes + durationMinutes > maxMinutes) {
    return null;
  }

  // Try candidate slots every 15 minutes starting from preferred study time after school
  for (let start = prefStart; start + durationMinutes <= latestEnd; start += 15) {
    const end = start + durationMinutes;
    if (hasOverlap(start, end, schoolStart, schoolEnd)) continue;
    const conflict = dayActive.some(t => {
      const tStart = timeToMinutes(t.startTime);
      const tEnd = timeToMinutes(t.endTime, tStart + (t.durationMinutes || 30));
      return hasOverlap(start, end, tStart - 5, tEnd + 5);
    });
    if (!conflict) {
      return {
        startTime: minutesToTime(start),
        endTime: minutesToTime(end),
        startMin: start,
        endMin: end
      };
    }
  }
  return null;
}

export function buildLocalRecommendations(state: PlannerState): PlannerRecommendation[] {
  const recs: PlannerRecommendation[] = [];
  const today = todayISO();
  const todayStats = calculateDailyCompletion(state.tasks, today);
  const missedCount = state.tasks.filter(t => t.status === 'missed').length;
  const hardIncomplete = state.chapters.filter(c => c.difficulty === 'hard' && c.status !== 'completed');
  const soonExams = state.exams
    .map(e => ({ exam: e, days: daysUntil(e.examDate) }))
    .filter(x => x.days >= 0 && x.days <= 14)
    .sort((a, b) => a.days - b.days);

  if (missedCount > 0) {
    recs.push({
      id: makeId('rec'),
      title: `Recover ${missedCount} missed session${missedCount === 1 ? '' : 's'}`,
      body: 'Use Smart Reschedule to place missed sessions into open slots without exceeding your daily study cap.',
      category: 'pace',
      priority: 'high',
      createdAt: new Date().toISOString()
    });
  }

  if (soonExams.length > 0) {
    const next = soonExams[0];
    const unfin = state.chapters.filter(
      c => c.subject.toLowerCase() === next.exam.subject.toLowerCase() && c.status !== 'completed'
    ).length;
    recs.push({
      id: makeId('rec'),
      title: `${next.exam.subject} exam in ${next.days === 0 ? 'today' : `${next.days} day${next.days === 1 ? '' : 's'}`}`,
      body: unfin > 0
        ? `You still have ${unfin} unfinished chapter${unfin === 1 ? '' : 's'} in ${next.exam.subject}. Open Exam Mode to prioritize them first.`
        : `Your ${next.exam.subject} chapters are complete — schedule a timed mock test and quick revision pass.`,
      category: 'exam',
      priority: next.days <= 5 ? 'high' : 'medium',
      createdAt: new Date().toISOString()
    });
  }

  if (hardIncomplete.length > 0) {
    recs.push({
      id: makeId('rec'),
      title: `Tackle "${hardIncomplete[0].title}" when fresh`,
      body: `Hard chapters like ${hardIncomplete[0].subject}: ${hardIncomplete[0].title} stick best in your first evening study block followed by a 10-minute break.`,
      category: 'subject',
      priority: 'medium',
      createdAt: new Date().toISOString()
    });
  }

  if (todayStats.total > 0 && todayStats.percent >= 80) {
    recs.push({
      id: makeId('rec'),
      title: 'Strong daily momentum',
      body: `You completed ${todayStats.percent}% of today's plan. Take a short break and review one flashcard or summary before resting.`,
      category: 'wellbeing',
      priority: 'low',
      createdAt: new Date().toISOString()
    });
  }

  if (recs.length === 0) {
    recs.push({
      id: makeId('rec'),
      title: 'Keep your schedule realistic',
      body: 'Use the AI Study Schedule Generator to plan balanced 45–60 minute blocks after school with built-in breaks and exam priority.',
      category: 'pace',
      priority: 'low',
      createdAt: new Date().toISOString()
    });
  }

  return recs.slice(0, 4);
}

export function generateSmartFallbackSchedule(
  input: PlannerScheduleInput,
  existingTasks: PlannerTask[]
): PlannerScheduleProposal {
  const subjects = input.subjects.length > 0 ? input.subjects : ['Mathematics', 'Science', 'English'];
  const difficultSet = new Set(input.difficultSubjects.map(s => normalizeTextKey(s)));
  const startDate = input.startDate || todayISO();
  const daysToPlan = Math.max(1, Math.min(14, Math.round(input.daysToPlan || 7)));
  const dailyMinutesTarget = Math.round(Math.max(0.5, Math.min(6, input.dailyStudyHours || 2.5)) * 60);
  const maxDailyMinutes = Math.round(Math.max(input.dailyStudyHours || 2.5, Math.min(7, input.maxDailyHours || 4.5)) * 60);

  const prefs: PlannerPreferences = {
    ...createDefaultPreferences(input.grade, subjects),
    schoolStartTime: input.schoolStartTime || '08:00',
    schoolEndTime: input.schoolEndTime || '14:30',
    dailyStudyHours: Math.max(0.5, Math.min(6, input.dailyStudyHours || 2.5)),
    maxDailyHours: Math.max(input.dailyStudyHours || 2.5, Math.min(7, input.maxDailyHours || 4.5)),
    preferredStartTime: input.preferredStartTime || '16:30',
    difficultSubjects: input.difficultSubjects || []
  };

  // Build prioritized topic queue: Homework deadlines first, then incomplete chapters (difficult/exam subjects boosted), then balanced subject study
  const queue: Array<{
    title: string;
    subject: string;
    durationMinutes: number;
    type: PlannerTask['type'];
    priority: PlannerTask['priority'];
    deadline?: string;
    notes?: string;
  }> = [];

  for (const hw of input.homeworkDeadlines || []) {
    if (!hw.title.trim()) continue;
    queue.push({
      title: `Homework: ${hw.title.trim()}`,
      subject: hw.subject || subjects[0],
      durationMinutes: Math.max(20, Math.min(90, Math.round(hw.estimatedMinutes || 45))),
      type: 'homework',
      priority: hw.dueDate && daysUntil(hw.dueDate) <= 2 ? 'critical' : 'high',
      deadline: hw.dueDate,
      notes: hw.dueDate ? `Due by ${hw.dueDate}` : undefined
    });
  }

  const examSubjectMap = new Map<string, string>();
  for (const ex of input.exams || []) {
    if (ex.subject && ex.examDate) {
      const key = normalizeTextKey(ex.subject);
      const prev = examSubjectMap.get(key);
      if (!prev || ex.examDate < prev) {
        examSubjectMap.set(key, ex.examDate);
      }
    }
  }

  const incompleteItems = (input.incompleteChapters || [])
    .map(raw => {
      const idx = raw.indexOf(':');
      if (idx > -1) {
        return { subject: raw.slice(0, idx).trim() || subjects[0], title: raw.slice(idx + 1).trim() };
      }
      return { subject: subjects[0], title: raw.trim() };
    })
    .filter(x => x.title.length > 0);

  // Sort incomplete chapters: exam soonest & difficult subjects first
  incompleteItems.sort((a, b) => {
    const aExam = examSubjectMap.get(normalizeTextKey(a.subject)) || '9999-12-31';
    const bExam = examSubjectMap.get(normalizeTextKey(b.subject)) || '9999-12-31';
    if (aExam !== bExam) return aExam.localeCompare(bExam);
    const aDiff = difficultSet.has(normalizeTextKey(a.subject)) ? 0 : 1;
    const bDiff = difficultSet.has(normalizeTextKey(b.subject)) ? 0 : 1;
    return aDiff - bDiff;
  });

  for (const ch of incompleteItems) {
    const examDate = examSubjectMap.get(normalizeTextKey(ch.subject));
    const isDiff = difficultSet.has(normalizeTextKey(ch.subject));
    queue.push({
      title: ch.title,
      subject: ch.subject,
      durationMinutes: isDiff ? 55 : 45,
      type: examDate ? 'exam_prep' : 'study',
      priority: examDate && daysUntil(examDate) <= 7 ? 'critical' : isDiff ? 'high' : 'medium',
      deadline: examDate,
      notes: isDiff ? 'Priority focus block (difficult subject)' : 'Incomplete syllabus chapter'
    });
  }

  // Fill remaining balanced study & revision blocks across subjects
  const subjectWeighted = [...subjects];
  for (const ds of input.difficultSubjects || []) {
    if (!subjectWeighted.includes(ds)) continue;
    subjectWeighted.push(ds);
  }
  const completedCount = (input.completedChapters || []).length;
  for (let i = 0; i < daysToPlan * 2; i++) {
    const sub = subjectWeighted[i % subjectWeighted.length];
    const isRev = completedCount > 0 && i % 3 === 2;
    queue.push({
      title: isRev ? `${sub} Quick Revision` : `${sub} Concept Practice`,
      subject: sub,
      durationMinutes: difficultSet.has(normalizeTextKey(sub)) ? 50 : 40,
      type: isRev ? 'revision' : 'study',
      priority: difficultSet.has(normalizeTextKey(sub)) ? 'high' : 'medium',
      notes: isRev ? 'Active recall & summary review' : `Tailored for ${input.grade}`
    });
  }

  const existingKeys = new Set(existingTasks.map(t => t.dedupeKey));
  const generated: PlannerTask[] = [];
  const allWorking: PlannerTask[] = [...existingTasks];
  const warnings: string[] = [];

  if (input.dailyStudyHours > 5) {
    warnings.push('Daily study hours above 5h can cause fatigue. Short breaks were inserted between sessions.');
  }

  const nowIso = new Date().toISOString();
  let qIdx = 0;

  for (let d = 0; d < daysToPlan; d++) {
    const date = addDays(startDate, d);
    let addedMinToday = 0;
    const targetForDay = Math.min(dailyMinutesTarget, maxDailyMinutes);

    let safety = 0;
    while (addedMinToday + 30 <= targetForDay && qIdx < queue.length && safety < 25) {
      safety += 1;
      const item = queue[qIdx];
      qIdx += 1;

      const dedupeKey = makeTaskDedupeKey({
        subject: item.subject,
        title: item.title,
        date,
        type: item.type
      });
      if (existingKeys.has(dedupeKey)) continue;

      const slot = findNextAvailableSlot({
        date,
        durationMinutes: item.durationMinutes,
        existingTasks: allWorking,
        preferences: prefs,
        enforceMaxCap: true
      });

      if (!slot) {
        if (d === 0 && addedMinToday === 0) {
          warnings.push(`Day ${date} had limited free slots after school hours (${prefs.schoolEndTime}).`);
        }
        break;
      }

      const task: PlannerTask = {
        id: makeId('task'),
        dedupeKey,
        title: item.title,
        subject: item.subject,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        durationMinutes: item.durationMinutes,
        type: item.type,
        priority: item.priority,
        status: 'pending',
        deadline: item.deadline,
        notes: item.notes,
        source: 'ai',
        reminderEnabled: prefs.remindersEnabled,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      generated.push(task);
      allWorking.push(task);
      existingKeys.add(dedupeKey);
      addedMinToday += item.durationMinutes;
    }
  }

  const recommendations: PlannerRecommendation[] = [
    {
      id: makeId('rec'),
      title: `Balanced ${daysToPlan}-day plan generated`,
      body: `Scheduled ${generated.length} realistic sessions after school (${prefs.schoolEndTime}) with zero overlaps and daily workload capped at ${prefs.maxDailyHours}h.`,
      category: 'pace',
      priority: 'medium',
      createdAt: nowIso
    }
  ];

  if (input.difficultSubjects.length > 0) {
    recommendations.push({
      id: makeId('rec'),
      title: `Extra focus on ${input.difficultSubjects.slice(0, 2).join(' & ')}`,
      body: 'Difficult subjects received longer concept blocks and priority placement before upcoming exams.',
      category: 'subject',
      priority: 'high',
      createdAt: nowIso
    });
  }

  return {
    summary: `Generated ${generated.length} conflict-free study tasks across ${daysToPlan} day(s) for ${input.grade}.`,
    tasks: generated,
    warnings,
    recommendations,
    source: 'smart_engine'
  };
}

export function computeSmartRescheduleProposal(
  state: PlannerState,
  missedTaskId: string
): RescheduleProposal | null {
  const missed = state.tasks.find(t => t.id === missedTaskId);
  if (!missed) return null;

  const today = todayISO();
  const warnings: string[] = [];
  const deadlineLimit = missed.deadline || addDays(today, 7);
  const startSearch = missed.date > today ? missed.date : today;
  const maxDays = Math.max(1, Math.min(14, daysUntil(deadlineLimit) + 1));

  let chosenDate: string | null = null;
  let chosenSlot: { startTime: string; endTime: string } | null = null;

  for (let i = 0; i < Math.max(7, maxDays); i++) {
    const candidateDate = addDays(startSearch, i);
    const slot = findNextAvailableSlot({
      date: candidateDate,
      durationMinutes: missed.durationMinutes,
      existingTasks: state.tasks,
      preferences: state.preferences,
      excludeTaskId: missed.id,
      enforceMaxCap: true
    });
    if (slot) {
      chosenDate = candidateDate;
      chosenSlot = slot;
      break;
    }
  }

  // Secondary pass: try allowing slightly earlier split / ignoring soft daily target? No, keep cap respected and warn!
  let preservesDeadlines = true;
  if (!chosenDate || !chosenSlot) {
    warnings.push(
      `No open slot stayed under your ${state.preferences.maxDailyHours}h daily cap in the next 7 days. Try freeing a lower-priority task or raising your max daily limit slightly.`
    );
    return {
      missedTaskId: missed.id,
      summary: `Could not safely auto-fit "${missed.title}" without overloading your days.`,
      reasoning: 'NeoPlanner protects you from unrealistic study hours. Adjust a day manually or raise your daily cap temporarily.',
      changes: [],
      warnings,
      overloadPrevented: true,
      preservesDeadlines: false,
      source: 'smart_engine'
    };
  }

  if (missed.deadline && chosenDate > missed.deadline) {
    preservesDeadlines = false;
    warnings.push(`Warning: earliest open slot (${chosenDate}) is after the original deadline (${missed.deadline}).`);
  }

  return {
    missedTaskId: missed.id,
    summary: `Move "${missed.title}" to ${chosenDate} (${chosenSlot.startTime}–${chosenSlot.endTime})`,
    reasoning: preservesDeadlines
      ? `Placed into the earliest conflict-free slot after school while preserving your deadline (${missed.deadline || 'flexible'}) and staying under ${state.preferences.maxDailyHours}h/day.`
      : `Moved to the earliest safe slot under ${state.preferences.maxDailyHours}h/day to prevent burnout.`,
    changes: [
      {
        taskId: missed.id,
        taskTitle: missed.title,
        subject: missed.subject,
        oldDate: missed.date,
        oldStart: missed.startTime,
        oldEnd: missed.endTime,
        newDate: chosenDate,
        newStart: chosenSlot.startTime,
        newEnd: chosenSlot.endTime,
        reason: 'Earliest non-overlapping slot within your daily study cap'
      }
    ],
    warnings,
    overloadPrevented: true,
    preservesDeadlines,
    source: 'smart_engine'
  };
}

export function generateExamRevisionTasks(
  exam: PlannerExam,
  chapters: PlannerChapter[],
  preferences: PlannerPreferences,
  existingTasks: PlannerTask[]
): PlannerScheduleProposal {
  const daysLeft = daysUntil(exam.examDate);
  const startDate = todayISO();
  const planDays = Math.max(1, Math.min(14, daysLeft > 0 ? daysLeft : 1));

  // Prioritize unfinished chapters for this exam subject, hard chapters first
  const subjectChapters = chapters
    .filter(c => normalizeTextKey(c.subject) === normalizeTextKey(exam.subject))
    .sort((a, b) => {
      const statusRank = { not_started: 0, in_progress: 1, completed: 2 };
      const diffRank = { hard: 0, medium: 1, easy: 2 };
      if (statusRank[a.status] !== statusRank[b.status]) return statusRank[a.status] - statusRank[b.status];
      return diffRank[a.difficulty] - diffRank[b.difficulty];
    });

  const targetTitles = exam.chapters.length > 0
    ? exam.chapters
    : subjectChapters.map(c => c.title);

  const items: Array<{ title: string; type: PlannerTask['type']; duration: number; priority: PlannerTask['priority']; notes: string }> = [];

  for (const ch of subjectChapters) {
    if (ch.status !== 'completed') {
      items.push({
        title: `Finish: ${ch.title}`,
        type: 'exam_prep',
        duration: ch.difficulty === 'hard' ? 55 : 45,
        priority: 'critical',
        notes: `Unfinished syllabus priority for ${exam.title}`
      });
    } else if (ch.revisionStatus !== 'mastered') {
      items.push({
        title: `Revise: ${ch.title}`,
        type: 'revision',
        duration: 35,
        priority: 'high',
        notes: `Active recall revision for ${exam.title}`
      });
    }
  }

  if (items.length === 0 && targetTitles.length > 0) {
    for (const t of targetTitles) {
      items.push({
        title: `Revise: ${t}`,
        type: 'revision',
        duration: 40,
        priority: 'high',
        notes: `Exam preparation for ${exam.title}`
      });
    }
  }

  if (daysLeft >= 2) {
    items.push({
      title: `${exam.subject} Timed Mock Test`,
      type: 'mock_test',
      duration: 60,
      priority: 'critical',
      notes: `Final readiness check before ${exam.examDate}`
    });
  }

  const existingKeys = new Set(existingTasks.map(t => t.dedupeKey));
  const generated: PlannerTask[] = [];
  const working: PlannerTask[] = [...existingTasks];
  const warnings: string[] = [];
  const nowIso = new Date().toISOString();

  if (daysLeft <= 0) {
    warnings.push('This examination is today or has already passed.');
  }

  items.forEach((item, idx) => {
    const preferredDayOffset = Math.min(planDays - 1, Math.floor((idx * planDays) / Math.max(1, items.length)));
    for (let offset = preferredDayOffset; offset < planDays; offset++) {
      const date = addDays(startDate, offset);
      const dedupeKey = makeTaskDedupeKey({
        subject: exam.subject,
        title: item.title,
        date,
        type: item.type
      });
      if (existingKeys.has(dedupeKey)) break;
      const slot = findNextAvailableSlot({
        date,
        durationMinutes: item.duration,
        existingTasks: working,
        preferences,
        enforceMaxCap: true
      });
      if (!slot) continue;
      const task: PlannerTask = {
        id: makeId('task'),
        dedupeKey,
        title: item.title,
        subject: exam.subject,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        durationMinutes: item.duration,
        type: item.type,
        priority: item.priority,
        status: 'pending',
        deadline: exam.examDate,
        notes: item.notes,
        source: 'exam_mode',
        reminderEnabled: preferences.remindersEnabled,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      generated.push(task);
      working.push(task);
      existingKeys.add(dedupeKey);
      break;
    }
  });

  if (generated.length < items.length) {
    warnings.push(`${items.length - generated.length} session(s) could not fit under your ${preferences.maxDailyHours}h/day cap before the exam date.`);
  }

  return {
    summary: `Prepared ${generated.length} prioritized revision session(s) for ${exam.title} (${daysLeft >= 0 ? `${daysLeft}d left` : 'past date'}).`,
    tasks: generated,
    warnings,
    recommendations: [],
    source: 'smart_engine'
  };
}

export function buildRemindersFromState(state: PlannerState): PlannerReminder[] {
  if (!state.preferences.remindersEnabled) return [];
  const dismissedKeys = new Set(
    state.reminders.filter(r => r.status === 'dismissed').map(r => r.dedupeKey)
  );
  const reminders: PlannerReminder[] = [];
  const seen = new Set<string>();
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();

  const pushReminder = (item: Omit<PlannerReminder, 'id' | 'status' | 'createdAt'>) => {
    if (seen.has(item.dedupeKey)) return;
    seen.add(item.dedupeKey);
    const triggerMs = new Date(item.triggerAt).getTime();
    if (Number.isNaN(triggerMs) || triggerMs < nowMs - 3600_000) return;
    reminders.push({
      ...item,
      id: makeId('rem'),
      status: dismissedKeys.has(item.dedupeKey) ? 'dismissed' : 'ready_for_fcm',
      createdAt: nowIso
    });
  };

  for (const task of state.tasks) {
    if (!task.reminderEnabled || task.status === 'completed' || task.status === 'rescheduled') continue;
    const [y, m, d] = task.date.split('-').map(Number);
    const [hh, mm] = task.startTime.split(':').map(Number);
    const startDt = new Date(y, (m || 1) - 1, d || 1, hh || 17, mm || 0);

    const isHomework = task.type === 'homework';
    const isRevision = task.type === 'revision';
    if (isRevision && !state.preferences.revisionRemindersEnabled) continue;

    const lead = isHomework ? state.preferences.homeworkReminderLeadMin : state.preferences.studyReminderLeadMin;
    const triggerDt = new Date(startDt.getTime() - lead * 60_000);
    const targetType: PlannerReminder['targetType'] = isHomework
      ? 'homework'
      : isRevision
      ? 'revision'
      : task.type === 'exam_prep' || task.type === 'mock_test'
      ? 'exam'
      : 'study_session';

    pushReminder({
      dedupeKey: `rem:${targetType}:${task.id}:${lead}`,
      targetId: task.id,
      targetType,
      title: isHomework ? `Homework Due Soon: ${task.subject}` : `${task.subject} Study Session`,
      message: `${task.title} starts at ${task.startTime} (${task.durationMinutes} min).`,
      triggerAt: triggerDt.toISOString(),
      leadMinutes: lead
    });
  }

  for (const exam of state.exams) {
    const left = daysUntil(exam.examDate);
    if (left < 0) continue;
    const [ey, em, ed] = exam.examDate.split('-').map(Number);
    const daysBefore = Math.max(1, state.preferences.examReminderDaysBefore || 3);
    const triggerDt = new Date(ey, (em || 1) - 1, (ed || 1) - daysBefore, 17, 0);
    pushReminder({
      dedupeKey: `rem:exam:${exam.id}:${daysBefore}`,
      targetId: exam.id,
      targetType: 'exam',
      title: `Exam Alert: ${exam.title}`,
      message: `${exam.subject} exam on ${exam.examDate}. Review unfinished chapters now.`,
      triggerAt: triggerDt.toISOString(),
      leadMinutes: daysBefore * 1440
    });
  }

  return reminders.sort((a, b) => a.triggerAt.localeCompare(b.triggerAt)).slice(0, 60);
}

export function mergePlannerStates(local: PlannerState, remote: PlannerState): PlannerState {
  const localTs = Date.parse(local.updatedAt || '0') || 0;
  const remoteTs = Date.parse(remote.updatedAt || '0') || 0;
  const newer = remoteTs >= localTs ? remote : local;

  // Deduplicate union of tasks by dedupeKey keeping the most recently updated version
  const taskMap = new Map<string, PlannerTask>();
  for (const t of [...local.tasks, ...remote.tasks]) {
    const key = t.dedupeKey || makeTaskDedupeKey(t);
    const prev = taskMap.get(key);
    if (!prev || (Date.parse(t.updatedAt || '0') >= Date.parse(prev.updatedAt || '0'))) {
      taskMap.set(key, { ...t, dedupeKey: key });
    }
  }

  const chapterMap = new Map<string, PlannerChapter>();
  for (const c of [...local.chapters, ...remote.chapters]) {
    const key = c.dedupeKey || makeChapterDedupeKey(c.subject, c.title);
    const prev = chapterMap.get(key);
    if (!prev || (Date.parse(c.updatedAt || '0') >= Date.parse(prev.updatedAt || '0'))) {
      chapterMap.set(key, { ...c, dedupeKey: key });
    }
  }

  const examMap = new Map<string, PlannerExam>();
  for (const e of [...local.exams, ...remote.exams]) {
    const key = `${normalizeTextKey(e.subject)}|${normalizeTextKey(e.title)}|${e.examDate}`;
    const prev = examMap.get(key);
    if (!prev || (Date.parse(e.updatedAt || '0') >= Date.parse(prev.updatedAt || '0'))) {
      examMap.set(key, e);
    }
  }

  const merged: PlannerState = {
    version: 1,
    updatedAt: new Date(Math.max(localTs, remoteTs, Date.now())).toISOString(),
    lastSyncedAt: new Date().toISOString(),
    preferences: newer.preferences,
    tasks: Array.from(taskMap.values()).sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    chapters: Array.from(chapterMap.values()),
    exams: Array.from(examMap.values()).sort((a, b) => a.examDate.localeCompare(b.examDate)),
    reminders: newer.reminders || [],
    recommendations: newer.recommendations || [],
    lastGeneratedPlanSummary: newer.lastGeneratedPlanSummary
  };
  merged.reminders = buildRemindersFromState(merged);
  return merged;
}
