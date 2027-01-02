import fs from 'node:fs';
import path from 'node:path';
import type {
  ChapterDifficulty,
  ChapterStatus,
  PlannerChapter,
  PlannerExam,
  PlannerPreferences,
  PlannerPriority,
  PlannerRecommendation,
  PlannerReminder,
  PlannerScheduleInput,
  PlannerScheduleProposal,
  PlannerState,
  PlannerTask,
  PlannerTaskStatus,
  PlannerTaskType,
  RescheduleProposal,
  RevisionStatus
} from '../types/neoplanner';
import {
  buildLocalRecommendations,
  buildRemindersFromState,
  calculateDailyCompletion,
  computeSmartRescheduleProposal,
  createDefaultPreferences,
  createEmptyPlannerState,
  daysUntil,
  findNextAvailableSlot,
  generateSmartFallbackSchedule,
  makeChapterDedupeKey,
  makeId,
  makeTaskDedupeKey,
  minutesToTime,
  normalizeTextKey,
  timeToMinutes,
  todayISO
} from '../lib/plannerEngine';
import { extractJsonFromText, generateEducationalContent, getAi } from './aiClient';

type PlannerDb = Record<string, PlannerState>;

const VALID_TASK_TYPES = new Set<PlannerTaskType>(['study', 'homework', 'revision', 'exam_prep', 'mock_test']);
const VALID_PRIORITIES = new Set<PlannerPriority>(['low', 'medium', 'high', 'critical']);
const VALID_TASK_STATUSES = new Set<PlannerTaskStatus>(['pending', 'completed', 'missed', 'rescheduled']);
const VALID_CHAPTER_STATUSES = new Set<ChapterStatus>(['not_started', 'in_progress', 'completed']);
const VALID_DIFFICULTIES = new Set<ChapterDifficulty>(['easy', 'medium', 'hard']);
const VALID_REVISION_STATUSES = new Set<RevisionStatus>(['not_revised', 'first_pass', 'revised', 'mastered']);
const VALID_REC_CATEGORIES = new Set<PlannerRecommendation['category']>(['pace', 'revision', 'exam', 'subject', 'wellbeing']);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_RE = /^\d{1,2}:\d{2}$/;

function getPlannerDbPath(): string {
  const cwd = typeof process !== 'undefined' && typeof process.cwd === 'function' ? process.cwd() : '.';
  return path.join(cwd, 'neoplanner_store.json');
}

function loadDb(): PlannerDb {
  try {
    const dbPath = getPlannerDbPath();
    if (fs.existsSync(dbPath)) {
      const raw = fs.readFileSync(dbPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as PlannerDb;
      }
    }
  } catch (err) {
    console.warn('NeoPlanner store read warning:', err);
  }
  return {};
}

function saveDbAtomic(db: PlannerDb): void {
  const dbPath = getPlannerDbPath();
  const tmpPath = `${dbPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, dbPath);
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeDate(val: unknown, fallback = todayISO()): string {
  if (typeof val === 'string' && ISO_DATE_RE.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function safeTime(val: unknown, fallback: string): string {
  if (typeof val === 'string' && HHMM_RE.test(val.trim())) {
    return minutesToTime(timeToMinutes(val.trim()));
  }
  return fallback;
}

export function sanitizePreferences(raw: any): PlannerPreferences {
  const def = createDefaultPreferences();
  if (!raw || typeof raw !== 'object') return def;

  const subjects: string[] = Array.isArray(raw.subjects)
    ? Array.from(new Set<string>(raw.subjects.map((s: any) => clampStr(s, 40)).filter(Boolean))).slice(0, 12)
    : def.subjects;

  const difficultSubjects: string[] = Array.isArray(raw.difficultSubjects)
    ? Array.from(new Set<string>(raw.difficultSubjects.map((s: any) => clampStr(s, 40)).filter(Boolean))).slice(0, 10)
    : def.difficultSubjects;

  const dailyStudyHours = Math.round(clampNum(raw.dailyStudyHours, 0.5, 6, def.dailyStudyHours) * 2) / 2;
  const maxDailyHours = Math.round(clampNum(raw.maxDailyHours, dailyStudyHours, 8, Math.max(dailyStudyHours, def.maxDailyHours)) * 2) / 2;

  return {
    grade: clampStr(raw.grade, 24, def.grade) || def.grade,
    subjects: subjects.length > 0 ? subjects : def.subjects,
    schoolStartTime: safeTime(raw.schoolStartTime, def.schoolStartTime),
    schoolEndTime: safeTime(raw.schoolEndTime, def.schoolEndTime),
    dailyStudyHours,
    maxDailyHours,
    preferredStartTime: safeTime(raw.preferredStartTime, def.preferredStartTime),
    difficultSubjects,
    remindersEnabled: typeof raw.remindersEnabled === 'boolean' ? raw.remindersEnabled : def.remindersEnabled,
    studyReminderLeadMin: Math.round(clampNum(raw.studyReminderLeadMin, 5, 180, def.studyReminderLeadMin)),
    homeworkReminderLeadMin: Math.round(clampNum(raw.homeworkReminderLeadMin, 15, 1440, def.homeworkReminderLeadMin)),
    examReminderDaysBefore: Math.round(clampNum(raw.examReminderDaysBefore, 1, 14, def.examReminderDaysBefore)),
    revisionRemindersEnabled: typeof raw.revisionRemindersEnabled === 'boolean' ? raw.revisionRemindersEnabled : def.revisionRemindersEnabled
  };
}

function sanitizeTask(raw: any): PlannerTask | null {
  if (!raw || typeof raw !== 'object') return null;
  const title = clampStr(raw.title, 120);
  const subject = clampStr(raw.subject, 48);
  if (!title || !subject) return null;

  const date = safeDate(raw.date);
  const type: PlannerTaskType = VALID_TASK_TYPES.has(raw.type) ? raw.type : 'study';
  const priority: PlannerPriority = VALID_PRIORITIES.has(raw.priority) ? raw.priority : 'medium';
  const status: PlannerTaskStatus = VALID_TASK_STATUSES.has(raw.status) ? raw.status : 'pending';
  const durationMinutes = Math.round(clampNum(raw.durationMinutes, 10, 240, 45));
  const startTime = safeTime(raw.startTime, '17:00');
  const startMin = timeToMinutes(startTime, 17 * 60);
  const endTime = safeTime(raw.endTime, minutesToTime(Math.min(23 * 60 + 55, startMin + durationMinutes)));
  const nowIso = new Date().toISOString();
  const source: PlannerTask['source'] =
    raw.source === 'ai' || raw.source === 'exam_mode' || raw.source === 'rescheduled' ? raw.source : 'manual';

  return {
    id: clampStr(raw.id, 64) || makeId('task'),
    dedupeKey: clampStr(raw.dedupeKey, 200) || makeTaskDedupeKey({ subject, title, date, type }),
    title,
    subject,
    chapterId: raw.chapterId ? clampStr(raw.chapterId, 64) : undefined,
    date,
    startTime,
    endTime,
    durationMinutes,
    type,
    priority,
    status,
    deadline: raw.deadline && ISO_DATE_RE.test(String(raw.deadline)) ? String(raw.deadline) : undefined,
    notes: raw.notes ? clampStr(raw.notes, 320) : undefined,
    source,
    reminderEnabled: typeof raw.reminderEnabled === 'boolean' ? raw.reminderEnabled : true,
    createdAt: clampStr(raw.createdAt, 40) || nowIso,
    updatedAt: clampStr(raw.updatedAt, 40) || nowIso
  };
}

function sanitizeChapter(raw: any): PlannerChapter | null {
  if (!raw || typeof raw !== 'object') return null;
  const subject = clampStr(raw.subject, 48);
  const title = clampStr(raw.title, 120);
  if (!subject || !title) return null;

  const status: ChapterStatus = VALID_CHAPTER_STATUSES.has(raw.status) ? raw.status : 'not_started';
  const difficulty: ChapterDifficulty = VALID_DIFFICULTIES.has(raw.difficulty) ? raw.difficulty : 'medium';
  const revisionStatus: RevisionStatus = VALID_REVISION_STATUSES.has(raw.revisionStatus) ? raw.revisionStatus : 'not_revised';
  const nowIso = new Date().toISOString();

  return {
    id: clampStr(raw.id, 64) || makeId('ch'),
    dedupeKey: clampStr(raw.dedupeKey, 180) || makeChapterDedupeKey(subject, title),
    subject,
    title,
    status,
    difficulty,
    revisionStatus,
    notes: raw.notes ? clampStr(raw.notes, 320) : undefined,
    targetDate: raw.targetDate && ISO_DATE_RE.test(String(raw.targetDate)) ? String(raw.targetDate) : undefined,
    lastRevisedAt: raw.lastRevisedAt ? clampStr(raw.lastRevisedAt, 40) : undefined,
    updatedAt: clampStr(raw.updatedAt, 40) || nowIso
  };
}

function sanitizeExam(raw: any): PlannerExam | null {
  if (!raw || typeof raw !== 'object') return null;
  const subject = clampStr(raw.subject, 48);
  const title = clampStr(raw.title, 100);
  if (!subject || !title || !raw.examDate || !ISO_DATE_RE.test(String(raw.examDate))) return null;

  const priority: PlannerExam['priority'] =
    raw.priority === 'critical' || raw.priority === 'medium' ? raw.priority : 'high';
  const nowIso = new Date().toISOString();

  return {
    id: clampStr(raw.id, 64) || makeId('exam'),
    subject,
    title,
    examDate: String(raw.examDate),
    chapters: Array.isArray(raw.chapters)
      ? Array.from(new Set<string>(raw.chapters.map((c: any) => clampStr(c, 120)).filter(Boolean))).slice(0, 40)
      : [],
    priority,
    targetHours: Math.round(clampNum(raw.targetHours, 1, 60, 6)),
    notes: raw.notes ? clampStr(raw.notes, 320) : undefined,
    createdAt: clampStr(raw.createdAt, 40) || nowIso,
    updatedAt: clampStr(raw.updatedAt, 40) || nowIso
  };
}

function sanitizeRecommendation(raw: any): PlannerRecommendation | null {
  if (!raw || typeof raw !== 'object') return null;
  const title = clampStr(raw.title, 100);
  const body = clampStr(raw.body, 320);
  if (!title || !body) return null;
  const category = VALID_REC_CATEGORIES.has(raw.category) ? raw.category : 'pace';
  const priority: PlannerRecommendation['priority'] =
    raw.priority === 'high' || raw.priority === 'low' ? raw.priority : 'medium';
  return {
    id: clampStr(raw.id, 64) || makeId('rec'),
    title,
    body,
    category,
    priority,
    createdAt: clampStr(raw.createdAt, 40) || new Date().toISOString()
  };
}

function sanitizeReminder(raw: any): PlannerReminder | null {
  if (!raw || typeof raw !== 'object') return null;
  const title = clampStr(raw.title, 100);
  const message = clampStr(raw.message, 260);
  const dedupeKey = clampStr(raw.dedupeKey, 180);
  if (!title || !dedupeKey) return null;
  const targetType: PlannerReminder['targetType'] =
    raw.targetType === 'homework' || raw.targetType === 'exam' || raw.targetType === 'revision'
      ? raw.targetType
      : 'study_session';
  const status: PlannerReminder['status'] =
    raw.status === 'dismissed' || raw.status === 'scheduled' ? raw.status : 'ready_for_fcm';
  return {
    id: clampStr(raw.id, 64) || makeId('rem'),
    dedupeKey,
    targetId: clampStr(raw.targetId, 64),
    targetType,
    title,
    message,
    triggerAt: clampStr(raw.triggerAt, 40) || new Date().toISOString(),
    leadMinutes: Math.round(clampNum(raw.leadMinutes, 1, 20160, 15)),
    status,
    createdAt: clampStr(raw.createdAt, 40) || new Date().toISOString()
  };
}

export function sanitizePlannerState(raw: any): PlannerState {
  if (!raw || typeof raw !== 'object') return createEmptyPlannerState();
  const preferences = sanitizePreferences(raw.preferences);

  const taskMap = new Map<string, PlannerTask>();
  if (Array.isArray(raw.tasks)) {
    for (const item of raw.tasks.slice(0, 350)) {
      const t = sanitizeTask(item);
      if (!t) continue;
      const existing = taskMap.get(t.dedupeKey);
      if (!existing || Date.parse(t.updatedAt) >= Date.parse(existing.updatedAt)) {
        taskMap.set(t.dedupeKey, t);
      }
    }
  }

  const chapterMap = new Map<string, PlannerChapter>();
  if (Array.isArray(raw.chapters)) {
    for (const item of raw.chapters.slice(0, 220)) {
      const c = sanitizeChapter(item);
      if (!c) continue;
      const existing = chapterMap.get(c.dedupeKey);
      if (!existing || Date.parse(c.updatedAt) >= Date.parse(existing.updatedAt)) {
        chapterMap.set(c.dedupeKey, c);
      }
    }
  }

  const examMap = new Map<string, PlannerExam>();
  if (Array.isArray(raw.exams)) {
    for (const item of raw.exams.slice(0, 40)) {
      const e = sanitizeExam(item);
      if (!e) continue;
      const key = `${normalizeTextKey(e.subject)}|${normalizeTextKey(e.title)}|${e.examDate}`;
      const existing = examMap.get(key);
      if (!existing || Date.parse(e.updatedAt) >= Date.parse(existing.updatedAt)) {
        examMap.set(key, e);
      }
    }
  }

  const recommendations = Array.isArray(raw.recommendations)
    ? raw.recommendations.map(sanitizeRecommendation).filter(Boolean).slice(0, 8) as PlannerRecommendation[]
    : [];

  const reminders = Array.isArray(raw.reminders)
    ? raw.reminders.map(sanitizeReminder).filter(Boolean).slice(0, 80) as PlannerReminder[]
    : [];

  const state: PlannerState = {
    version: 1,
    updatedAt: clampStr(raw.updatedAt, 40) || new Date().toISOString(),
    lastSyncedAt: raw.lastSyncedAt ? clampStr(raw.lastSyncedAt, 40) : undefined,
    preferences,
    tasks: Array.from(taskMap.values())
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
      .slice(0, 300),
    chapters: Array.from(chapterMap.values()).slice(0, 200),
    exams: Array.from(examMap.values())
      .sort((a, b) => a.examDate.localeCompare(b.examDate))
      .slice(0, 40),
    reminders,
    recommendations,
    lastGeneratedPlanSummary: raw.lastGeneratedPlanSummary ? clampStr(raw.lastGeneratedPlanSummary, 240) : undefined
  };

  // Preserve dismissed reminders while rebuilding upcoming reminder queue
  state.reminders = buildRemindersFromState(state);
  return state;
}

export function sanitizeScheduleInput(raw: any): PlannerScheduleInput {
  const subjects: string[] = Array.isArray(raw?.subjects)
    ? Array.from(new Set<string>(raw.subjects.map((s: any) => clampStr(s, 40)).filter(Boolean))).slice(0, 10)
    : ['Mathematics', 'Science', 'English'];

  const dailyStudyHours = Math.round(clampNum(raw?.dailyStudyHours, 0.5, 6, 2.5) * 2) / 2;
  const maxDailyHours = Math.round(clampNum(raw?.maxDailyHours, dailyStudyHours, 7.5, Math.max(dailyStudyHours, 4.5)) * 2) / 2;

  return {
    grade: clampStr(raw?.grade, 24, 'Grade 10') || 'Grade 10',
    subjects: subjects.length > 0 ? subjects : ['Mathematics', 'Science', 'English'],
    schoolStartTime: safeTime(raw?.schoolStartTime, '08:00'),
    schoolEndTime: safeTime(raw?.schoolEndTime, '14:30'),
    dailyStudyHours,
    maxDailyHours,
    preferredStartTime: safeTime(raw?.preferredStartTime, '16:30'),
    difficultSubjects: Array.isArray(raw?.difficultSubjects)
      ? Array.from(new Set<string>(raw.difficultSubjects.map((s: any) => clampStr(s, 40)).filter(Boolean))).slice(0, 8)
      : [],
    completedChapters: Array.isArray(raw?.completedChapters)
      ? raw.completedChapters.map((c: any) => clampStr(c, 120)).filter(Boolean).slice(0, 50)
      : [],
    incompleteChapters: Array.isArray(raw?.incompleteChapters)
      ? raw.incompleteChapters.map((c: any) => clampStr(c, 120)).filter(Boolean).slice(0, 60)
      : [],
    exams: Array.isArray(raw?.exams)
      ? raw.exams
          .map((e: any) => ({
            subject: clampStr(e?.subject, 48),
            title: clampStr(e?.title, 100),
            examDate: safeDate(e?.examDate, '')
          }))
          .filter((e: any) => e.subject && e.title && e.examDate)
          .slice(0, 15)
      : [],
    homeworkDeadlines: Array.isArray(raw?.homeworkDeadlines)
      ? raw.homeworkDeadlines
          .map((h: any) => ({
            title: clampStr(h?.title, 100),
            subject: clampStr(h?.subject, 48) || (subjects[0] || 'General'),
            dueDate: safeDate(h?.dueDate, todayISO()),
            estimatedMinutes: Math.round(clampNum(h?.estimatedMinutes, 15, 120, 40))
          }))
          .filter((h: any) => h.title)
          .slice(0, 20)
      : [],
    startDate: safeDate(raw?.startDate, todayISO()),
    daysToPlan: Math.round(clampNum(raw?.daysToPlan, 3, 14, 7))
  };
}

export function loadUserPlannerState(userId: string): PlannerState | null {
  if (!userId || !userId.trim()) return null;
  const db = loadDb();
  const entry = db[userId.trim()];
  if (!entry) return null;
  return sanitizePlannerState(entry);
}

export function saveUserPlannerState(userId: string, rawState: any): PlannerState {
  if (!userId || !userId.trim()) {
    throw new Error('Authenticated userId is required to save planner state.');
  }
  const db = loadDb();
  const sanitized = sanitizePlannerState(rawState);
  const nowIso = new Date().toISOString();
  const saved: PlannerState = {
    ...sanitized,
    updatedAt: nowIso,
    lastSyncedAt: nowIso
  };
  db[userId.trim()] = saved;
  saveDbAtomic(db);
  return saved;
}

export function deleteUserPlannerData(userIds: string[]): number {
  const cleanIds = Array.from(new Set(userIds.map(id => String(id || '').trim()).filter(Boolean)));
  if (cleanIds.length === 0) return 0;
  const db = loadDb();
  let removed = 0;
  for (const id of cleanIds) {
    if (Object.prototype.hasOwnProperty.call(db, id)) {
      delete db[id];
      removed += 1;
    }
  }
  if (removed > 0) {
    saveDbAtomic(db);
  }
  return removed;
}

export async function generateAiStudySchedule(
  env: any,
  rawInput: any,
  rawExistingTasks: any[]
): Promise<PlannerScheduleProposal> {
  const input = sanitizeScheduleInput(rawInput);
  const existingTasks = Array.isArray(rawExistingTasks)
    ? (rawExistingTasks.slice(0, 300).map(sanitizeTask).filter(Boolean) as PlannerTask[])
    : [];

  const prefs: PlannerPreferences = {
    ...createDefaultPreferences(input.grade, input.subjects),
    schoolStartTime: input.schoolStartTime,
    schoolEndTime: input.schoolEndTime,
    dailyStudyHours: input.dailyStudyHours,
    maxDailyHours: input.maxDailyHours,
    preferredStartTime: input.preferredStartTime,
    difficultSubjects: input.difficultSubjects
  };

  try {
    const ai = getAi(env);
    const prompt = `You are NeoPlanner inside the NeoNova study app. Build a realistic, balanced, conflict-free study schedule in STRICT JSON (no markdown fences).

Student Profile:
- Grade: ${input.grade}
- Subjects: ${input.subjects.join(', ')}
- Difficult subjects (give extra focus & earlier evening slots): ${input.difficultSubjects.join(', ') || 'None specified'}
- School timings (NEVER schedule inside this window): ${input.schoolStartTime} to ${input.schoolEndTime}
- Preferred study start time: ${input.preferredStartTime}
- Target daily study hours: ${input.dailyStudyHours}h (HARD max cap: ${input.maxDailyHours}h/day)
- Start date: ${input.startDate}, Days to plan: ${input.daysToPlan}
- Completed chapters (use only for light revision): ${input.completedChapters.join('; ') || 'None'}
- Incomplete chapters (prioritize finishing): ${input.incompleteChapters.join('; ') || 'None'}
- Upcoming exams: ${input.exams.map(e => `${e.subject} - ${e.title} on ${e.examDate}`).join('; ') || 'None'}
- Homework deadlines: ${input.homeworkDeadlines.map(h => `${h.subject}: ${h.title} (${h.estimatedMinutes}m, due ${h.dueDate})`).join('; ') || 'None'}

Rules:
1. Keep individual sessions realistic: 30 to 60 minutes each.
2. Never overlap with school hours (${input.schoolStartTime}-${input.schoolEndTime}).
3. Never exceed ${input.maxDailyHours} hours total per day.
4. Schedule homework before its due date and prioritize exam subjects with incomplete chapters.
5. Return ONLY valid JSON matching:
{
  "summary": "Brief 1-sentence summary",
  "warnings": ["optional warning"],
  "tasks": [
    {
      "title": "Concise task title",
      "subject": "Subject name",
      "date": "YYYY-MM-DD",
      "durationMinutes": 45,
      "type": "study|homework|revision|exam_prep|mock_test",
      "priority": "low|medium|high|critical",
      "deadline": "YYYY-MM-DD or omit",
      "notes": "Short practical study tip"
    }
  ],
  "recommendations": [
    {
      "title": "Short title",
      "body": "Helpful 1-sentence learning recommendation",
      "category": "pace|revision|exam|subject|wellbeing",
      "priority": "low|medium|high"
    }
  ]
}`;

    const response = await generateEducationalContent(ai, {
      contents: prompt,
      config: { responseMimeType: 'application/json' },
      timeoutMs: 14000
    });
    const parsed = extractJsonFromText(response?.text || '{}');
    const rawTasks = Array.isArray(parsed?.tasks) ? parsed.tasks : [];

    if (rawTasks.length === 0) {
      return generateSmartFallbackSchedule(input, existingTasks);
    }

    // Enforce hard slot safety, no school overlap, daily cap, and deduplication
    const existingKeys = new Set(existingTasks.map(t => t.dedupeKey));
    const workingTasks: PlannerTask[] = [...existingTasks];
    const verifiedTasks: PlannerTask[] = [];
    const warnings: string[] = Array.isArray(parsed?.warnings)
      ? parsed.warnings.map((w: any) => clampStr(w, 200)).filter(Boolean).slice(0, 5)
      : [];
    const nowIso = new Date().toISOString();

    for (const item of rawTasks.slice(0, 48)) {
      const title = clampStr(item?.title, 120);
      const subject = clampStr(item?.subject, 48) || input.subjects[0];
      if (!title) continue;
      const date = safeDate(item?.date, input.startDate);
      const type: PlannerTaskType = VALID_TASK_TYPES.has(item?.type) ? item.type : 'study';
      const priority: PlannerPriority = VALID_PRIORITIES.has(item?.priority) ? item.priority : 'medium';
      const durationMinutes = Math.round(clampNum(item?.durationMinutes, 25, 75, 45));
      const dedupeKey = makeTaskDedupeKey({ subject, title, date, type });
      if (existingKeys.has(dedupeKey)) continue;

      const slot = findNextAvailableSlot({
        date,
        durationMinutes,
        existingTasks: workingTasks,
        preferences: prefs,
        enforceMaxCap: true
      });
      if (!slot) continue;

      const task: PlannerTask = {
        id: makeId('task'),
        dedupeKey,
        title,
        subject,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        durationMinutes,
        type,
        priority,
        status: 'pending',
        deadline: item?.deadline && ISO_DATE_RE.test(String(item.deadline)) ? String(item.deadline) : undefined,
        notes: item?.notes ? clampStr(item.notes, 240) : undefined,
        source: 'ai',
        reminderEnabled: true,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      verifiedTasks.push(task);
      workingTasks.push(task);
      existingKeys.add(dedupeKey);
    }

    if (verifiedTasks.length === 0) {
      return generateSmartFallbackSchedule(input, existingTasks);
    }

    const recommendations = Array.isArray(parsed?.recommendations)
      ? (parsed.recommendations.map(sanitizeRecommendation).filter(Boolean).slice(0, 4) as PlannerRecommendation[])
      : [];

    if (recommendations.length === 0) {
      recommendations.push({
        id: makeId('rec'),
        title: 'Stick to focused study blocks',
        body: `Your plan places ${verifiedTasks.length} sessions after school (${input.schoolEndTime}) with breaks and a ${input.maxDailyHours}h daily cap.`,
        category: 'pace',
        priority: 'medium',
        createdAt: nowIso
      });
    }

    return {
      summary: clampStr(parsed?.summary, 220) || `Generated ${verifiedTasks.length} conflict-free study sessions across ${input.daysToPlan} days for ${input.grade}.`,
      tasks: verifiedTasks,
      warnings,
      recommendations,
      source: 'ai'
    };
  } catch {
    return generateSmartFallbackSchedule(input, existingTasks);
  }
}

export async function generateAiRescheduleProposal(
  env: any,
  rawState: any,
  missedTaskId: string
): Promise<RescheduleProposal | null> {
  const state = sanitizePlannerState(rawState);
  const proposal = computeSmartRescheduleProposal(state, clampStr(missedTaskId, 64));
  if (!proposal || proposal.changes.length === 0) return proposal;

  try {
    const ai = getAi(env);
    const ch = proposal.changes[0];
    const prompt = `Write one calm, encouraging 1-sentence explanation for rescheduling a student's missed study task. Do not use markdown or emojis.
Task: "${ch.taskTitle}" (${ch.subject})
Moved from: ${ch.oldDate} ${ch.oldStart}-${ch.oldEnd}
Moved to: ${ch.newDate} ${ch.newStart}-${ch.newEnd}
Preserves deadline: ${proposal.preservesDeadlines}
Daily cap respected: ${state.preferences.maxDailyHours}h/day.`;
    const res = await generateEducationalContent(ai, {
      contents: prompt,
      timeoutMs: 7000
    });
    const text = clampStr(res?.text, 260);
    if (text) {
      return {
        ...proposal,
        reasoning: text,
        source: 'ai'
      };
    }
  } catch {
    // Keep deterministic smart engine reasoning
  }
  return proposal;
}

export async function generateAiRecommendations(
  env: any,
  rawState: any
): Promise<{ recommendations: PlannerRecommendation[]; source: 'ai' | 'smart_engine' }> {
  const state = sanitizePlannerState(rawState);
  const todayStats = calculateDailyCompletion(state.tasks, todayISO());
  const missedCount = state.tasks.filter(t => t.status === 'missed').length;
  const hardIncomplete = state.chapters
    .filter(c => c.difficulty === 'hard' && c.status !== 'completed')
    .slice(0, 4)
    .map(c => `${c.subject}: ${c.title}`);
  const upcomingExams = state.exams
    .filter(e => daysUntil(e.examDate) >= 0 && daysUntil(e.examDate) <= 21)
    .slice(0, 4)
    .map(e => `${e.subject} (${e.title}) in ${daysUntil(e.examDate)}d`);

  try {
    const ai = getAi(env);
    const prompt = `Give 3 practical, concise study recommendations for a ${state.preferences.grade} student in STRICT JSON (no markdown fences).
Context:
- Today's completion: ${todayStats.percent}% (${todayStats.completed}/${todayStats.total} tasks)
- Missed sessions needing recovery: ${missedCount}
- Hard unfinished chapters: ${hardIncomplete.join(', ') || 'None'}
- Upcoming exams: ${upcomingExams.join(', ') || 'None'}
- Target study hours/day: ${state.preferences.dailyStudyHours}h (max ${state.preferences.maxDailyHours}h)

Return ONLY JSON:
{
  "recommendations": [
    {
      "title": "Short action title (max 6 words)",
      "body": "Helpful 1-sentence advice tailored to their context.",
      "category": "pace|revision|exam|subject|wellbeing",
      "priority": "low|medium|high"
    }
  ]
}`;
    const res = await generateEducationalContent(ai, {
      contents: prompt,
      config: { responseMimeType: 'application/json' },
      timeoutMs: 9000
    });
    const parsed = extractJsonFromText(res?.text || '{}');
    const recs = Array.isArray(parsed?.recommendations)
      ? (parsed.recommendations.map(sanitizeRecommendation).filter(Boolean).slice(0, 4) as PlannerRecommendation[])
      : [];
    if (recs.length > 0) {
      return { recommendations: recs, source: 'ai' };
    }
  } catch {
    // Fallback below
  }
  return { recommendations: buildLocalRecommendations(state), source: 'smart_engine' };
}
