import type { PlannerState } from '../types/neoplanner';
import {
  buildRemindersFromState,
  calculateDailyCompletion,
  createEmptyPlannerState,
  mergePlannerStates,
  todayISO
} from './plannerEngine';
import { syncNativeWidgets } from './nativeBridge';

function storageKeyForUser(userId?: string | null): string {
  return `neonova_neoplanner_v1_${userId && userId.trim() ? userId.trim() : 'guest'}`;
}

export function loadLocalPlannerState(userId?: string | null, fallbackGrade = 'Grade 10'): PlannerState {
  try {
    const raw = localStorage.getItem(storageKeyForUser(userId));
    if (!raw) return createEmptyPlannerState(fallbackGrade);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyPlannerState(fallbackGrade);
    return {
      ...createEmptyPlannerState(fallbackGrade),
      ...parsed,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : []
    };
  } catch {
    return createEmptyPlannerState(fallbackGrade);
  }
}

export function saveLocalPlannerState(state: PlannerState, userId?: string | null): void {
  try {
    localStorage.setItem(storageKeyForUser(userId), JSON.stringify(state));
  } catch {}
  pushPlannerSummaryToAndroidWidgets(state);
}

export function pushPlannerSummaryToAndroidWidgets(state: PlannerState): void {
  const today = todayISO();
  const stats = calculateDailyCompletion(state.tasks, today);
  const nextTask = state.tasks
    .filter(t => t.date >= today && t.status === 'pending')
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))[0];

  syncNativeWidgets({
    dailyGoal: stats.total > 0
      ? `Complete ${stats.total} Planned Task${stats.total === 1 ? '' : 's'}`
      : 'Plan your study day in NeoPlanner',
    tasksCompleted: stats.completed,
    tasksTotal: Math.max(1, stats.total || 3),
    reminderTitle: nextTask ? nextTask.title : 'Daily Study Session',
    reminderTime: nextTask ? nextTask.startTime : state.preferences.preferredStartTime,
    reminderSubtitle: nextTask
      ? `${nextTask.subject} • ${nextTask.date === today ? 'Today' : nextTask.date}`
      : 'Tap to manage reminders'
  }).catch(() => {});
}

export async function fetchSyncedPlannerState(params: {
  authToken: string;
  localState: PlannerState;
  userId?: string | null;
}): Promise<{ state: PlannerState; synced: boolean; error?: string }> {
  if (!params.authToken) {
    return { state: params.localState, synced: false };
  }
  try {
    const res = await fetch('/api/planner/load', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.authToken}`
      },
      body: JSON.stringify({})
    });
    if (!res.ok) {
      return { state: params.localState, synced: false, error: `Sync load returned ${res.status}` };
    }
    const data = await res.json();
    if (data?.success && data.state) {
      const merged = mergePlannerStates(params.localState, data.state);
      saveLocalPlannerState(merged, params.userId);
      return { state: merged, synced: true };
    }
    return { state: params.localState, synced: true };
  } catch {
    return { state: params.localState, synced: false, error: 'Offline — showing saved local schedule.' };
  }
}

export async function saveSyncedPlannerState(params: {
  authToken: string | null;
  state: PlannerState;
  userId?: string | null;
}): Promise<{ state: PlannerState; synced: boolean; error?: string }> {
  const stamped: PlannerState = {
    ...params.state,
    updatedAt: new Date().toISOString(),
    reminders: buildRemindersFromState(params.state)
  };
  saveLocalPlannerState(stamped, params.userId);

  if (!params.authToken) {
    return { state: stamped, synced: false };
  }
  try {
    const res = await fetch('/api/planner/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.authToken}`
      },
      body: JSON.stringify({ state: stamped })
    });
    if (!res.ok) {
      return { state: stamped, synced: false, error: `Cloud sync failed (${res.status}). Saved locally.` };
    }
    const data = await res.json();
    const syncedState: PlannerState = {
      ...stamped,
      lastSyncedAt: data?.lastSyncedAt || new Date().toISOString()
    };
    saveLocalPlannerState(syncedState, params.userId);
    return { state: syncedState, synced: true };
  } catch {
    return { state: stamped, synced: false, error: 'Offline — saved locally and ready to sync.' };
  }
}
