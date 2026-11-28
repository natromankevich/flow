import { addDays, daysBetween, daysLeftInWeek, endOfWeek, isBetween, startOfWeek, type LocalDate } from './dates';
import { milestoneCounts, reminderThresholdDays, type Initiative } from './initiative';
import { type Session } from './session';

const DAYS_PER_WEEK = 7;

export function countSessionsInWeek(sessions: readonly Session[], initiativeId: string, weekStart: LocalDate): number {
  const weekEnd = addDays(weekStart, 6);
  return sessions.filter((s) => s.initiativeId === initiativeId && isBetween(s.date, weekStart, weekEnd)).length;
}

/** Minutes worked in [from, to]. Pass null to count every initiative. */
export function minutesBetween(
  sessions: readonly Session[],
  initiativeIds: readonly string[] | null,
  from: LocalDate,
  to: LocalDate,
): number {
  return sessions
    .filter((s) => (initiativeIds === null || initiativeIds.includes(s.initiativeId)) && isBetween(s.date, from, to))
    .reduce((sum, s) => sum + s.minutes, 0);
}

export function lastSessionDate(sessions: readonly Session[], initiativeId: string): LocalDate | null {
  let latest: LocalDate | null = null;
  for (const s of sessions) if (s.initiativeId === initiativeId && (latest === null || s.date > latest)) latest = s.date;
  return latest;
}

/** Days since the last session, or since creation when there has been none. */
export function daysSinceLastSession(sessions: readonly Session[], initiative: Initiative, today: LocalDate): number {
  const reference = lastSessionDate(sessions, initiative.id) ?? initiative.createdOn;
  return Math.max(0, daysBetween(today, reference));
}

/** Consecutive weeks (ending now) in which the weekly target was met. The current week counts once it is met. */
export function currentStreakWeeks(sessions: readonly Session[], initiative: Initiative, today: LocalDate): number {
  const thisWeek = startOfWeek(today);
  const firstWeek = startOfWeek(initiative.createdOn);
  const met = (week: LocalDate): boolean => countSessionsInWeek(sessions, initiative.id, week) >= initiative.sessionsPerWeek;
  let streak = met(thisWeek) ? 1 : 0;
  for (let week = addDays(thisWeek, -DAYS_PER_WEEK); week >= firstWeek && met(week); week = addDays(week, -DAYS_PER_WEEK)) {
    streak++;
  }
  return streak;
}

export type WeeklyStatusKind = 'done' | 'idle' | 'behind' | 'on-pace';
export interface WeeklyStatus {
  readonly kind: WeeklyStatusKind;
  readonly label: string;
}

export function weeklyStatus(sessions: readonly Session[], initiative: Initiative, today: LocalDate): WeeklyStatus {
  const done = countSessionsInWeek(sessions, initiative.id, startOfWeek(today));
  const remaining = Math.max(0, initiative.sessionsPerWeek - done);
  const idleDays = daysSinceLastSession(sessions, initiative, today);
  if (remaining === 0) return { kind: 'done', label: 'Week complete' };
  if (idleDays >= reminderThresholdDays(initiative)) return { kind: 'idle', label: `Idle ${idleDays} days` };
  if (remaining > daysLeftInWeek(today)) return { kind: 'behind', label: 'Behind this week' };
  return { kind: 'on-pace', label: 'On pace' };
}

export type PaceVerdict = 'on-track' | 'slightly-behind' | 'behind' | 'finished' | 'overdue' | 'no-milestones';
export interface DeadlinePace {
  readonly verdict: PaceVerdict;
  readonly label: string;
  readonly daysLeft: number;
  readonly timeUsed: number;
  readonly milestonesDone: number | null;
  readonly milestoneCounts: { done: number; total: number };
}

const SLIGHT_LAG = 0;
const CLEAR_LAG = 0.1;

/** Compares the share of time used with the share of milestones completed. Null without a deadline. */
export function deadlinePace(initiative: Initiative, today: LocalDate): DeadlinePace | null {
  if (!initiative.deadline) return null;
  const totalDays = Math.max(1, daysBetween(initiative.deadline, initiative.createdOn));
  const usedDays = Math.min(Math.max(daysBetween(today, initiative.createdOn), 0), totalDays);
  const daysLeft = daysBetween(initiative.deadline, today);
  const { done, total } = milestoneCounts(initiative);
  const timeUsed = usedDays / totalDays;
  const milestoneShare = total > 0 ? done / total : null;
  const base = { daysLeft, timeUsed, milestonesDone: milestoneShare, milestoneCounts: { done, total } };
  const allDone = total > 0 && done === total;

  if (allDone) return { ...base, verdict: 'finished', label: 'Finished' };
  if (daysLeft < 0) return { ...base, verdict: 'overdue', label: 'Past deadline' };
  if (milestoneShare === null) return { ...base, verdict: 'no-milestones', label: 'No milestones yet' };
  if (milestoneShare + CLEAR_LAG < timeUsed) return { ...base, verdict: 'behind', label: 'Behind pace' };
  if (milestoneShare + SLIGHT_LAG < timeUsed) return { ...base, verdict: 'slightly-behind', label: 'Slightly behind' };
  return { ...base, verdict: 'on-track', label: 'On track' };
}

export interface WeekCount {
  readonly weekStart: LocalDate;
  readonly count: number;
}

/** Oldest first; the last entry is the current week. */
export function weeklyCounts(sessions: readonly Session[], initiative: Initiative, today: LocalDate, weeks: number): WeekCount[] {
  const thisWeek = startOfWeek(today);
  return Array.from({ length: weeks }, (_, index) => {
    const weekStart = addDays(thisWeek, -DAYS_PER_WEEK * (weeks - 1 - index));
    return { weekStart, count: countSessionsInWeek(sessions, initiative.id, weekStart) };
  });
}

export interface WeekConsistency {
  readonly weekStart: LocalDate;
  readonly planned: number;
  readonly done: number;
  /** done / planned, or null when nothing was planned yet. */
  readonly ratio: number | null;
  readonly isCurrent: boolean;
}

/** Share of planned sessions completed per week. Extra sessions never hide a missed one. */
export function weeklyConsistency(
  initiatives: readonly Initiative[],
  sessions: readonly Session[],
  today: LocalDate,
  weeks: number,
): WeekConsistency[] {
  const thisWeek = startOfWeek(today);
  return Array.from({ length: weeks }, (_, index) => {
    const weekStart = addDays(thisWeek, -DAYS_PER_WEEK * (weeks - 1 - index));
    const weekEnd = endOfWeek(weekStart);
    let planned = 0;
    let done = 0;
    for (const i of initiatives) {
      if (i.archived || i.createdOn > weekEnd) continue;
      planned += i.sessionsPerWeek;
      done += Math.min(i.sessionsPerWeek, countSessionsInWeek(sessions, i.id, weekStart));
    }
    return { weekStart, planned, done, ratio: planned > 0 ? done / planned : null, isCurrent: weekStart === thisWeek };
  });
}

/** Total minutes per day, keyed by date. Feeds the heatmap. */
export function minutesPerDay(sessions: readonly Session[]): Map<LocalDate, number> {
  const totals = new Map<LocalDate, number>();
  for (const s of sessions) totals.set(s.date, (totals.get(s.date) ?? 0) + s.minutes);
  return totals;
}
