import { describe, expect, it } from 'vitest';
import { exampleState } from './exampleData';
import { SATURDAY } from '@/testing/builders';

describe('exampleState', () => {
  it('is flagged as example data and has no sessions in the future', () => {
    const state = exampleState(SATURDAY);
    expect(state.hasExamples).toBe(true);
    expect(state.updatedAt).toBe(0);
    expect(state.initiatives.every((i) => i.isExample)).toBe(true);
    expect(state.sessions.every((s) => s.date <= SATURDAY)).toBe(true);
  });
});
