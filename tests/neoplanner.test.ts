import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  addDays,
  buildRemindersFromState,
  calculateDailyCompletion,
  calculateWeeklyOverview,
  computeSmartRescheduleProposal,
  createEmptyPlannerState,
  generateExamRevisionTasks,
  generateSmartFallbackSchedule,
  makeChapterDedupeKey,
  makeTaskDedupeKey,
  mergePlannerStates,
  timeToMinutes,
  todayISO
} from '../src/lib/plannerEngine';
import {
  deleteUserPlannerData,
  loadUserPlannerState,
  saveUserPlannerState
} from '../src/server/plannerService';
import { handleApiRoute } from '../src/server/api';

const today = todayISO();
const tomorrow = addDays(today, 1);

async function run() {
  console.log('Running NeoPlanner verification tests...');

  // 1. Schedule generation: no school overlap, respects max cap, deduplication
  const schedule = generateSmartFallbackSchedule(
    {
      grade: 'Grade 10',
      subjects: ['Mathematics', 'Physics', 'English'],
      schoolStartTime: '08:00',
      schoolEndTime: '14:30',
      dailyStudyHours: 2.5,
      maxDailyHours: 3.5,
      preferredStartTime: '16:30',
      difficultSubjects: ['Mathematics'],
      completedChapters: ['English: Grammar Basics'],
      incompleteChapters: ['Mathematics: Quadratics', 'Physics: Optics'],
      exams: [{ subject: 'Mathematics', title: 'Unit Test 1', examDate: addDays(today, 5) }],
      homeworkDeadlines: [{ title: 'Algebra Sheet', subject: 'Mathematics', dueDate: tomorrow, estimatedMinutes: 40 }],
      startDate: today,
      daysToPlan: 5
    },
    []
  );
  assert.ok(schedule.tasks.length > 0, 'Should generate study tasks');
  const schoolStart = timeToMinutes('08:00');
  const schoolEnd = timeToMinutes('14:30');
  const byDay = new Map<string, number>();
  const dedupeSeen = new Set<string>();
  for (const t of schedule.tasks) {
    const s = timeToMinutes(t.startTime);
    const e = timeToMinutes(t.endTime);
    assert.ok(!(s < schoolEnd && schoolStart < e), `Task ${t.title} must not overlap school hours`);
    assert.ok(!dedupeSeen.has(t.dedupeKey), `Duplicate dedupeKey detected: ${t.dedupeKey}`);
    dedupeSeen.add(t.dedupeKey);
    byDay.set(t.date, (byDay.get(t.date) || 0) + t.durationMinutes);
  }
  for (const [d, mins] of byDay.entries()) {
    assert.ok(mins <= 210, `Day ${d} exceeded max daily cap (3.5h): ${mins} min`);
  }
  console.log(`  PASS: Schedule generation (${schedule.tasks.length} tasks, no overlaps, capped, deduplicated)`);

  // 2. Daily completion & weekly overview
  const state = createEmptyPlannerState('Grade 10', ['Mathematics', 'Physics']);
  const t1 = {
    id: 't1',
    dedupeKey: makeTaskDedupeKey({ subject: 'Mathematics', title: 'Quadratics', date: today, type: 'study' }),
    title: 'Quadratics',
    subject: 'Mathematics',
    date: today,
    startTime: '16:30',
    endTime: '17:15',
    durationMinutes: 45,
    type: 'study' as const,
    priority: 'high' as const,
    status: 'completed' as const,
    source: 'manual' as const,
    reminderEnabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  const t2 = {
    id: 't2',
    dedupeKey: makeTaskDedupeKey({ subject: 'Physics', title: 'Optics Homework', date: today, type: 'homework' }),
    title: 'Optics Homework',
    subject: 'Physics',
    date: today,
    startTime: '17:30',
    endTime: '18:15',
    durationMinutes: 45,
    type: 'homework' as const,
    priority: 'critical' as const,
    status: 'missed' as const,
    deadline: tomorrow,
    source: 'manual' as const,
    reminderEnabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  state.tasks = [t1, t2];
  const daily = calculateDailyCompletion(state.tasks, today);
  assert.equal(daily.percent, 50);
  assert.equal(daily.completed, 1);
  assert.equal(daily.missed, 1);
  const weekly = calculateWeeklyOverview(state.tasks, today);
  assert.equal(weekly.length, 7);
  assert.equal(weekly[0].percent, 50);
  console.log('  PASS: Daily completion % and 7-day weekly overview');

  // 3. Smart rescheduling (confirmation proposal, preserves deadline, avoids overload)
  const proposal = computeSmartRescheduleProposal(state, 't2');
  assert.ok(proposal, 'Should return reschedule proposal');
  assert.equal(proposal.changes.length, 1);
  assert.equal(proposal.overloadPrevented, true);
  assert.equal(proposal.preservesDeadlines, true);
  // Original task must NOT be mutated
  assert.equal(state.tasks.find(t => t.id === 't2')?.status, 'missed');
  console.log(`  PASS: Smart rescheduling proposal -> ${proposal.changes[0].newDate} ${proposal.changes[0].newStart}-${proposal.changes[0].newEnd}`);

  // 4. Exam revision prioritization (unfinished & hard chapters first)
  state.chapters = [
    {
      id: 'c1',
      dedupeKey: makeChapterDedupeKey('Physics', 'Electricity'),
      subject: 'Physics',
      title: 'Electricity',
      status: 'not_started',
      difficulty: 'hard',
      revisionStatus: 'not_revised',
      updatedAt: new Date().toISOString()
    },
    {
      id: 'c2',
      dedupeKey: makeChapterDedupeKey('Physics', 'Sound'),
      subject: 'Physics',
      title: 'Sound',
      status: 'completed',
      difficulty: 'easy',
      revisionStatus: 'mastered',
      updatedAt: new Date().toISOString()
    }
  ];
  state.exams = [
    {
      id: 'e1',
      subject: 'Physics',
      title: 'Physics Midterm',
      examDate: addDays(today, 6),
      chapters: ['Electricity', 'Sound'],
      priority: 'critical',
      targetHours: 8,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
  const revPlan = generateExamRevisionTasks(state.exams[0], state.chapters, state.preferences, state.tasks);
  assert.ok(revPlan.tasks.length >= 1, 'Should generate revision tasks');
  assert.ok(revPlan.tasks[0].title.includes('Electricity'), 'Unfinished hard chapter should come first');
  console.log('  PASS: Exam Mode revision prioritizes unfinished hard chapters');

  // 5. Reminders generation & deduplication
  state.tasks.push({
    ...t1,
    id: 't3',
    dedupeKey: makeTaskDedupeKey({ subject: 'Mathematics', title: 'Revision Pass', date: addDays(today, 1), type: 'revision' }),
    title: 'Revision Pass',
    date: addDays(today, 1),
    type: 'revision',
    status: 'pending'
  });
  const reminders = buildRemindersFromState(state);
  assert.ok(reminders.length >= 2, 'Should queue upcoming reminders');
  const remKeys = new Set(reminders.map(r => r.dedupeKey));
  assert.equal(remKeys.size, reminders.length, 'Reminders must be deduplicated');
  console.log(`  PASS: Reminder generation & deduplication (${reminders.length} queued)`);

  // 6. Cross-device state merge deduplication
  const merged = mergePlannerStates(
    { ...state, updatedAt: '2026-01-01T00:00:00.000Z' },
    { ...state, updatedAt: '2026-01-02T00:00:00.000Z' }
  );
  assert.equal(merged.tasks.length, state.tasks.length, 'Merge must not duplicate tasks');
  assert.equal(merged.chapters.length, state.chapters.length, 'Merge must not duplicate chapters');
  console.log('  PASS: Cross-device merge deduplication');

  // 7. Backend storage isolation & cleanup
  const userA = '__neoplanner_test_user_a__';
  const userB = '__neoplanner_test_user_b__';
  const dbPath = path.join(process.cwd(), 'neoplanner_store.json');
  const hadDbBefore = fs.existsSync(dbPath);
  const originalDb = hadDbBefore ? fs.readFileSync(dbPath, 'utf-8') : null;
  try {
    saveUserPlannerState(userA, state);
    const loadedA = loadUserPlannerState(userA);
    const loadedB = loadUserPlannerState(userB);
    assert.ok(loadedA && loadedA.tasks.length === state.tasks.length, 'User A should load saved tasks');
    assert.equal(loadedB, null, 'User B must not see User A data');

    // Unauthenticated API calls must return 401
    const unauthLoad = await handleApiRoute('/api/planner/load', {});
    assert.equal(unauthLoad.status, 401, 'Unauthenticated /api/planner/load must return 401');
    const unauthSave = await handleApiRoute('/api/planner/save', { state });
    assert.equal(unauthSave.status, 401, 'Unauthenticated /api/planner/save must return 401');
    const unauthStatus = await handleApiRoute('/api/planner/reminders/status', {});
    assert.equal(unauthStatus.status, 401, 'Unauthenticated /api/planner/reminders/status must return 401');

    // Account deletion purge
    const removed = deleteUserPlannerData([userA]);
    assert.equal(removed, 1);
    assert.equal(loadUserPlannerState(userA), null);
    console.log('  PASS: Backend per-user isolation, 401 auth guards, and deletion purge');
  } finally {
    if (hadDbBefore && originalDb !== null) {
      fs.writeFileSync(dbPath, originalDb, 'utf-8');
    } else if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  }

  console.log('All NeoPlanner tests passed.');
}

run().catch(err => {
  console.error('NeoPlanner test failed:', err);
  process.exit(1);
});
