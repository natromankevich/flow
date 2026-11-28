import { describe, expect, it } from 'vitest';
import { countSessionsInWeek, currentStreakWeeks, daysSinceLastSession, deadlinePace, weeklyConsistency, weeklyCounts, weeklyStatus } from './progress';
import { anInitiative, aSession, date, SATURDAY } from '@/testing/builders';

describe('progress', () => {
  const init = anInitiative({ sessionsPerWeek: 2 });
  const week = (days: string[]) => days.map((d) => aSession(init.id, d));

  it('counts sessions inside a Monday to Sunday week only', () => {
    const sessions = week(['2026-11-22', '2026-11-23', '2026-11-29', '2026-11-30']);
    expect(countSessionsInWeek(sessions, init.id, date('2026-11-23'))).toBe(2);
  });
  it('measures idle days from creation when nothing was logged', () => {
    expect(daysSinceLastSession([], anInitiative({ createdOn: date('2026-11-18') }), SATURDAY)).toBe(10);
    expect(daysSinceLastSession(week(['2026-11-25']), init, SATURDAY)).toBe(3);
  });
  it('builds a streak from weeks that met the target and ignores an unfinished current week', () => {
    const sessions = week(['2026-11-10', '2026-11-12', '2026-11-17', '2026-11-19']);
    expect(currentStreakWeeks(sessions, init, SATURDAY)).toBe(2);
    expect(currentStreakWeeks([...sessions, ...week(['2026-11-23', '2026-11-24'])], init, SATURDAY)).toBe(3);
    expect(currentStreakWeeks(week(['2026-11-10', '2026-11-12', '2026-11-19']), init, SATURDAY)).toBe(0);
  });
  it('reports weekly status', () => {
    expect(weeklyStatus(week(['2026-11-24', '2026-11-26']), init, SATURDAY).kind).toBe('done');
    expect(weeklyStatus(week(['2026-11-27']), init, SATURDAY).kind).toBe('on-pace');
    expect(weeklyStatus(week(['2026-11-10']), init, SATURDAY).kind).toBe('idle');
    const needsThree = anInitiative({ sessionsPerWeek: 4, createdOn: date('2026-11-27') });
    expect(weeklyStatus([], needsThree, SATURDAY).kind).toBe('behind');
  });
  it('compares time used with milestones finished', () => {
    const base = anInitiative({ createdOn: date('2026-11-01'), deadline: date('2027-01-01') });
    const ms = (done: number, total: number) => Array.from({ length: total }, (_, k) => ({ id: `m${k}`, text: `m${k}`, done: k < done }));
    expect(deadlinePace(anInitiative(), SATURDAY)).toBeNull();
    expect(deadlinePace({ ...base, milestones: ms(3, 5) }, SATURDAY)?.verdict).toBe('on-track');
    expect(deadlinePace({ ...base, milestones: ms(2, 5) }, SATURDAY)?.verdict).toBe('slightly-behind');
    expect(deadlinePace({ ...base, milestones: ms(1, 5) }, SATURDAY)?.verdict).toBe('behind');
    expect(deadlinePace({ ...base, milestones: ms(5, 5) }, SATURDAY)?.verdict).toBe('finished');
    expect(deadlinePace({ ...base, milestones: [] }, SATURDAY)?.verdict).toBe('no-milestones');
    expect(deadlinePace({ ...base, deadline: date('2026-11-20'), milestones: ms(1, 5) }, SATURDAY)?.verdict).toBe('overdue');
  });
  it('lists weekly counts oldest first', () => {
    const counts = weeklyCounts(week(['2026-11-24', '2026-11-17']), init, SATURDAY, 3);
    expect(counts.map((c) => c.count)).toEqual([0, 1, 1]);
    expect(counts[2].weekStart).toBe('2026-11-23');
  });
  it('caps each initiative at its target so extra sessions cannot hide a missed one', () => {
    const other = anInitiative({ id: 'init-2', sessionsPerWeek: 2 });
    const sessions = [...week(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26'])];
    const current = weeklyConsistency([init, other], sessions, SATURDAY, 2).at(-1)!;
    expect(current).toMatchObject({ planned: 4, done: 2, ratio: 0.5, isCurrent: true });
  });
  it('ignores weeks before an initiative existed', () => {
    const young = anInitiative({ createdOn: date('2026-11-24') });
    const weeks = weeklyConsistency([young], [], SATURDAY, 2);
    expect(weeks[0].ratio).toBeNull();
    expect(weeks[1].planned).toBe(3);
  });
});
