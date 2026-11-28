import { describe, expect, it } from 'vitest';
import { applyDraft, createInitiative, draftOf, reminderThresholdDays, validateDraft, type InitiativeDraft } from './initiative';
import { anInitiative, date } from '@/testing/builders';

const draft = (overrides: Partial<InitiativeDraft> = {}): InitiativeDraft => ({
  ...draftOf(anInitiative()), milestoneTexts: [], ...overrides,
});
const ids = () => { let n = 0; return () => `m${++n}`; };

describe('initiative', () => {
  it('requires a name and a valid start time', () => {
    expect(validateDraft(draft({ name: '   ' }))).toHaveLength(1);
    expect(validateDraft(draft({ preferredTime: '25:00' }))).toHaveLength(1);
    expect(validateDraft(draft())).toEqual([]);
  });
  it('clamps numbers and trims text when creating', () => {
    const i = createInitiative(draft({ name: '  Piano ', sessionsPerWeek: 12, sessionMinutes: 1, reminderAfterDays: 400, milestoneTexts: ['  a ', '', 'b'] }),
      { id: 'x', createdOn: date('2026-11-28'), newMilestoneId: ids() });
    expect(i.name).toBe('Piano');
    expect(i.sessionsPerWeek).toBe(7);
    expect(i.sessionMinutes).toBe(5);
    expect(i.reminderAfterDays).toBe(60);
    expect(i.milestones.map((m) => m.text)).toEqual(['a', 'b']);
  });
  it('keeps milestone progress when editing unchanged milestones', () => {
    const existing = anInitiative({ milestones: [{ id: 'k', text: 'Outline', done: true }, { id: 'l', text: 'Draft', done: false }] });
    const edited = applyDraft(existing, draft({ milestoneTexts: ['Outline', 'Review'] }), ids());
    expect(edited.milestones[0]).toEqual({ id: 'k', text: 'Outline', done: true });
    expect(edited.milestones[1].text).toBe('Review');
    expect(edited.milestones[1].done).toBe(false);
  });
  it('derives the reminder threshold from the weekly target unless set', () => {
    expect(reminderThresholdDays(anInitiative({ sessionsPerWeek: 1 }))).toBe(11);
    expect(reminderThresholdDays(anInitiative({ sessionsPerWeek: 2 }))).toBe(5);
    expect(reminderThresholdDays(anInitiative({ sessionsPerWeek: 7 }))).toBe(3);
    expect(reminderThresholdDays(anInitiative({ reminderAfterDays: 9 }))).toBe(9);
  });
});
