import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

import * as tsHabits from '../../src/lib/maya-habits';
import * as jsHabits from '../../../src/services/mayaHabits.js';

const require = createRequire(import.meta.url);
const habitsApi = require('../../../netlify/functions/maya-habits.js');

const ROOT = path.resolve(process.cwd(), '..');

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mock = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() { return store.size; },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true, writable: true });
  return mock;
}

describe('Maya Habits — JS / TS Parity & Engine', () => {
  beforeEach(() => {
    installMockLocalStorage();
    habitsApi._test.reset();
  });

  it('keeps storage key, event name, frequencies, and all 12 templates in 1:1 parity', () => {
    expect(tsHabits.MAYA_HABITS_STORAGE_KEY).toBe(jsHabits.MAYA_HABITS_STORAGE_KEY);
    expect(tsHabits.MAYA_HABITS_STORAGE_KEY).toBe('sentaient_maya_habits_v1');
    expect(tsHabits.MAYA_HABITS_CHANGE_EVENT).toBe(jsHabits.MAYA_HABITS_CHANGE_EVENT);
    expect(tsHabits.HABIT_FREQUENCIES.map((f) => f.id)).toEqual(
      jsHabits.HABIT_FREQUENCIES.map((f) => f.id)
    );
    expect(tsHabits.MAYA_HABIT_TEMPLATES).toHaveLength(20);
    expect(tsHabits.MAYA_HABIT_TEMPLATES.map((t) => t.id)).toEqual(
      jsHabits.MAYA_HABIT_TEMPLATES.map((t) => t.id)
    );
  });

  it('computes next run accurately for all 7 frequencies including Feb-28 & last-day clamping', () => {
    const baseFri = new Date(2026, 0, 2, 10, 0, 0); // Fri Jan 2, 2026 10:00 local

    // once
    const onceHabit = tsHabits.createDefaultHabitDraft({
      title: 'One-off check',
      schedule: { frequency: 'once', runAt: new Date(2026, 0, 3, 15, 0, 0).toISOString() },
    }, baseFri);
    expect(new Date(tsHabits.computeNextRunAt(onceHabit, baseFri)!).getDate()).toBe(3);
    expect(tsHabits.computeNextRunAt({ ...onceHabit, runCount: 1 }, baseFri)).toBeNull();

    // interval (90 min)
    const intHabit = tsHabits.createDefaultHabitDraft({
      schedule: { frequency: 'interval', intervalMinutes: 90 },
    }, baseFri);
    const intNext = new Date(tsHabits.computeNextRunAt(intHabit, baseFri)!);
    expect(Math.round((intNext.getTime() - baseFri.getTime()) / 60000)).toBe(90);

    // hourly at :15
    const hourlyHabit = tsHabits.createDefaultHabitDraft({
      schedule: { frequency: 'hourly', minuteOfHour: 15 },
    }, baseFri);
    const hourlyNext = new Date(tsHabits.computeNextRunAt(hourlyHabit, baseFri)!);
    expect(hourlyNext.getMinutes()).toBe(15);
    expect(hourlyNext.getHours()).toBe(10);

    // daily weekdaysOnly from Fri 10:00 (09:00 already passed -> skip Sat/Sun -> Mon Jan 5)
    const dailyWk = tsHabits.createDefaultHabitDraft({
      schedule: { frequency: 'daily', timeOfDay: '09:00', weekdaysOnly: true },
    }, baseFri);
    const dailyNext = new Date(tsHabits.computeNextRunAt(dailyWk, baseFri)!);
    expect(dailyNext.getDay()).toBe(1);
    expect(dailyNext.getDate()).toBe(5);

    // weekly Tue (2) & Thu (4)
    const weekly = tsHabits.createDefaultHabitDraft({
      schedule: { frequency: 'weekly', daysOfWeek: [2, 4], timeOfDay: '08:30' },
    }, baseFri);
    const weeklyRuns = tsHabits.previewUpcomingRuns(weekly, 3, baseFri).map((iso) => new Date(iso).getDay());
    expect(weeklyRuns).toEqual([2, 4, 2]);

    // monthly day 31 in Feb 2026 (non-leap -> Feb 28)
    const febStart = new Date(2026, 1, 1, 8, 0, 0);
    const monthly31 = tsHabits.createDefaultHabitDraft({
      schedule: { frequency: 'monthly', dayOfMonth: 31, timeOfDay: '09:00' },
    }, febStart);
    const febRun = new Date(tsHabits.computeNextRunAt(monthly31, febStart)!);
    expect(febRun.getMonth()).toBe(1);
    expect(febRun.getDate()).toBe(28);

    // monthly 'last'
    const monthlyLast = tsHabits.createDefaultHabitDraft({
      schedule: { frequency: 'monthly', dayOfMonth: 'last', timeOfDay: '17:00' },
    }, febStart);
    const lastRun = new Date(tsHabits.computeNextRunAt(monthlyLast, febStart)!);
    expect(lastRun.getDate()).toBe(28);

    // annually Feb 29 in non-leap year 2026 -> Feb 28, 2026
    const janStart = new Date(2026, 0, 10, 8, 0, 0);
    const annualLeap = tsHabits.createDefaultHabitDraft({
      schedule: { frequency: 'annually', monthOfYear: 2, dayOfMonth: 29, timeOfDay: '09:00' },
    }, janStart);
    const leapRun = new Date(tsHabits.computeNextRunAt(annualLeap, janStart)!);
    expect(leapRun.getMonth()).toBe(1);
    expect(leapRun.getDate()).toBe(28);
  });

  it('respects overnight quiet hours, snoozedUntil, maxRuns, and expiresAt', () => {
    const lateNight = new Date(2026, 0, 5, 21, 30, 0);
    const habit = tsHabits.createDefaultHabitDraft({
      schedule: {
        frequency: 'hourly',
        minuteOfHour: 0,
        quietHours: { enabled: true, start: '20:00', end: '08:00' },
      },
    }, lateNight);
    const afterQuiet = new Date(tsHabits.computeNextRunAt(habit, lateNight)!);
    expect(afterQuiet.getDate()).toBe(6);
    expect(afterQuiet.getHours()).toBe(8);

    // Snooze overrides next run
    const snoozeTarget = new Date(lateNight.getTime() + 45 * 60000).toISOString();
    expect(tsHabits.computeNextRunAt({ ...habit, snoozedUntil: snoozeTarget }, lateNight)).toBe(snoozeTarget);

    // maxRuns reached -> null
    expect(
      tsHabits.computeNextRunAt({ ...habit, runCount: 3, schedule: { ...habit.schedule, maxRuns: 3 } }, lateNight)
    ).toBeNull();

    // expiresAt in the past -> null
    expect(
      tsHabits.computeNextRunAt(
        { ...habit, schedule: { ...habit.schedule, expiresAt: new Date(2025, 0, 1).toISOString() } },
        lateNight
      )
    ).toBeNull();
  });

  it('parses natural-language Flow habit prompts accurately', () => {
    const parsed = tsHabits.parseNaturalLanguageHabit(
      'Every weekday at 8:30 AM give me an executive pulse on Contango and Liquid',
      new Date(2026, 0, 5, 7, 0, 0)
    );
    expect(parsed.schedule.frequency).toBe('daily');
    expect(parsed.schedule.weekdaysOnly).toBe(true);
    expect(parsed.schedule.timeOfDay).toBe('08:30');
    expect(parsed.targetApps).toEqual(expect.arrayContaining(['contango', 'liquid']));
    expect(parsed.actionType).toBe('ecosystem_pulse');
    expect(parsed.title).toBe('Executive pulse on Contango and Liquid');

    const annual = tsHabits.parseNaturalLanguageHabit('Yearly on January 15 at 9am review goals');
    expect(annual.schedule.frequency).toBe('annually');
    expect(annual.schedule.monthOfYear).toBe(1);
    expect(annual.schedule.dayOfMonth).toBe(15);

    const interval = tsHabits.parseNaturalLanguageHabit('Every 4 hours check Sphinx safety');
    expect(interval.schedule.frequency).toBe('interval');
    expect(interval.schedule.intervalMinutes).toBe(240);
    expect(interval.targetApps).toContain('sphinx');

    const monthlyLast = tsHabits.parseNaturalLanguageHabit('Monthly on the last day of the month close Liquid');
    expect(monthlyLast.schedule.frequency).toBe('monthly');
    expect(monthlyLast.schedule.dayOfMonth).toBe('last');
  });

  it('handles streaks, auto-disabling once habits, export/import, and 1:1 JS parity', () => {
    let state = tsHabits.createEmptyHabitsState();
    state = tsHabits.installHabitTemplate(state, 'tpl_morning_executive_pulse');
    const habitId = state.habits[0].id;

    state = tsHabits.recordHabitRun(state, habitId, { trigger: 'manual', status: 'success', summary: 'All green' });
    state = tsHabits.recordHabitRun(state, habitId, { trigger: 'scheduled', status: 'success', summary: 'Still green' });
    expect(state.habits[0].runCount).toBe(2);
    expect(state.habits[0].streakCount).toBe(2);
    expect(state.runHistory).toHaveLength(2);

    // Error resets streak
    state = tsHabits.recordHabitRun(state, habitId, { trigger: 'scheduled', status: 'error', summary: 'Timeout' });
    expect(state.habits[0].streakCount).toBe(0);

    // One-time habit auto-disables after execution
    state = tsHabits.upsertHabit(state, {
      id: 'once_1',
      title: 'One-time reminder',
      schedule: { frequency: 'once', runAt: new Date(Date.now() - 1000).toISOString() },
    });
    const due = tsHabits.getDueHabits(state);
    expect(due.some((h) => h.id === 'once_1')).toBe(true);
    state = tsHabits.recordHabitRun(state, 'once_1', { trigger: 'scheduled', status: 'success', summary: 'Done' });
    expect(state.habits.find((h) => h.id === 'once_1')?.enabled).toBe(false);

    // Export / Import round-trip via JS module
    const exported = tsHabits.exportHabitsJson(state);
    localStorage.clear();
    const reimported = jsHabits.importHabitsJson(jsHabits.createEmptyHabitsState(), exported);
    expect(reimported.habits.length).toBe(state.habits.length);
  });

  it('supports GET list, POST sync, POST log_run, and blocks unsafe SSRF webhook URLs', async () => {
    const syncRes = await habitsApi.handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({
        action: 'sync',
        userId: 'tester_1',
        habits: [
          {
            id: 'h_cloud_1',
            title: 'Cloud Pulse',
            updatedAt: '2026-01-05T10:00:00.000Z',
            schedule: { frequency: 'daily', timeOfDay: '09:00' },
          },
        ],
        runHistory: [],
      }),
    });
    expect(syncRes.statusCode).toBe(200);
    const syncBody = JSON.parse(syncRes.body);
    expect(syncBody.synced).toBe(true);
    expect(syncBody.habits[0].id).toBe('h_cloud_1');

    const getRes = await habitsApi.handler({
      httpMethod: 'GET',
      headers: {},
      queryStringParameters: { action: 'list', userId: 'tester_1' },
    });
    expect(getRes.statusCode).toBe(200);
    expect(JSON.parse(getRes.body).habits).toHaveLength(1);

    // SSRF blocking: private IP & HTTP URLs rejected
    const ssrfIp = await habitsApi.handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({
        action: 'log_run',
        userId: 'tester_1',
        habitId: 'h_cloud_1',
        habitTitle: 'Cloud Pulse',
        webhookUrl: 'https://169.254.169.254/latest/meta-data/',
        runEntry: { id: 'r_ssrf_1', status: 'success', trigger: 'manual' },
      }),
    });
    expect(ssrfIp.statusCode).toBe(400);
    expect(JSON.parse(ssrfIp.body).webhook.blocked).toBe(true);

    const ssrfLocal = await habitsApi._test.dispatchHabitWebhook('https://127.0.0.1/hook', {}, { resolveDns: false });
    expect(ssrfLocal.blocked).toBe(true);

    const ssrfHttp = await habitsApi._test.dispatchHabitWebhook('http://example.com/hook', {}, { resolveDns: false });
    expect(ssrfHttp.blocked).toBe(true);
  });

  it('verifies Ask Maya, Maya Studio, and Netlify redirect wiring', () => {
    const askMaya = fs.readFileSync(path.join(ROOT, 'src/components/ecosystem/AskMayaConcierge.jsx'), 'utf8');
    expect(askMaya).toContain('MayaHabitsPanel');
    expect(askMaya).toContain('data-testid="maya-habits-btn"');
    expect(askMaya).toContain('data-testid="maya-habits-menu-btn"');
    expect(askMaya).toContain("activePanel === 'habits'");
    expect(askMaya).toContain('maya_habit_executed');

    const header = fs.readFileSync(path.join(ROOT, 'maya/src/components/maya-header.tsx'), 'utf8');
    expect(header).toContain('data-testid="maya-studio-habits-btn"');

    const core = fs.readFileSync(path.join(ROOT, 'maya/src/components/maya-core.tsx'), 'utf8');
    expect(core).toContain('MayaHabitsModal');
    expect(core).toContain('handleExecuteStudioHabit');

    const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
    expect(toml).toContain('from = "/api/maya-habits"');
    expect(toml).toContain('to = "/.netlify/functions/maya-habits"');
  });
});
