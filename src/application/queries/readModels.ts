import { addDays, startOfWeek, daysLeftInWeek, type LocalDate } from '@/domain/dates';
import { type Initiative } from '@/domain/initiative';
import { activeInitiatives, findInitiative, type PlannerState } from '@/domain/plannerState';
import {
  countSessionsInWeek, currentStreakWeeks, deadlinePace, lastSessionDate, minutesBetween, minutesPerDay,
  weeklyConsistency, weeklyCounts, weeklyStatus,
  type DeadlinePace, type WeekConsistency, type WeekCount, type WeeklyStatus,
} from '@/domain/progress';
import { dueReminders, type DueReminder } from '@/domain/reminders';
import { type Session } from '@/domain/session';

const STATUS_ORDER: Record<WeeklyStatus['kind'], number> = { idle: 0, behind: 1, 'on-pace': 2, done: 3 };
const MAX_REMINDERS_SHOWN = 2;
const PLAN_SPARKLINE_WEEKS = 8;
const DETAIL_CHART_WEEKS = 12;
const CONSISTENCY_WEEKS = 12;
const RECENT_SESSIONS = 8;
const BALANCE_WINDOW_DAYS = 30;
const COMPLETED_WEEKS_FOR_AVERAGE = 4;

export interface Progress { done: number; planned: number }
export interface InitiativeRow { initiative: Initiative; sessionsDone: number; status: WeeklyStatus }

export interface TodayOverview {
  weekStart: LocalDate;
  daysLeft: number;
  total: Progress;
  career: Progress;
  hobby: Progress;
  rows: InitiativeRow[];
  reminders: DueReminder[];
}

const sumProgress = (rows: InitiativeRow[]): Progress => ({
  done: rows.reduce((sum, r) => sum + Math.min(r.initiative.sessionsPerWeek, r.sessionsDone), 0),
  planned: rows.reduce((sum, r) => sum + r.initiative.sessionsPerWeek, 0),
});

function rowFor(state: PlannerState, initiative: Initiative, today: LocalDate): InitiativeRow {
  return {
    initiative,
    sessionsDone: countSessionsInWeek(state.sessions, initiative.id, startOfWeek(today)),
    status: weeklyStatus(state.sessions, initiative, today),
  };
}

/** Initiatives that need attention come first, finished ones last. */
export function todayOverview(state: PlannerState, today: LocalDate): TodayOverview {
  const rows = activeInitiatives(state)
    .map((i) => rowFor(state, i, today))
    .sort((a, b) => STATUS_ORDER[a.status.kind] - STATUS_ORDER[b.status.kind] || a.initiative.name.localeCompare(b.initiative.name));
  return {
    weekStart: startOfWeek(today),
    daysLeft: daysLeftInWeek(today),
    total: sumProgress(rows),
    career: sumProgress(rows.filter((r) => r.initiative.kind === 'career')),
    hobby: sumProgress(rows.filter((r) => r.initiative.kind === 'hobby')),
    rows,
    reminders: dueReminders(state, today).slice(0, MAX_REMINDERS_SHOWN),
  };
}

export interface PlanCard extends InitiativeRow { streakWeeks: number; pace: DeadlinePace | null; recentWeeks: WeekCount[] }
export interface PlanOverview { cards: PlanCard[]; archived: Initiative[] }

export function planOverview(state: PlannerState, today: LocalDate): PlanOverview {
  return {
    cards: activeInitiatives(state).map((i) => ({
      ...rowFor(state, i, today),
      streakWeeks: currentStreakWeeks(state.sessions, i, today),
      pace: deadlinePace(i, today),
      recentWeeks: weeklyCounts(state.sessions, i, today, PLAN_SPARKLINE_WEEKS),
    })),
    archived: state.initiatives.filter((i) => i.archived),
  };
}

export interface InitiativeDetail extends InitiativeRow {
  streakWeeks: number;
  pace: DeadlinePace | null;
  weeks: WeekCount[];
  totalMinutes: number;
  sessionCount: number;
  lastSession: LocalDate | null;
  recentSessions: Session[];
}

export function initiativeDetail(state: PlannerState, id: string, today: LocalDate): InitiativeDetail | null {
  const initiative = findInitiative(state, id);
  if (!initiative) return null;
  const sessions = state.sessions.filter((s) => s.initiativeId === id);
  return {
    ...rowFor(state, initiative, today),
    streakWeeks: currentStreakWeeks(state.sessions, initiative, today),
    pace: deadlinePace(initiative, today),
    weeks: weeklyCounts(state.sessions, initiative, today, DETAIL_CHART_WEEKS),
    totalMinutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
    sessionCount: sessions.length,
    lastSession: lastSessionDate(state.sessions, id),
    recentSessions: [...sessions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, RECENT_SESSIONS),
  };
}

export interface ProgressTableRow {
  initiative: Initiative;
  sessionsDone: number;
  /** Share of planned sessions completed over the last four full weeks, or null before any full week. */
  fourWeekRatio: number | null;
  streakWeeks: number;
  minutesLast30Days: number;
  lastSession: LocalDate | null;
}

export interface ProgressReport {
  thisWeek: Progress;
  minutesThisWeek: number;
  averageConsistency: number | null;
  longestStreak: { weeks: number; initiative: Initiative | null };
  consistency: WeekConsistency[];
  minutesPerDay: Map<LocalDate, number>;
  balance: { careerMinutes: number; hobbyMinutes: number };
  rows: ProgressTableRow[];
}

function fourWeekRatio(state: PlannerState, initiative: Initiative, today: LocalDate): number | null {
  const thisWeek = startOfWeek(today);
  let planned = 0;
  let done = 0;
  for (let weeksAgo = 1; weeksAgo <= COMPLETED_WEEKS_FOR_AVERAGE; weeksAgo++) {
    const week = addDays(thisWeek, -7 * weeksAgo);
    if (week < startOfWeek(initiative.createdOn)) continue;
    planned += initiative.sessionsPerWeek;
    done += Math.min(initiative.sessionsPerWeek, countSessionsInWeek(state.sessions, initiative.id, week));
  }
  return planned > 0 ? done / planned : null;
}

export function progressReport(state: PlannerState, today: LocalDate): ProgressReport {
  const active = activeInitiatives(state);
  const consistency = weeklyConsistency(state.initiatives, state.sessions, today, CONSISTENCY_WEEKS);
  const completed = consistency.filter((w) => !w.isCurrent && w.ratio !== null).slice(-COMPLETED_WEEKS_FOR_AVERAGE);
  const thisWeekStart = startOfWeek(today);
  const windowStart = addDays(today, -(BALANCE_WINDOW_DAYS - 1));
  const idsOf = (kind: Initiative['kind']) => active.filter((i) => i.kind === kind).map((i) => i.id);
  const current = consistency[consistency.length - 1];

  let longest: ProgressReport['longestStreak'] = { weeks: 0, initiative: null };
  const rows = active.map((initiative): ProgressTableRow => {
    const streakWeeks = currentStreakWeeks(state.sessions, initiative, today);
    if (streakWeeks > longest.weeks) longest = { weeks: streakWeeks, initiative };
    return {
      initiative,
      sessionsDone: countSessionsInWeek(state.sessions, initiative.id, thisWeekStart),
      fourWeekRatio: fourWeekRatio(state, initiative, today),
      streakWeeks,
      minutesLast30Days: minutesBetween(state.sessions, [initiative.id], windowStart, today),
      lastSession: lastSessionDate(state.sessions, initiative.id),
    };
  });

  return {
    thisWeek: { done: current.done, planned: current.planned },
    minutesThisWeek: minutesBetween(state.sessions, null, thisWeekStart, addDays(thisWeekStart, 6)),
    averageConsistency: completed.length > 0 ? completed.reduce((sum, w) => sum + (w.ratio ?? 0), 0) / completed.length : null,
    longestStreak: longest,
    consistency,
    minutesPerDay: minutesPerDay(state.sessions),
    balance: {
      careerMinutes: minutesBetween(state.sessions, idsOf('career'), windowStart, today),
      hobbyMinutes: minutesBetween(state.sessions, idsOf('hobby'), windowStart, today),
    },
    rows,
  };
}
