/**
 * Maya Habits Engine (TypeScript 1:1 mirror of src/services/mayaHabits.js)
 * Shares localStorage key + change event with Embedded Ask Maya.
 */

export const MAYA_HABITS_STORAGE_KEY = 'sentaient_maya_habits_v1';
export const MAYA_HABITS_CHANGE_EVENT = 'sentaient-maya-habits-change';
export const MAX_HABIT_RUN_HISTORY = 80;

export type HabitFrequency =
  | 'once'
  | 'interval'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'annually';

export type HabitActionType =
  | 'briefing'
  | 'ecosystem_pulse'
  | 'content_creator'
  | 'digital_admin'
  | 'flow_coach'
  | 'custom_agent';

export type HabitTone =
  | 'warm'
  | 'executive'
  | 'energetic'
  | 'calm'
  | 'coach'
  | 'playful';

export type HabitCategoryId =
  | 'all'
  | 'daily_rituals'
  | 'executive_ops'
  | 'creator_autopilot'
  | 'wellness_flow'
  | 'milestones_annual';

export interface HabitQuietHours {
  enabled: boolean;
  start: string;
  end: string;
}

export interface HabitSchedule {
  frequency: HabitFrequency;
  runAt: string;
  intervalMinutes: number;
  minuteOfHour: number;
  timeOfDay: string;
  weekdaysOnly: boolean;
  daysOfWeek: number[];
  dayOfMonth: number | 'last';
  monthOfYear: number;
  quietHours: HabitQuietHours;
  maxRuns: number | null;
  expiresAt: string;
}

export interface MayaHabit {
  id: string;
  templateId: string | null;
  icon: string;
  title: string;
  description: string;
  prompt: string;
  actionType: HabitActionType;
  targetApps: string[];
  connectedAppIds?: string[];
  tone: HabitTone;
  expressionId: string;
  bodyPoseId: string;
  speakAloud: boolean;
  notifyBrowser: boolean;
  webhookUrl: string;
  enabled: boolean;
  schedule: HabitSchedule;
  snoozedUntil: string | null;
  runCount: number;
  streakCount: number;
  lastRunAt: string | null;
  lastStatus: string | null;
  nextRunAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HabitRunLogEntry {
  id: string;
  habitId: string;
  habitTitle: string;
  trigger: 'manual' | 'scheduled';
  status: 'success' | 'error';
  summary: string;
  appsContacted: string[];
  ranAt: string;
}

export interface MayaHabitsState {
  version: number;
  habits: MayaHabit[];
  runHistory: HabitRunLogEntry[];
  lastSyncedAt: string | null;
}

export interface MayaHabitTemplate {
  id: string;
  category: Exclude<HabitCategoryId, 'all'>;
  icon: string;
  title: string;
  description: string;
  prompt: string;
  actionType: HabitActionType;
  targetApps: string[];
  connectedAppIds?: string[];
  tone: HabitTone;
  expressionId: string;
  bodyPoseId: string;
  speakAloud: boolean;
  notifyBrowser: boolean;
  schedule: Partial<HabitSchedule>;
}

export const HABIT_FREQUENCIES: Array<{
  id: HabitFrequency;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  { id: 'once', label: 'One-Time', shortLabel: 'Once', description: 'Run once at a specific date & time' },
  { id: 'interval', label: 'Every X Minutes/Hours', shortLabel: 'Interval', description: 'Repeat on a rolling interval' },
  { id: 'hourly', label: 'Hourly', shortLabel: 'Hourly', description: 'Run every hour at a chosen minute' },
  { id: 'daily', label: 'Daily', shortLabel: 'Daily', description: 'Run every day (or weekdays only)' },
  { id: 'weekly', label: 'Weekly', shortLabel: 'Weekly', description: 'Run on selected days of the week' },
  { id: 'monthly', label: 'Monthly', shortLabel: 'Monthly', description: 'Run on a day of the month or last day' },
  { id: 'annually', label: 'Annually', shortLabel: 'Annual', description: 'Run once a year on a chosen date' },
];

export const HABIT_ACTION_TYPES: Array<{
  id: HabitActionType;
  label: string;
  badge: string;
  color: string;
  description: string;
}> = [
  { id: 'briefing', label: 'Executive Briefing', badge: 'Briefing', color: 'cyan', description: 'Maya delivers a concise spoken & written summary' },
  { id: 'ecosystem_pulse', label: 'Ecosystem Pulse', badge: 'Pulse', color: 'emerald', description: 'Orchestrate insights across selected sentAIent apps' },
  { id: 'content_creator', label: 'Content Blueprint', badge: 'Creator', color: 'violet', description: 'Draft a directed script & save to Autopilot Vault' },
  { id: 'digital_admin', label: 'Digital Admin', badge: 'Admin', color: 'amber', description: 'Check inbox, calendar, legal, or operational queues' },
  { id: 'flow_coach', label: 'Flow Coach', badge: 'Flow', color: 'rose', description: 'Proactive habit coaching, reflection, or skill drill' },
  { id: 'custom_agent', label: 'Custom Agent', badge: 'Agent', color: 'sky', description: 'Run any bespoke prompt with custom tone & webhook' },
];

export const HABIT_TONES: Array<{ id: HabitTone; label: string }> = [
  { id: 'warm', label: 'Warm & Encouraging' },
  { id: 'executive', label: 'Crisp Executive' },
  { id: 'energetic', label: 'Energetic & Bold' },
  { id: 'calm', label: 'Calm & Grounded' },
  { id: 'coach', label: 'Focused Coach' },
  { id: 'playful', label: 'Playful & Creative' },
];

export const HABIT_CATEGORIES: Array<{ id: HabitCategoryId; label: string }> = [
  { id: 'all', label: 'All Templates' },
  { id: 'daily_rituals', label: 'Daily Rituals' },
  { id: 'executive_ops', label: 'Executive Ops' },
  { id: 'creator_autopilot', label: 'Creator & Autopilot' },
  { id: 'wellness_flow', label: 'Wellness & Flow' },
  { id: 'milestones_annual', label: 'Milestones & Annual' },
];

export const HABIT_DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const HABIT_MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const HABIT_TARGET_APPS = [
  { id: 'maya', label: 'Maya' },
  { id: 'contango', label: 'Contango' },
  { id: 'liquid', label: 'Liquid' },
  { id: 'autopilot', label: 'Autopilot' },
  { id: 'sphinx', label: 'Sphinx' },
  { id: 'mindwave', label: 'MindWave' },
  { id: 'fantasy', label: 'Fantasy Quant' },
  { id: 'legal', label: 'Legal' },
  { id: 'pyramid', label: 'Pyramid' },
  { id: 'matrix', label: 'Matrix' },
  { id: 'lightspeed', label: 'LightSpeed' },
  { id: 'elevate', label: 'Elevate' },
  { id: 'icebreaker', label: 'Icebreaker' },
  { id: 'interstellar', label: 'Interstellar' },
];

export const MAYA_HABIT_TEMPLATES: MayaHabitTemplate[] = [
  {
    id: 'tpl_morning_executive_pulse',
    category: 'executive_ops',
    icon: '☀️',
    title: 'Morning Executive Pulse',
    description: 'Weekday 8:00 AM briefing unifying Contango deals, Liquid cash flow, and Autopilot queue.',
    prompt: 'Deliver my morning executive pulse across Contango, Liquid, and Autopilot. Highlight top 3 priorities, any risks needing a decision today, and one high-leverage win.',
    actionType: 'ecosystem_pulse',
    targetApps: ['contango', 'liquid', 'autopilot'],
    tone: 'executive',
    expressionId: 'confident',
    bodyPoseId: 'confident',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '08:00',
      weekdaysOnly: true,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_hourly_focus_posture',
    category: 'wellness_flow',
    icon: '🧘',
    title: 'Hourly Focus & Posture Reset',
    description: 'Gentle top-of-the-hour check-in with breathing cue and MindWave focus nudge (quiet 8 PM–8 AM).',
    prompt: 'Give me a crisp 2-sentence hourly focus, hydration, and posture reset inspired by MindWave. Ask one quick question about what I am finishing before the next hour.',
    actionType: 'flow_coach',
    targetApps: ['mindwave'],
    tone: 'calm',
    expressionId: 'empathetic',
    bodyPoseId: 'relaxed',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'hourly',
      minuteOfHour: 0,
      weekdaysOnly: false,
      quietHours: { enabled: true, start: '20:00', end: '08:00' },
    },
  },
  {
    id: 'tpl_sphinx_safety_watch',
    category: 'executive_ops',
    icon: '🛡️',
    title: 'Sphinx Safety Watch',
    description: 'Every 4 hours, summarize trust & safety alerts and moderation priorities in Sphinx.',
    prompt: 'Check Sphinx safety and moderation status. Summarize any emerging anomalies, escalation thresholds, or recommended policy tweaks in 4 tight bullets.',
    actionType: 'ecosystem_pulse',
    targetApps: ['sphinx'],
    tone: 'executive',
    expressionId: 'thinking',
    bodyPoseId: 'thinking',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'interval',
      intervalMinutes: 240,
      quietHours: { enabled: true, start: '22:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_daily_autopilot_script',
    category: 'creator_autopilot',
    icon: '🎬',
    title: 'Daily Autopilot Script Drop',
    description: 'At 10:00 AM daily, draft a directed short-form video blueprint and queue it into Autopilot.',
    prompt: 'Draft a fresh 45-second high-retention video script on practical AI workflows for founders, including hook, visual beat cues, and a crisp CTA for Autopilot.',
    actionType: 'content_creator',
    targetApps: ['autopilot', 'maya'],
    tone: 'energetic',
    expressionId: 'excited',
    bodyPoseId: 'wave',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '10:00',
      weekdaysOnly: false,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_daily_language_coach',
    category: 'wellness_flow',
    icon: '🗣️',
    title: 'Daily Language Micro-Drill',
    description: 'At 6:00 PM daily, Maya runs a lively 3-minute conversational fluency mini-challenge.',
    prompt: 'Act as my playful daily language & communication flow coach. Give me one realistic real-world scenario, 2 idiomatic upgrades, and invite me to reply aloud.',
    actionType: 'flow_coach',
    targetApps: ['maya'],
    tone: 'playful',
    expressionId: 'happy',
    bodyPoseId: 'open',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '18:00',
      weekdaysOnly: false,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_midday_admin_triage',
    category: 'executive_ops',
    icon: '📋',
    title: 'Midday Admin & Queue Triage',
    description: 'Weekday 12:30 PM sweep of pending Liquid actions and Legal review items.',
    prompt: 'Perform a midday digital admin triage covering Liquid approvals and Legal contract queues. Group by Act Now, Delegate, and Wait until Friday.',
    actionType: 'digital_admin',
    targetApps: ['liquid', 'legal'],
    tone: 'executive',
    expressionId: 'confident',
    bodyPoseId: 'neutral',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '12:30',
      weekdaysOnly: true,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_evening_wind_down',
    category: 'daily_rituals',
    icon: '🌙',
    title: 'Evening Wind-Down Reflection',
    description: 'At 8:30 PM daily, close open mental loops and celebrate one progress win.',
    prompt: 'Guide my evening wind-down reflection in a calm tone. Help me capture today’s biggest win, release one lingering worry, and pick tomorrow’s first small step.',
    actionType: 'briefing',
    targetApps: ['mindwave'],
    tone: 'calm',
    expressionId: 'empathetic',
    bodyPoseId: 'relaxed',
    speakAloud: true,
    notifyBrowser: false,
    schedule: {
      frequency: 'daily',
      timeOfDay: '20:30',
      weekdaysOnly: false,
      quietHours: { enabled: false, start: '22:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_weekly_sunday_strategy',
    category: 'daily_rituals',
    icon: '🧭',
    title: 'Sunday Strategy Reset',
    description: 'Every Sunday at 5:00 PM, synthesize the upcoming week across Contango and Autopilot.',
    prompt: 'Run my Sunday strategy reset across Contango pipeline and Autopilot content calendar. Propose 3 weekly themes, 1 deep-work block plan, and what to drop.',
    actionType: 'flow_coach',
    targetApps: ['contango', 'autopilot'],
    tone: 'coach',
    expressionId: 'thinking',
    bodyPoseId: 'confident',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'weekly',
      daysOfWeek: [0],
      timeOfDay: '17:00',
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_weekly_fantasy_waiver',
    category: 'creator_autopilot',
    icon: '📈',
    title: 'Tuesday Fantasy Quant Waiver Edge',
    description: 'Every Tuesday at 9:00 AM, highlight waiver value plays and breakout risk signals.',
    prompt: 'Deliver my Tuesday Fantasy Quant waiver & matchup briefing: top upside adds, regression warnings, and 2 contrarian lineup pivots to monitor.',
    actionType: 'ecosystem_pulse',
    targetApps: ['fantasy'],
    tone: 'energetic',
    expressionId: 'excited',
    bodyPoseId: 'confident',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'weekly',
      daysOfWeek: [2],
      timeOfDay: '09:00',
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_monthly_liquid_close',
    category: 'executive_ops',
    icon: '🏦',
    title: 'Monthly Liquid & Legal Close',
    description: 'On the 1st of every month at 9:00 AM, run a close-the-books checklist.',
    prompt: 'Prepare my monthly close checklist spanning Liquid treasury/reconciliation and Legal renewals. Flag upcoming compliance deadlines and variance checks.',
    actionType: 'ecosystem_pulse',
    targetApps: ['liquid', 'legal'],
    tone: 'executive',
    expressionId: 'confident',
    bodyPoseId: 'neutral',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'monthly',
      dayOfMonth: 1,
      timeOfDay: '09:00',
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_monthly_mi_amor_spark',
    category: 'wellness_flow',
    icon: '💖',
    title: 'Monthly Mi Amor Connection Spark',
    description: 'On the 15th of every month at 6:00 PM, inspire a thoughtful date or keepsake moment.',
    prompt: 'Suggest 3 warm, creative connection rituals or surprise keepsake ideas for my Mi Amor space this month — one playful, one deeply meaningful, and one low-effort.',
    actionType: 'flow_coach',
    targetApps: ['maya'],
    tone: 'warm',
    expressionId: 'happy',
    bodyPoseId: 'open',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'monthly',
      dayOfMonth: 15,
      timeOfDay: '18:00',
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_annual_goals_retro',
    category: 'milestones_annual',
    icon: '🎉',
    title: 'Annual Vision & Goals Retro',
    description: 'Every January 15 at 9:00 AM, reflect on the year and set bold north-star milestones.',
    prompt: 'Lead my annual vision & goals retrospective covering Liquid growth, Legal readiness, and Autopilot creative reach. Draft 5 bold north-star targets and Q1 first moves.',
    actionType: 'briefing',
    targetApps: ['liquid', 'legal', 'autopilot'],
    tone: 'warm',
    expressionId: 'excited',
    bodyPoseId: 'wave',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'annually',
      monthOfYear: 1,
      dayOfMonth: 15,
      timeOfDay: '09:00',
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_daily_portfolio_market_brief',
    category: 'executive_ops',
    icon: '📊',
    title: 'Morning Portfolio & Brokerage Pulse',
    description: 'Weekday 7:30 AM briefing pulling holdings & P&L from connected investing institutions.',
    prompt: 'Review my connected brokerage and investment accounts. Summarize total portfolio value, day movers, allocation drift, and dividend or rebalancing opportunities.',
    actionType: 'ecosystem_pulse',
    targetApps: ['contango', 'liquid'],
    connectedAppIds: ['plaid_investments', 'charles_schwab', 'fidelity_investments', 'alpaca_markets'],
    tone: 'executive',
    expressionId: 'confident',
    bodyPoseId: 'confident',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '07:30',
      weekdaysOnly: true,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_daily_calendar_inbox_prep',
    category: 'daily_rituals',
    icon: '🗓️',
    title: 'Daily Calendar & Inbox Dossier',
    description: 'Weekday 7:45 AM executive brief combining Google/Outlook Calendar and urgent Gmail threads.',
    prompt: 'Prepare my morning calendar & inbox dossier: list today’s meetings with prep notes, identify conflicts or open focus blocks, and flag the top 3 urgent emails to answer.',
    actionType: 'digital_admin',
    targetApps: ['maya'],
    connectedAppIds: ['google_calendar', 'gmail', 'outlook_calendar'],
    tone: 'executive',
    expressionId: 'confident',
    bodyPoseId: 'open',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '07:45',
      weekdaysOnly: true,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_weekly_cashflow_card_audit',
    category: 'executive_ops',
    icon: '💳',
    title: 'Weekly Bank & Card Cashflow Audit',
    description: 'Every Friday at 4:00 PM, audit connected checking, savings, and card spending.',
    prompt: 'Audit my connected bank and credit card accounts for the week: total liquidity, biggest spend categories, recurring bills due soon, and any anomalies or duplicate charges.',
    actionType: 'digital_admin',
    targetApps: ['liquid'],
    connectedAppIds: ['plaid_banking', 'chase_bank', 'american_express', 'mercury_banking'],
    tone: 'executive',
    expressionId: 'thinking',
    bodyPoseId: 'neutral',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'weekly',
      daysOfWeek: [5],
      timeOfDay: '16:00',
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_morning_biometric_readiness',
    category: 'wellness_flow',
    icon: '💓',
    title: 'Morning Readiness & Schedule Fit',
    description: 'Daily 7:00 AM Flow check-in aligning Oura/Apple Health readiness with your calendar load.',
    prompt: 'Pair my morning readiness and sleep metrics with today’s calendar density. Recommend how to pace deep work, meetings, recovery breaks, and focus audio.',
    actionType: 'flow_coach',
    targetApps: ['mindwave'],
    connectedAppIds: ['oura_ring', 'apple_health', 'google_calendar'],
    tone: 'calm',
    expressionId: 'empathetic',
    bodyPoseId: 'relaxed',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '07:00',
      weekdaysOnly: false,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_pyramid_margin_pulse',
    category: 'executive_ops',
    icon: '📐',
    title: 'Weekly Pyramid Margin & Profit Pulse',
    description: 'Every Monday at 8:30 AM, unify Pyramid unit economics with Liquid treasury.',
    prompt: 'Review Pyramid profit levers alongside Liquid treasury balances. Highlight margin variance, LTV:CAC trends, and top 2 growth bets to prioritize this week.',
    actionType: 'ecosystem_pulse',
    targetApps: ['pyramid', 'liquid'],
    tone: 'executive',
    expressionId: 'confident',
    bodyPoseId: 'confident',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'weekly',
      daysOfWeek: [1],
      timeOfDay: '08:30',
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_matrix_lightspeed_ship',
    category: 'executive_ops',
    icon: '⚡',
    title: 'Matrix & LightSpeed Ship Readiness',
    description: 'Weekday 9:30 AM engineering architecture, CI/CD, and zero-trust posture check.',
    prompt: 'Check Matrix architecture health and LightSpeed edge security posture. Summarize open code risks, CSP or latency items, and today’s safest ship plan.',
    actionType: 'ecosystem_pulse',
    targetApps: ['matrix', 'lightspeed'],
    tone: 'executive',
    expressionId: 'thinking',
    bodyPoseId: 'neutral',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '09:30',
      weekdaysOnly: true,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_icebreaker_venue_drop',
    category: 'creator_autopilot',
    icon: '❄️',
    title: 'Friday Icebreaker Social & Venue Drop',
    description: 'Every Friday at 2:00 PM, draft a live social invite clip for Icebreaker & Autopilot.',
    prompt: 'Draft a lively 15-second Icebreaker venue & community invite video script with authentic hooks and queue it for Autopilot social distribution.',
    actionType: 'content_creator',
    targetApps: ['icebreaker', 'autopilot'],
    tone: 'energetic',
    expressionId: 'excited',
    bodyPoseId: 'wave',
    speakAloud: false,
    notifyBrowser: true,
    schedule: {
      frequency: 'weekly',
      daysOfWeek: [5],
      timeOfDay: '14:00',
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
    },
  },
  {
    id: 'tpl_elevate_readiness_check',
    category: 'wellness_flow',
    icon: '🏔️',
    title: 'Elevate Training & Recovery Check-In',
    description: 'Daily 6:45 AM athletic readiness, hydration & MindWave focus alignment.',
    prompt: 'Deliver my Elevate athletic recovery & training check-in paired with MindWave cognitive pacing. Recommend today’s zone-2 vs. intensity split and recovery cue.',
    actionType: 'flow_coach',
    targetApps: ['elevate', 'mindwave'],
    tone: 'coach',
    expressionId: 'happy',
    bodyPoseId: 'open',
    speakAloud: true,
    notifyBrowser: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '06:45',
      weekdaysOnly: false,
      quietHours: { enabled: false, start: '21:00', end: '06:00' },
    },
  },
];

function safeNow(nowDate?: Date | string | number): Date {
  if (nowDate instanceof Date && !Number.isNaN(nowDate.getTime())) return new Date(nowDate.getTime());
  if (typeof nowDate === 'string' || typeof nowDate === 'number') {
    const d = new Date(nowDate);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

function parseTimeOfDay(timeStr?: string, fallback = '09:00'): { hour: number; minute: number; formatted: string } {
  const raw = String(timeStr || fallback).trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw);
  if (!match) return parseTimeOfDay(fallback, '09:00');
  const hour = Math.max(0, Math.min(23, Number(match[1])));
  const minute = Math.max(0, Math.min(59, Number(match[2])));
  return { hour, minute, formatted: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

function toMinutes(hour: number, minute: number): number {
  return hour * 60 + minute;
}

export function isWithinQuietHours(date: Date, quietHours?: Partial<HabitQuietHours>): boolean {
  if (!quietHours || !quietHours.enabled) return false;
  const start = parseTimeOfDay(quietHours.start, '21:00');
  const end = parseTimeOfDay(quietHours.end, '07:00');
  const startMin = toMinutes(start.hour, start.minute);
  const endMin = toMinutes(end.hour, end.minute);
  const curMin = toMinutes(date.getHours(), date.getMinutes());
  if (startMin === endMin) return false;
  if (startMin < endMin) return curMin >= startMin && curMin < endMin;
  return curMin >= startMin || curMin < endMin;
}

function advanceOutOfQuietHours(date: Date, quietHours?: Partial<HabitQuietHours>, weekdaysOnly = false): Date {
  let cursor = new Date(date.getTime());
  for (let guard = 0; guard < 14; guard++) {
    let changed = false;
    if (weekdaysOnly && (cursor.getDay() === 0 || cursor.getDay() === 6)) {
      const shift = cursor.getDay() === 6 ? 2 : 1;
      cursor.setDate(cursor.getDate() + shift);
      if (quietHours && quietHours.enabled) {
        const end = parseTimeOfDay(quietHours.end, '07:00');
        cursor.setHours(end.hour, end.minute, 0, 0);
      }
      changed = true;
    }
    if (isWithinQuietHours(cursor, quietHours)) {
      const start = parseTimeOfDay(quietHours?.start, '21:00');
      const end = parseTimeOfDay(quietHours?.end, '07:00');
      const startMin = toMinutes(start.hour, start.minute);
      const endMin = toMinutes(end.hour, end.minute);
      const curMin = toMinutes(cursor.getHours(), cursor.getMinutes());
      const next = new Date(cursor.getTime());
      next.setHours(end.hour, end.minute, 0, 0);
      if (startMin > endMin && curMin >= startMin) {
        next.setDate(next.getDate() + 1);
      }
      cursor = next;
      changed = true;
    }
    if (!changed) break;
  }
  return cursor;
}

function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

function resolveDayInMonth(year: number, monthIndex0: number, dayOfMonth: number | 'last'): number {
  const maxDay = daysInMonth(year, monthIndex0);
  if (dayOfMonth === 'last' || String(dayOfMonth).toLowerCase() === 'last') return maxDay;
  const num = Number(dayOfMonth);
  if (!Number.isFinite(num) || num < 1) return 1;
  return Math.min(Math.floor(num), maxDay);
}

function generateId(prefix = 'habit'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function emitHabitsChange(state: MayaHabitsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(MAYA_HABITS_CHANGE_EVENT, { detail: state }));
  } catch {}
}

export function normalizeSchedule(raw: Partial<HabitSchedule> = {}): HabitSchedule {
  const freqIds = new Set<string>(HABIT_FREQUENCIES.map((f) => f.id));
  const frequency = (freqIds.has(String(raw.frequency)) ? raw.frequency : 'daily') as HabitFrequency;
  const timeOfDay = parseTimeOfDay(raw.timeOfDay, '09:00').formatted;
  const intervalMinutes = Math.max(5, Math.min(10080, Math.round(Number(raw.intervalMinutes || 60))));
  const minuteOfHour = Math.max(0, Math.min(59, Math.round(Number(raw.minuteOfHour ?? 0))));
  const daysOfWeek =
    Array.isArray(raw.daysOfWeek) && raw.daysOfWeek.length > 0
      ? Array.from(new Set(raw.daysOfWeek.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort((a, b) => a - b)
      : [1];
  const dayOfMonth: number | 'last' =
    raw.dayOfMonth === 'last' || String(raw.dayOfMonth).toLowerCase() === 'last'
      ? 'last'
      : Math.max(1, Math.min(31, Math.round(Number(raw.dayOfMonth || 1))));
  const monthOfYear = Math.max(1, Math.min(12, Math.round(Number(raw.monthOfYear || 1))));
  const qh = raw.quietHours && typeof raw.quietHours === 'object' ? raw.quietHours : { enabled: false, start: '21:00', end: '07:00' };
  return {
    frequency,
    runAt: raw.runAt ? String(raw.runAt) : '',
    intervalMinutes,
    minuteOfHour,
    timeOfDay,
    weekdaysOnly: Boolean(raw.weekdaysOnly),
    daysOfWeek,
    dayOfMonth,
    monthOfYear,
    quietHours: {
      enabled: Boolean(qh.enabled),
      start: parseTimeOfDay(qh.start, '21:00').formatted,
      end: parseTimeOfDay(qh.end, '07:00').formatted,
    },
    maxRuns: raw.maxRuns != null && Number(raw.maxRuns) > 0 ? Math.floor(Number(raw.maxRuns)) : null,
    expiresAt: raw.expiresAt ? String(raw.expiresAt) : '',
  };
}

export function normalizeHabit(raw: Omit<Partial<MayaHabit>, 'schedule'> & { schedule?: Partial<HabitSchedule> } = {}): MayaHabit {
  const nowIso = new Date().toISOString();
  const actionIds = new Set<string>(HABIT_ACTION_TYPES.map((a) => a.id));
  const toneIds = new Set<string>(HABIT_TONES.map((t) => t.id));
  const schedule = normalizeSchedule(raw.schedule || {});
  return {
    id: String(raw.id || generateId('habit')),
    templateId: raw.templateId ? String(raw.templateId) : null,
    icon: String(raw.icon || '✨').slice(0, 8),
    title: String(raw.title || 'Untitled Habit').trim().slice(0, 80) || 'Untitled Habit',
    description: String(raw.description || '').trim().slice(0, 220),
    prompt: String(raw.prompt || 'Give me a concise, helpful update based on my current priorities.').trim().slice(0, 1200),
    actionType: (actionIds.has(String(raw.actionType)) ? raw.actionType : 'briefing') as HabitActionType,
    targetApps: Array.isArray(raw.targetApps)
      ? Array.from(new Set(raw.targetApps.map((a) => String(a).trim().toLowerCase()).filter(Boolean)))
      : [],
    connectedAppIds: Array.isArray(raw.connectedAppIds)
      ? Array.from(new Set(raw.connectedAppIds.map((a) => String(a).trim().toLowerCase()).filter(Boolean)))
      : [],
    tone: (toneIds.has(String(raw.tone)) ? raw.tone : 'warm') as HabitTone,
    expressionId: String(raw.expressionId || 'happy'),
    bodyPoseId: String(raw.bodyPoseId || 'confident'),
    speakAloud: Boolean(raw.speakAloud),
    notifyBrowser: Boolean(raw.notifyBrowser),
    webhookUrl: String(raw.webhookUrl || '').trim().slice(0, 400),
    enabled: raw.enabled !== false,
    schedule,
    snoozedUntil: raw.snoozedUntil ? String(raw.snoozedUntil) : null,
    runCount: Math.max(0, Math.floor(Number(raw.runCount || 0))),
    streakCount: Math.max(0, Math.floor(Number(raw.streakCount || 0))),
    lastRunAt: raw.lastRunAt ? String(raw.lastRunAt) : null,
    lastStatus: raw.lastStatus ? String(raw.lastStatus) : null,
    nextRunAt: raw.nextRunAt ? String(raw.nextRunAt) : null,
    createdAt: raw.createdAt ? String(raw.createdAt) : nowIso,
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : nowIso,
  };
}

export function createEmptyHabitsState(): MayaHabitsState {
  return {
    version: 1,
    habits: [],
    runHistory: [],
    lastSyncedAt: null,
  };
}

export function normalizeHabitsState(raw: unknown): MayaHabitsState {
  if (!raw || typeof raw !== 'object') return createEmptyHabitsState();
  const obj = raw as Record<string, unknown>;
  return {
    version: 1,
    habits: Array.isArray(obj.habits) ? obj.habits.map((h) => normalizeHabit(h as Partial<MayaHabit>)) : [],
    runHistory: Array.isArray(obj.runHistory) ? (obj.runHistory as HabitRunLogEntry[]).slice(0, MAX_HABIT_RUN_HISTORY) : [],
    lastSyncedAt: obj.lastSyncedAt ? String(obj.lastSyncedAt) : null,
  };
}

export function computeNextRunAt(
  habitInput: Omit<Partial<MayaHabit>, 'schedule'> & { schedule?: Partial<HabitSchedule> },
  fromDate: Date | string | number = new Date()
): string | null {
  const habit = normalizeHabit(habitInput);
  if (!habit.enabled) return null;
  const now = safeNow(fromDate);
  const { schedule } = habit;

  if (schedule.maxRuns != null && habit.runCount >= schedule.maxRuns) return null;
  if (schedule.expiresAt) {
    const exp = new Date(schedule.expiresAt);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() <= now.getTime()) return null;
  }
  if (habit.snoozedUntil) {
    const snooze = new Date(habit.snoozedUntil);
    if (!Number.isNaN(snooze.getTime()) && snooze.getTime() > now.getTime()) {
      return snooze.toISOString();
    }
  }

  let candidate: Date | null = null;
  const tod = parseTimeOfDay(schedule.timeOfDay, '09:00');

  if (schedule.frequency === 'once') {
    if (habit.runCount > 0 || habit.lastRunAt) return null;
    const target = schedule.runAt ? new Date(schedule.runAt) : (habit.nextRunAt ? new Date(habit.nextRunAt) : null);
    if (!target || Number.isNaN(target.getTime())) {
      const fallback = new Date(now.getTime() + 60 * 60 * 1000);
      fallback.setSeconds(0, 0);
      candidate = fallback;
    } else {
      candidate = target;
    }
  } else if (schedule.frequency === 'interval') {
    const anchor = new Date(now.getTime() + schedule.intervalMinutes * 60 * 1000);
    anchor.setSeconds(0, 0);
    candidate = advanceOutOfQuietHours(anchor, schedule.quietHours, schedule.weekdaysOnly);
  } else if (schedule.frequency === 'hourly') {
    const next = new Date(now.getTime());
    next.setMinutes(schedule.minuteOfHour, 0, 0);
    if (next.getTime() <= now.getTime()) next.setHours(next.getHours() + 1);
    candidate = advanceOutOfQuietHours(next, schedule.quietHours, schedule.weekdaysOnly);
    if (candidate.getTime() <= now.getTime()) {
      candidate.setHours(candidate.getHours() + 1);
      candidate.setMinutes(schedule.minuteOfHour, 0, 0);
    }
  } else if (schedule.frequency === 'daily') {
    const next = new Date(now.getTime());
    next.setHours(tod.hour, tod.minute, 0, 0);
    if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
    if (schedule.weekdaysOnly) {
      while (next.getDay() === 0 || next.getDay() === 6) next.setDate(next.getDate() + 1);
    }
    candidate = advanceOutOfQuietHours(next, schedule.quietHours, schedule.weekdaysOnly);
  } else if (schedule.frequency === 'weekly') {
    const allowedDays = schedule.daysOfWeek.length > 0 ? schedule.daysOfWeek : [1];
    let found: Date | null = null;
    for (let offset = 0; offset <= 7; offset++) {
      const probe = new Date(now.getTime());
      probe.setDate(probe.getDate() + offset);
      probe.setHours(tod.hour, tod.minute, 0, 0);
      if (allowedDays.includes(probe.getDay()) && probe.getTime() > now.getTime()) {
        found = probe;
        break;
      }
    }
    candidate = advanceOutOfQuietHours(found || new Date(now.getTime() + 7 * 86400000), schedule.quietHours, false);
  } else if (schedule.frequency === 'monthly') {
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    let targetDay = resolveDayInMonth(curYear, curMonth, schedule.dayOfMonth);
    let next = new Date(curYear, curMonth, targetDay, tod.hour, tod.minute, 0, 0);
    if (next.getTime() <= now.getTime()) {
      const nextMonth = curMonth + 1;
      const nextYear = curYear + Math.floor(nextMonth / 12);
      const normMonth = nextMonth % 12;
      targetDay = resolveDayInMonth(nextYear, normMonth, schedule.dayOfMonth);
      next = new Date(nextYear, normMonth, targetDay, tod.hour, tod.minute, 0, 0);
    }
    candidate = advanceOutOfQuietHours(next, schedule.quietHours, false);
  } else if (schedule.frequency === 'annually') {
    const monthIdx = Math.max(0, Math.min(11, (schedule.monthOfYear || 1) - 1));
    let year = now.getFullYear();
    let day = resolveDayInMonth(year, monthIdx, schedule.dayOfMonth);
    let next = new Date(year, monthIdx, day, tod.hour, tod.minute, 0, 0);
    if (next.getTime() <= now.getTime()) {
      year += 1;
      day = resolveDayInMonth(year, monthIdx, schedule.dayOfMonth);
      next = new Date(year, monthIdx, day, tod.hour, tod.minute, 0, 0);
    }
    candidate = advanceOutOfQuietHours(next, schedule.quietHours, false);
  }

  if (!candidate) return null;
  if (schedule.expiresAt) {
    const exp = new Date(schedule.expiresAt);
    if (!Number.isNaN(exp.getTime()) && candidate.getTime() > exp.getTime()) return null;
  }
  return candidate.toISOString();
}

export function previewUpcomingRuns(
  habitInput: Omit<Partial<MayaHabit>, 'schedule'> & { schedule?: Partial<HabitSchedule> },
  count = 3,
  fromDate: Date | string | number = new Date()
): string[] {
  const results: string[] = [];
  const baseHabit = normalizeHabit({ ...habitInput, enabled: true, snoozedUntil: null });
  let cursor = safeNow(fromDate);
  let simRunCount = baseHabit.runCount;
  for (let i = 0; i < Math.max(0, count); i++) {
    const sim: MayaHabit = {
      ...baseHabit,
      runCount: simRunCount,
      lastRunAt: i > 0 ? cursor.toISOString() : null,
    };
    const nextIso = computeNextRunAt(sim, cursor);
    if (!nextIso) break;
    results.push(nextIso);
    simRunCount += 1;
    if (baseHabit.schedule.frequency === 'once') break;
    cursor = new Date(new Date(nextIso).getTime() + 1000);
  }
  return results;
}

export function formatTime12Hour(timeOfDay?: string): string {
  const { hour, minute } = parseTimeOfDay(timeOfDay, '09:00');
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function formatHabitScheduleLabel(rawSchedule: Partial<HabitSchedule> = {}): string {
  const s = normalizeSchedule(rawSchedule);
  const timeLabel = formatTime12Hour(s.timeOfDay);
  switch (s.frequency) {
    case 'once': {
      if (!s.runAt) return 'Once (unscheduled)';
      const d = new Date(s.runAt);
      if (Number.isNaN(d.getTime())) return 'Once';
      return `Once · ${d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
    }
    case 'interval':
      if (s.intervalMinutes % 60 === 0 && s.intervalMinutes >= 60) {
        const hrs = s.intervalMinutes / 60;
        return hrs === 1 ? 'Every hour' : `Every ${hrs} hours`;
      }
      return `Every ${s.intervalMinutes} min`;
    case 'hourly':
      return `Hourly at :${String(s.minuteOfHour).padStart(2, '0')}`;
    case 'daily':
      return s.weekdaysOnly ? `Weekdays · ${timeLabel}` : `Daily · ${timeLabel}`;
    case 'weekly': {
      const days = (s.daysOfWeek || [1]).map((d) => HABIT_DAY_LABELS[d] || '').filter(Boolean).join(', ');
      return `Weekly (${days || 'Mon'}) · ${timeLabel}`;
    }
    case 'monthly': {
      const dayLabel = s.dayOfMonth === 'last' ? 'last day' : `day ${s.dayOfMonth}`;
      return `Monthly · ${dayLabel} at ${timeLabel}`;
    }
    case 'annually': {
      const mon = HABIT_MONTH_LABELS[(s.monthOfYear || 1) - 1] || 'Jan';
      const dayLabel = s.dayOfMonth === 'last' ? 'last' : String(s.dayOfMonth);
      return `Annually · ${mon} ${dayLabel} at ${timeLabel}`;
    }
    default:
      return `Daily · ${timeLabel}`;
  }
}

export function formatRelativeCountdown(isoTs?: string | null, nowDate: Date | string | number = new Date()): string {
  if (!isoTs) return 'Paused';
  const target = new Date(isoTs);
  if (Number.isNaN(target.getTime())) return 'Unscheduled';
  const diffMs = target.getTime() - safeNow(nowDate).getTime();
  if (diffMs <= 0) return 'Due now';
  const totalMin = Math.floor(diffMs / 60000);
  if (totalMin < 1) return 'in <1m';
  if (totalMin < 60) return `in ${totalMin}m`;
  const totalHours = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  if (totalHours < 24) return remMin > 0 ? `in ${totalHours}h ${remMin}m` : `in ${totalHours}h`;
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  if (days < 30) return remHours > 0 ? `in ${days}d ${remHours}h` : `in ${days}d`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'in ~1 mo' : `in ~${months} mos`;
}

export function parseNaturalLanguageHabit(text: string, nowDate: Date | string | number = new Date()): MayaHabit {
  const input = String(text || '').trim();
  const lower = input.toLowerCase();
  const now = safeNow(nowDate);

  let frequency: HabitFrequency = 'daily';
  let intervalMinutes = 60;
  let minuteOfHour = 0;
  let timeOfDay = '09:00';
  let weekdaysOnly = false;
  let daysOfWeek = [1];
  let dayOfMonth: number | 'last' = 1;
  let monthOfYear = 1;
  let runAt = '';

  if (/\bnoon\b/.test(lower)) {
    timeOfDay = '12:00';
  } else if (/\bmidnight\b/.test(lower)) {
    timeOfDay = '00:00';
  } else {
    const timeMatch =
      /\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(input) ||
      /\bat\s+(\d{1,2}):(\d{2})\b/i.exec(input);
    if (timeMatch) {
      let hr = Number(timeMatch[1]);
      const min = timeMatch[2] ? Number(timeMatch[2]) : 0;
      const meridiem = timeMatch[3] ? timeMatch[3].toLowerCase() : '';
      if (meridiem === 'pm' && hr < 12) hr += 12;
      if (meridiem === 'am' && hr === 12) hr = 0;
      if (hr >= 0 && hr <= 23 && min >= 0 && min <= 59) {
        timeOfDay = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      }
    } else if (/\bmorning\b/.test(lower)) {
      timeOfDay = '08:00';
    } else if (/\bevening\b|\btonight\b/.test(lower)) {
      timeOfDay = '19:30';
    } else if (/\bafternoon\b/.test(lower)) {
      timeOfDay = '14:00';
    }
  }

  const everyIntervalMatch = /\bevery\s+(\d+)\s*(min|mins|minute|minutes|hr|hrs|hour|hours)\b/i.exec(lower);
  const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const shortMonths = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const dayMap: Record<string, number> = {
    sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2,
    wednesday: 3, wed: 3, thursday: 4, thu: 4, thurs: 4, friday: 5, fri: 5,
    saturday: 6, sat: 6,
  };

  if (everyIntervalMatch) {
    frequency = 'interval';
    const amount = Number(everyIntervalMatch[1]);
    intervalMinutes = everyIntervalMatch[2].startsWith('h') ? amount * 60 : amount;
  } else if (/\bhourly\b|\bevery\s+hour\b/.test(lower)) {
    frequency = 'hourly';
    const minMatch = /:(\d{2})/.exec(lower);
    if (minMatch) minuteOfHour = Math.min(59, Number(minMatch[1]));
  } else if (/\bannually\b|\byearly\b|\bevery\s+year\b/.test(lower)) {
    frequency = 'annually';
    for (let i = 0; i < 12; i++) {
      const m = new RegExp(`\\b(?:${monthNames[i]}|${shortMonths[i]})\\s+(\\d{1,2})\\b`, 'i').exec(lower);
      if (m) {
        monthOfYear = i + 1;
        dayOfMonth = Math.max(1, Math.min(31, Number(m[1])));
        break;
      }
    }
  } else if (/\bmonthly\b|\bevery\s+month\b|\blast\s+day\s+of\s+(?:the\s+)?month\b/.test(lower)) {
    frequency = 'monthly';
    if (/\blast\s+day\b/.test(lower)) {
      dayOfMonth = 'last';
    } else {
      const domMatch = /\bon\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\b/i.exec(lower);
      if (domMatch) dayOfMonth = Math.max(1, Math.min(31, Number(domMatch[1])));
    }
  } else if (/\bweekday(?:s)?\b|\bmon(?:-|\s+to\s+)fri\b/.test(lower)) {
    frequency = 'daily';
    weekdaysOnly = true;
  } else if (/\bweekend(?:s)?\b/.test(lower)) {
    frequency = 'weekly';
    daysOfWeek = [0, 6];
  } else {
    const matchedDays: number[] = [];
    for (const [word, idx] of Object.entries(dayMap)) {
      if (new RegExp(`\\b${word}s?\\b`, 'i').test(lower) && !matchedDays.includes(idx)) {
        matchedDays.push(idx);
      }
    }
    if (matchedDays.length > 0 && !/\btoday\b|\btomorrow\b/.test(lower)) {
      frequency = 'weekly';
      daysOfWeek = matchedDays.sort((a, b) => a - b);
    } else if (/\bweekly\b|\bevery\s+week\b/.test(lower)) {
      frequency = 'weekly';
      daysOfWeek = [1];
    } else if (/\bonce\b|\bone[\s-]time\b|\btomorrow\b|\btoday\b/.test(lower)) {
      frequency = 'once';
      const target = new Date(now.getTime());
      const tod = parseTimeOfDay(timeOfDay, '09:00');
      if (/\btomorrow\b/.test(lower)) target.setDate(target.getDate() + 1);
      target.setHours(tod.hour, tod.minute, 0, 0);
      if (!/\btomorrow\b/.test(lower) && target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1);
      }
      runAt = target.toISOString();
    } else {
      let foundAnnual = false;
      for (let i = 0; i < 12; i++) {
        const m = new RegExp(`\\bevery\\s+(?:${monthNames[i]}|${shortMonths[i]})\\s+(\\d{1,2})\\b`, 'i').exec(lower);
        if (m) {
          frequency = 'annually';
          monthOfYear = i + 1;
          dayOfMonth = Math.max(1, Math.min(31, Number(m[1])));
          foundAnnual = true;
          break;
        }
      }
      if (!foundAnnual) frequency = 'daily';
    }
  }

  const appMatches: string[] = [];
  const appKeywords: Array<[string, RegExp]> = [
    ['contango', /\bcontango\b/],
    ['liquid', /\bliquid\b/],
    ['autopilot', /\bautopilot\b/],
    ['sphinx', /\bsphinx\b/],
    ['mindwave', /\bmindwave\b/],
    ['fantasy', /\bfantasy(?:\s+quant)?\b/],
    ['legal', /\blegal\b/],
    ['maya', /\bmaya\b|\bmi\s+amor\b/],
  ];
  for (const [id, regex] of appKeywords) {
    if (regex.test(lower)) appMatches.push(id);
  }

  let actionType: HabitActionType = 'briefing';
  let tone: HabitTone = 'warm';
  let expressionId = 'happy';
  let bodyPoseId = 'confident';
  let icon = '✨';

  if (/\bscript\b|\bvideo\b|\bpost\b|\bcontent\b|\bautopilot\b|\breel\b/.test(lower)) {
    actionType = 'content_creator';
    tone = 'energetic';
    expressionId = 'excited';
    bodyPoseId = 'wave';
    icon = '🎬';
  } else if (/\binbox\b|\bcalendar\b|\btriage\b|\badmin\b|\bapprove\b|\bemail\b|\bcontract\b/.test(lower)) {
    actionType = 'digital_admin';
    tone = 'executive';
    expressionId = 'confident';
    bodyPoseId = 'neutral';
    icon = '📋';
  } else if (/\bpulse\b|\bexecutive\b|\bmetrics\b|\bsafety\b|\bwaiver\b|\bclose\b|\bpipeline\b/.test(lower) || appMatches.length >= 2) {
    actionType = 'ecosystem_pulse';
    tone = 'executive';
    expressionId = 'confident';
    bodyPoseId = 'confident';
    icon = '⚡';
  } else if (/\bcoach\b|\bposture\b|\bbreath\b|\bfocus\b|\breflect\b|\bcheck[\s-]in\b|\blanguage\b|\bhabit\b/.test(lower)) {
    actionType = 'flow_coach';
    tone = 'calm';
    expressionId = 'empathetic';
    bodyPoseId = 'relaxed';
    icon = '🧘';
  }

  const cleanedTitle = input
    .replace(/^(?:(?:please|maya)[,!\s]+|(?:remind me to|give me (?:a|an)?|run (?:my|a)|create (?:a|an)?)\s+)+/i, '')
    .replace(/^every\s+(?:weekday|day|week|month|year|hour|\d+\s*(?:min|mins|minute|minutes|hr|hrs|hour|hours)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thurs|fri|sat|sun|weekend)(?:s)?(?:\s+at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?)?[,!\s]*/i, '')
    .replace(/^(?:(?:give me|send me|deliver|run)(?:\s+(?:a|an|my))?\s+)+/i, '')
    .trim();
  const titleBase = cleanedTitle || input || 'Scheduled Maya Habit';
  const title = (titleBase.charAt(0).toUpperCase() + titleBase.slice(1)).slice(0, 64);

  const quietHours: HabitQuietHours = /\bno\s+quiet\b/.test(lower)
    ? { enabled: false, start: '21:00', end: '07:00' }
    : /\bquiet\b|\bnight\b/.test(lower)
      ? { enabled: true, start: '20:00', end: '08:00' }
      : { enabled: false, start: '21:00', end: '07:00' };

  const connectedAppIds: string[] = [];
  const connectedKeywords: Array<[string, RegExp]> = [
    ['charles_schwab', /\bschwab\b/],
    ['fidelity_investments', /\bfidelity\b/],
    ['vanguard', /\bvanguard\b/],
    ['robinhood', /\brobinhood\b/],
    ['interactive_brokers', /\bibkr\b|\binteractive\s+brokers\b/],
    ['alpaca_markets', /\balpaca\b/],
    ['etrade_morgan_stanley', /\be\*?trade\b|\bmorgan\s+stanley\b/],
    ['betterment', /\bbetterment\b/],
    ['wealthfront', /\bwealthfront\b/],
    ['plaid_investments', /\bplaid\s+invest|\bbrokerage\b|\bportfolio\b/],
    ['plaid_banking', /\bplaid\b|\bbank\s+accounts?\b/],
    ['chase_bank', /\bchase\b|\bjpmorgan\b/],
    ['bank_of_america', /\bbank\s+of\s+america\b|\bbofa\b/],
    ['wells_fargo', /\bwells\s+fargo\b/],
    ['citibank', /\bcitibank\b|\bciti\b/],
    ['american_express', /\bamex\b|\bamerican\s+express\b/],
    ['capital_one', /\bcapital\s+one\b/],
    ['mercury_banking', /\bmercury\b/],
    ['brex_ramp', /\bbrex\b|\bramp\b/],
    ['stripe_billing', /\bstripe\b/],
    ['quickbooks_xero', /\bquickbooks\b|\bqbo\b|\bxero\b/],
    ['google_calendar', /\bgoogle\s+calendar\b|\bgcal\b/],
    ['apple_calendar', /\bapple\s+calendar\b|\bicloud\s+calendar\b/],
    ['outlook_calendar', /\boutlook\s+calendar\b|\boffice\s*365\s+calendar\b/],
    ['calendly', /\bcalendly\b/],
    ['gmail', /\bgmail\b/],
    ['outlook_mail', /\boutlook\s+mail\b|\boutlook\s+inbox\b/],
    ['slack', /\bslack\b/],
    ['discord_webhook', /\bdiscord\b/],
    ['google_drive', /\bgoogle\s+drive\b|\bgdrive\b/],
    ['notion', /\bnotion\b/],
    ['todoist', /\btodoist\b/],
    ['linear', /\blinear\b/],
    ['hubspot', /\bhubspot\b/],
    ['salesforce', /\bsalesforce\b/],
    ['github', /\bgithub\b/],
    ['shopify', /\bshopify\b/],
    ['oura_ring', /\boura\b/],
    ['whoop', /\bwhoop\b/],
    ['apple_health', /\bapple\s+health\b/],
    ['spotify', /\bspotify\b/],
  ];
  for (const [id, regex] of connectedKeywords) {
    if (regex.test(lower)) connectedAppIds.push(id);
  }

  const draft = normalizeHabit({
    icon,
    title,
    description: `Parsed from: "${input.slice(0, 120)}"`,
    prompt: input || 'Deliver my scheduled update.',
    actionType,
    targetApps: appMatches,
    connectedAppIds,
    tone,
    expressionId,
    bodyPoseId,
    speakAloud: /\bspeak\b|\baloud\b|\bvoice\b|\btalk\b/.test(lower),
    notifyBrowser: true,
    enabled: true,
    schedule: {
      frequency,
      runAt,
      intervalMinutes,
      minuteOfHour,
      timeOfDay,
      weekdaysOnly,
      daysOfWeek,
      dayOfMonth,
      monthOfYear,
      quietHours,
    },
  });
  draft.nextRunAt = computeNextRunAt(draft, now);
  return draft;
}

export function createDefaultHabitDraft(
  overrides: Omit<Partial<MayaHabit>, 'schedule'> & { schedule?: Partial<HabitSchedule> } = {},
  nowDate: Date | string | number = new Date()
): MayaHabit {
  const base = normalizeHabit({
    id: generateId('habit'),
    icon: '✨',
    title: '',
    description: '',
    prompt: '',
    actionType: 'briefing',
    targetApps: [],
    tone: 'warm',
    expressionId: 'happy',
    bodyPoseId: 'confident',
    speakAloud: false,
    notifyBrowser: true,
    enabled: true,
    schedule: {
      frequency: 'daily',
      timeOfDay: '09:00',
      weekdaysOnly: false,
      daysOfWeek: [1, 3, 5],
      dayOfMonth: 1,
      monthOfYear: 1,
      intervalMinutes: 60,
      minuteOfHour: 0,
      quietHours: { enabled: false, start: '21:00', end: '07:00' },
      ...(overrides.schedule || {}),
    },
    ...overrides,
  });
  base.nextRunAt = computeNextRunAt(base, nowDate);
  return base;
}

export function loadHabitsState(): MayaHabitsState {
  if (typeof localStorage === 'undefined') return createEmptyHabitsState();
  try {
    const raw = localStorage.getItem(MAYA_HABITS_STORAGE_KEY);
    if (!raw) return createEmptyHabitsState();
    return normalizeHabitsState(JSON.parse(raw));
  } catch {
    return createEmptyHabitsState();
  }
}

export function saveHabitsState(state: MayaHabitsState, opts: { emit?: boolean } = {}): MayaHabitsState {
  const { emit = true } = opts;
  const normalized = normalizeHabitsState(state);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MAYA_HABITS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {}
  }
  if (emit) emitHabitsChange(normalized);
  return normalized;
}

export function upsertHabit(
  stateInput: MayaHabitsState,
  habitInput: Omit<Partial<MayaHabit>, 'schedule'> & { schedule?: Partial<HabitSchedule> },
  nowDate: Date | string | number = new Date()
): MayaHabitsState {
  const state = normalizeHabitsState(stateInput);
  const now = safeNow(nowDate);
  const existing = state.habits.find((h) => h.id === habitInput?.id);
  const merged = normalizeHabit({
    ...(existing || {}),
    ...habitInput,
    schedule: {
      ...(existing?.schedule || {}),
      ...(habitInput?.schedule || {}),
    },
    id: habitInput?.id || existing?.id || generateId('habit'),
    snoozedUntil: habitInput?.snoozedUntil !== undefined ? habitInput.snoozedUntil : null,
    createdAt: existing?.createdAt || habitInput?.createdAt || now.toISOString(),
    updatedAt: now.toISOString(),
  });
  merged.nextRunAt = merged.enabled ? computeNextRunAt(merged, now) : null;
  const nextHabits = existing
    ? state.habits.map((h) => (h.id === merged.id ? merged : h))
    : [merged, ...state.habits];
  return saveHabitsState({ ...state, habits: nextHabits });
}

export function deleteHabit(stateInput: MayaHabitsState, habitId: string): MayaHabitsState {
  const state = normalizeHabitsState(stateInput);
  return saveHabitsState({ ...state, habits: state.habits.filter((h) => h.id !== habitId) });
}

export function toggleHabitEnabled(
  stateInput: MayaHabitsState,
  habitId: string,
  nowDate: Date | string | number = new Date()
): MayaHabitsState {
  const state = normalizeHabitsState(stateInput);
  const now = safeNow(nowDate);
  const nextHabits = state.habits.map((h) => {
    if (h.id !== habitId) return h;
    const enabled = !h.enabled;
    const updated: MayaHabit = {
      ...h,
      enabled,
      snoozedUntil: enabled ? null : h.snoozedUntil,
      updatedAt: now.toISOString(),
    };
    updated.nextRunAt = enabled ? computeNextRunAt(updated, now) : null;
    return updated;
  });
  return saveHabitsState({ ...state, habits: nextHabits });
}

export function snoozeHabit(
  stateInput: MayaHabitsState,
  habitId: string,
  minutes = 30,
  nowDate: Date | string | number = new Date()
): MayaHabitsState {
  const state = normalizeHabitsState(stateInput);
  const now = safeNow(nowDate);
  const untilIso = new Date(now.getTime() + Math.max(1, Number(minutes || 30)) * 60 * 1000).toISOString();
  const nextHabits = state.habits.map((h) =>
    h.id === habitId
      ? { ...h, snoozedUntil: untilIso, nextRunAt: untilIso, updatedAt: now.toISOString() }
      : h
  );
  return saveHabitsState({ ...state, habits: nextHabits });
}

export function duplicateHabit(
  stateInput: MayaHabitsState,
  habitId: string,
  nowDate: Date | string | number = new Date()
): MayaHabitsState {
  const state = normalizeHabitsState(stateInput);
  const target = state.habits.find((h) => h.id === habitId);
  if (!target) return state;
  const now = safeNow(nowDate);
  const copy = normalizeHabit({
    ...target,
    id: generateId('habit'),
    title: `${target.title} (Copy)`.slice(0, 80),
    runCount: 0,
    streakCount: 0,
    lastRunAt: null,
    lastStatus: null,
    snoozedUntil: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });
  copy.nextRunAt = copy.enabled ? computeNextRunAt(copy, now) : null;
  return saveHabitsState({ ...state, habits: [copy, ...state.habits] });
}

export function installHabitTemplate(
  stateInput: MayaHabitsState,
  templateId: string,
  nowDate: Date | string | number = new Date()
): MayaHabitsState {
  const tpl = MAYA_HABIT_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return normalizeHabitsState(stateInput);
  const state = normalizeHabitsState(stateInput);
  const now = safeNow(nowDate);
  const habit = normalizeHabit({
    id: generateId('habit'),
    templateId: tpl.id,
    icon: tpl.icon,
    title: tpl.title,
    description: tpl.description,
    prompt: tpl.prompt,
    actionType: tpl.actionType,
    targetApps: tpl.targetApps,
    connectedAppIds: Array.isArray(tpl.connectedAppIds) ? tpl.connectedAppIds : [],
    tone: tpl.tone,
    expressionId: tpl.expressionId,
    bodyPoseId: tpl.bodyPoseId,
    speakAloud: tpl.speakAloud,
    notifyBrowser: tpl.notifyBrowser,
    enabled: true,
    schedule: tpl.schedule,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });
  habit.nextRunAt = computeNextRunAt(habit, now);
  return saveHabitsState({ ...state, habits: [habit, ...state.habits] });
}

export function getDueHabits(stateInput: MayaHabitsState, nowDate: Date | string | number = new Date()): MayaHabit[] {
  const state = normalizeHabitsState(stateInput);
  const nowMs = safeNow(nowDate).getTime();
  return state.habits.filter((h) => {
    if (!h.enabled) return false;
    if (h.schedule.maxRuns != null && h.runCount >= h.schedule.maxRuns) return false;
    if (h.schedule.expiresAt) {
      const exp = new Date(h.schedule.expiresAt).getTime();
      if (!Number.isNaN(exp) && exp <= nowMs) return false;
    }
    if (h.snoozedUntil) {
      const sn = new Date(h.snoozedUntil).getTime();
      if (!Number.isNaN(sn) && sn > nowMs) return false;
    }
    const nextIso = h.nextRunAt || computeNextRunAt(h, new Date(nowMs - 1000));
    if (!nextIso) return false;
    const nextMs = new Date(nextIso).getTime();
    return !Number.isNaN(nextMs) && nextMs <= nowMs;
  });
}

export function recordHabitRun(
  stateInput: MayaHabitsState,
  habitId: string,
  entry: Partial<HabitRunLogEntry> = {},
  nowDate: Date | string | number = new Date()
): MayaHabitsState {
  const state = normalizeHabitsState(stateInput);
  const now = safeNow(nowDate);
  const nowIso = now.toISOString();
  const status: 'success' | 'error' = entry.status === 'error' ? 'error' : 'success';
  const trigger: 'manual' | 'scheduled' = entry.trigger === 'scheduled' ? 'scheduled' : 'manual';
  const summary = String(entry.summary || '').trim().slice(0, 600);
  const appsContacted = Array.isArray(entry.appsContacted) ? entry.appsContacted : [];

  let updatedHabitTitle = 'Habit';
  const nextHabits = state.habits.map((h) => {
    if (h.id !== habitId) return h;
    updatedHabitTitle = h.title;
    const runCount = h.runCount + 1;
    const streakCount = status === 'success' ? h.streakCount + 1 : 0;
    const shouldDisable =
      h.schedule.frequency === 'once' ||
      (h.schedule.maxRuns != null && runCount >= h.schedule.maxRuns);
    const updated: MayaHabit = {
      ...h,
      runCount,
      streakCount,
      lastRunAt: nowIso,
      lastStatus: status,
      snoozedUntil: null,
      enabled: shouldDisable ? false : h.enabled,
      updatedAt: nowIso,
    };
    updated.nextRunAt = updated.enabled ? computeNextRunAt(updated, now) : null;
    return updated;
  });

  const logEntry: HabitRunLogEntry = {
    id: String(entry.id || generateId('run')),
    habitId,
    habitTitle: entry.habitTitle || updatedHabitTitle,
    trigger,
    status,
    summary,
    appsContacted,
    ranAt: entry.ranAt || nowIso,
  };

  return saveHabitsState({
    ...state,
    habits: nextHabits,
    runHistory: [logEntry, ...state.runHistory].slice(0, MAX_HABIT_RUN_HISTORY),
  });
}

export function exportHabitsJson(stateInput: MayaHabitsState): string {
  const state = normalizeHabitsState(stateInput);
  return JSON.stringify(
    {
      schema: 'sentaient_maya_habits_v1',
      exportedAt: new Date().toISOString(),
      habits: state.habits,
      runHistory: state.runHistory,
    },
    null,
    2
  );
}

export function importHabitsJson(
  stateInput: MayaHabitsState,
  jsonText: string | Record<string, unknown>,
  nowDate: Date | string | number = new Date()
): MayaHabitsState {
  const state = normalizeHabitsState(stateInput);
  const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  const incomingHabits = Array.isArray((parsed as Record<string, unknown>)?.habits)
    ? ((parsed as Record<string, unknown>).habits as Array<Partial<MayaHabit>>)
    : Array.isArray(parsed)
      ? (parsed as Array<Partial<MayaHabit>>)
      : [];
  if (incomingHabits.length === 0) throw new Error('No habits found in imported JSON.');

  const byId = new Map(state.habits.map((h) => [h.id, h]));
  for (const raw of incomingHabits) {
    const h = normalizeHabit(raw);
    h.nextRunAt = h.enabled ? computeNextRunAt(h, nowDate) : null;
    const prev = byId.get(h.id);
    if (!prev || new Date(h.updatedAt).getTime() >= new Date(prev.updatedAt).getTime()) {
      byId.set(h.id, h);
    }
  }
  const incomingHistory = Array.isArray((parsed as Record<string, unknown>)?.runHistory)
    ? ((parsed as Record<string, unknown>).runHistory as HabitRunLogEntry[])
    : [];
  const histMap = new Map(state.runHistory.map((r) => [r.id, r]));
  for (const r of incomingHistory) {
    if (r?.id && !histMap.has(r.id)) histMap.set(r.id, r);
  }
  const mergedHistory = Array.from(histMap.values())
    .sort((a, b) => new Date(b.ranAt || 0).getTime() - new Date(a.ranAt || 0).getTime())
    .slice(0, MAX_HABIT_RUN_HISTORY);
  return saveHabitsState({
    ...state,
    habits: Array.from(byId.values()),
    runHistory: mergedHistory,
  });
}

export async function syncHabitsWithCloud(opts: {
  userId?: string;
  state?: MayaHabitsState | null;
  endpoint?: string;
  fetchFn?: typeof fetch | null;
} = {}): Promise<{ synced: boolean; state: MayaHabitsState; offline?: boolean; status?: number }> {
  const {
    userId = 'local_default',
    state = null,
    endpoint = '/api/maya-habits',
    fetchFn = typeof fetch === 'function' ? fetch : null,
  } = opts;
  const localState = normalizeHabitsState(state || loadHabitsState());
  if (!fetchFn) return { synced: false, state: localState, offline: true };
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'sync',
        userId,
        habits: localState.habits,
        runHistory: localState.runHistory,
      }),
    });
    if (!res.ok) return { synced: false, state: localState, status: res.status };
    const payload = await res.json();
    const merged = saveHabitsState({
      version: 1,
      habits: Array.isArray(payload?.habits) ? payload.habits : localState.habits,
      runHistory: Array.isArray(payload?.runHistory) ? payload.runHistory : localState.runHistory,
      lastSyncedAt: new Date().toISOString(),
    });
    return { synced: true, state: merged };
  } catch {
    return { synced: false, state: localState, offline: true };
  }
}

export async function logHabitRunToCloud(opts: {
  userId?: string;
  habit?: MayaHabit;
  runEntry?: HabitRunLogEntry;
  endpoint?: string;
  fetchFn?: typeof fetch | null;
} = {}): Promise<Record<string, unknown>> {
  const {
    userId = 'local_default',
    habit,
    runEntry,
    endpoint = '/api/maya-habits',
    fetchFn = typeof fetch === 'function' ? fetch : null,
  } = opts;
  if (!fetchFn || !habit) return { logged: false, offline: true };
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'log_run',
        userId,
        habitId: habit.id,
        habitTitle: habit.title,
        webhookUrl: habit.webhookUrl || '',
        runEntry,
      }),
    });
    if (!res.ok) return { logged: false, status: res.status };
    return await res.json();
  } catch {
    return { logged: false, offline: true };
  }
}
