import { describe, expect, it } from 'vitest';
import { weeklyBlocks } from './calendarBlocks';
import { anInitiative, date, SATURDAY } from '@/testing/builders';

describe('weeklyBlocks', () => {
  it('skips initiatives with no preferred days and archived ones', () => {
    expect(weeklyBlocks([anInitiative(), anInitiative({ preferredDays: [1], archived: true })], SATURDAY)).toEqual([]);
  });
  it('starts on the next preferred weekday with a default time', () => {
    const [block] = weeklyBlocks([anInitiative({ preferredDays: [0, 2] })], SATURDAY);
    expect(block.firstDate).toBe('2026-11-30');
    expect(block.startTime).toBe('18:00');
    expect(block.repeatsUntil).toBeNull();
  });
  it('stops repeating at a deadline that has not passed', () => {
    const [block] = weeklyBlocks([anInitiative({ preferredDays: [0], deadline: date('2027-01-31') })], SATURDAY);
    expect(block.repeatsUntil).toBe('2027-01-31');
  });
});
