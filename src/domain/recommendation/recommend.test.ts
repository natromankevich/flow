import { describe, expect, it } from 'vitest';
import { recommend } from './recommend';
import { DEFAULT_RULES, type ScoringRule } from './rules';
import { exampleState } from '../exampleData';
import { anInitiative, aSession, aState, SATURDAY } from '@/testing/builders';

const ask = (state = exampleState(SATURDAY), energy: 'low' | 'medium' | 'high' = 'medium', availableMinutes = 30, skippedIds: string[] = []) =>
  recommend(state, { energy, availableMinutes, today: SATURDAY, skippedIds });

describe('recommend', () => {
  it('puts the neglected, easy initiative first when energy is low', () => {
    const best = ask(undefined, 'low', 30)[0];
    expect(best.initiative.id).toBe('ex-piano');
    expect(best.reasons.join(' ')).toContain('Untouched for 11 days');
  });
  it('does not suggest a demanding initiative to a tired user unless nothing else exists', () => {
    const results = ask(undefined, 'low', 60);
    const demanding = results.find((r) => r.initiative.id === 'ex-ai')!;
    expect(demanding.caution).toBe('Needs more energy than you have right now');
    expect(results[0].initiative.id).not.toBe('ex-ai');
  });
  it('prefers a matching high-energy task when energy is high and time is plentiful', () => {
    const state = aState([
      anInitiative({ id: 'hard', energyNeeded: 'high', sessionsPerWeek: 3 }),
      anInitiative({ id: 'light', energyNeeded: 'low', sessionsPerWeek: 3 }),
    ], [aSession('hard', '2026-11-26'), aSession('light', '2026-11-26')]);
    expect(ask(state, 'high', 90)[0].initiative.id).toBe('hard');
  });
  it('suggests the available time when it is shorter than a usual session', () => {
    const best = ask(aState([anInitiative({ sessionMinutes: 60 })]), 'medium', 30)[0];
    expect(best.suggestedMinutes).toBe(30);
  });
  it('pushes a rejected initiative to the bottom', () => {
    const first = ask()[0].initiative.id;
    const results = ask(undefined, 'medium', 30, [first]);
    expect(results.at(-1)?.initiative.id).toBe(first);
  });
  it('lowers the score of an initiative worked on today and not urgent', () => {
    const state = aState([anInitiative({ sessionsPerWeek: 3 })], [aSession('init-1', '2026-11-27')]);
    const stateToday = aState([anInitiative({ sessionsPerWeek: 3 })], [aSession('init-1', '2026-11-28')]);
    expect(ask(stateToday)[0].score).toBeLessThan(ask(state)[0].score);
  });
  it('skips archived initiatives and returns nothing for an empty plan', () => {
    expect(ask(aState([anInitiative({ archived: true })]))).toEqual([]);
    expect(ask(aState([]))).toEqual([]);
  });
  it('accepts custom rules, so new factors need no change to existing ones', () => {
    const alwaysThirty: ScoringRule = { id: 'x', evaluate: ({ initiative }) => ({ points: initiative.id === 'b' ? 100 : 0, reason: 'Pinned' }) };
    const state = aState([anInitiative({ id: 'a' }), anInitiative({ id: 'b' })]);
    expect(recommend(state, { energy: 'medium', availableMinutes: 30, today: SATURDAY }, [alwaysThirty])[0].initiative.id).toBe('b');
    expect(DEFAULT_RULES.length).toBeGreaterThan(3);
  });
});
