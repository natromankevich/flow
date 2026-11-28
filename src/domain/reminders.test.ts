import { describe, expect, it } from 'vitest';
import { dueReminders } from './reminders';
import { exampleState } from './exampleData';
import { date, SATURDAY } from '@/testing/builders';

describe('dueReminders', () => {
  it('lists initiatives idle beyond their threshold', () => {
    const due = dueReminders(exampleState(SATURDAY), SATURDAY);
    expect(due.map((d) => d.initiative.id)).toEqual(['ex-piano']);
    expect(due[0].idleDays).toBe(11);
  });
  it('hides a snoozed reminder until the snooze date', () => {
    const state = { ...exampleState(SATURDAY), snoozedUntil: { 'ex-piano': date('2026-12-01') } };
    expect(dueReminders(state, SATURDAY)).toEqual([]);
    expect(dueReminders(state, date('2026-12-01')).map((d) => d.initiative.id)).toContain('ex-piano');
  });
});
