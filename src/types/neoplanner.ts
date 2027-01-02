export type PlannerTaskType = 'study' | 'homework' | 'revision' | 'exam_prep' | 'mock_test';
export type PlannerPriority = 'low' | 'medium' | 'high' | 'critical';
export type PlannerTaskStatus = 'pending' | 'completed' | 'missed' | 'rescheduled';

export type ChapterStatus = 'not_started' | 'in_progress' | 'completed';
export type ChapterDifficulty = 'easy' | 'medium' | 'hard';
export type RevisionStatus = 'not_revised' | 'first_pass' | 'revised' | 'mastered';

export type ReminderTargetType = 'study_session' | 'homework' | 'exam' | 'revision';

export interface PlannerTask {
  id: string;
  dedupeKey: string;
  title: string;
  subject: string;
  chapterId?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  durationMinutes: number;
  type: PlannerTaskType;
  priority: PlannerPriority;
  status: PlannerTaskStatus;
  deadline?: string; // YYYY-MM-DD
  notes?: string;
  source: 'manual' | 'ai' | 'exam_mode' | 'rescheduled';
  reminderEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlannerChapter {
  id: string;
  dedupeKey: string;
  subject: string;
  title: string;
  status: ChapterStatus;
  difficulty: ChapterDifficulty;
  revisionStatus: RevisionStatus;
  notes?: string;
  targetDate?: string; // YYYY-MM-DD
  lastRevisedAt?: string;
  updatedAt: string;
}

export interface PlannerExam {
  id: string;
  subject: string;
  title: string;
  examDate: string; // YYYY-MM-DD
  chapters: string[]; // chapter titles or IDs
  priority: 'medium' | 'high' | 'critical';
  targetHours: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlannerReminder {
  id: string;
  dedupeKey: string;
  targetId: string;
  targetType: ReminderTargetType;
  title: string;
  message: string;
  triggerAt: string; // ISO datetime
  leadMinutes: number;
  status: 'scheduled' | 'dismissed' | 'ready_for_fcm';
  createdAt: string;
}

export interface PlannerPreferences {
  grade: string;
  subjects: string[];
  schoolStartTime: string; // HH:MM
  schoolEndTime: string; // HH:MM
  dailyStudyHours: number; // realistic target e.g. 2.5
  maxDailyHours: number; // hard overload cap e.g. 4.5
  preferredStartTime: string; // HH:MM after school e.g. 16:30
  difficultSubjects: string[];
  remindersEnabled: boolean;
  studyReminderLeadMin: number;
  homeworkReminderLeadMin: number;
  examReminderDaysBefore: number;
  revisionRemindersEnabled: boolean;
}

export interface PlannerHomeworkInput {
  title: string;
  subject: string;
  dueDate: string; // YYYY-MM-DD
  estimatedMinutes: number;
}

export interface PlannerScheduleInput {
  grade: string;
  subjects: string[];
  schoolStartTime: string;
  schoolEndTime: string;
  dailyStudyHours: number;
  maxDailyHours: number;
  preferredStartTime: string;
  difficultSubjects: string[];
  completedChapters: string[]; // "Subject: Chapter"
  incompleteChapters: string[]; // "Subject: Chapter"
  exams: Array<{ subject: string; title: string; examDate: string }>;
  homeworkDeadlines: PlannerHomeworkInput[];
  startDate: string; // YYYY-MM-DD
  daysToPlan: number; // 3..14
}

export interface PlannerRecommendation {
  id: string;
  title: string;
  body: string;
  category: 'pace' | 'revision' | 'exam' | 'subject' | 'wellbeing';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
}

export interface RescheduleChange {
  taskId: string;
  taskTitle: string;
  subject: string;
  oldDate: string;
  oldStart: string;
  oldEnd: string;
  newDate: string;
  newStart: string;
  newEnd: string;
  reason: string;
}

export interface RescheduleProposal {
  missedTaskId: string;
  summary: string;
  reasoning: string;
  changes: RescheduleChange[];
  warnings: string[];
  overloadPrevented: boolean;
  preservesDeadlines: boolean;
  source: 'ai' | 'smart_engine';
}

export interface PlannerScheduleProposal {
  summary: string;
  tasks: PlannerTask[];
  warnings: string[];
  recommendations: PlannerRecommendation[];
  source: 'ai' | 'smart_engine';
}

export interface PlannerState {
  version: number;
  updatedAt: string;
  lastSyncedAt?: string;
  preferences: PlannerPreferences;
  tasks: PlannerTask[];
  chapters: PlannerChapter[];
  exams: PlannerExam[];
  reminders: PlannerReminder[];
  recommendations: PlannerRecommendation[];
  lastGeneratedPlanSummary?: string;
}

export type NeoPlannerTab = 'dashboard' | 'generator' | 'chapters' | 'exams' | 'reminders';
