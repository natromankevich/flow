import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, daysLeftInWeek, endOfWeek, firstOnOrAfter, isLocalDate, startOfWeek, toLocalDate, weekdayOf } from './dates';
import { date } from '@/testing/builders';

describe('dates', () => {
  it('rejects impossible dates', () => {
    expect(isLocalDate('2026-02-30')).toBe(false);
    expect(isLocalDate('28/11/2026')).toBe(false);
    expect(() => toLocalDate('nope')).toThrow();
  });
  it('treats Monday as the first day of the week', () => {
    expect(weekdayOf(date('2026-11-23'))).toBe(0);
    expect(weekdayOf(date('2026-11-29'))).toBe(6);
    expect(startOfWeek(date('2026-11-28'))).toBe('2026-11-23');
    expect(endOfWeek(date('2026-11-28'))).toBe('2026-11-29');
  });
  it('counts days left in the week including today', () => {
    expect(daysLeftInWeek(date('2026-11-23'))).toBe(7);
    expect(daysLeftInWeek(date('2026-11-29'))).toBe(1);
  });
  it('adds days across month ends and daylight saving changes', () => {
    expect(addDays(date('2026-11-30'), 1)).toBe('2026-12-01');
    expect(daysBetween(date('2026-03-30'), date('2026-03-27'))).toBe(3);
    expect(daysBetween(date('2026-10-26'), date('2026-10-23'))).toBe(3);
  });
  it('finds the next preferred weekday', () => {
    expect(firstOnOrAfter(date('2026-11-28'), [0, 2])).toBe('2026-11-30');
    expect(firstOnOrAfter(date('2026-11-28'), [5])).toBe('2026-11-28');
    expect(firstOnOrAfter(date('2026-11-28'), [])).toBeNull();
  });
});
