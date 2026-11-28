import { toLocalDate, type LocalDate } from '@/domain/dates';
import { type Initiative } from '@/domain/initiative';
import { emptyState, type PlannerState } from '@/domain/plannerState';
import { type Session } from '@/domain/session';

export const date = (value: string): LocalDate => toLocalDate(value);

/** A Saturday, so there are 2 days left in the week. */
export const SATURDAY = date('2026-11-28');

export function anInitiative(overrides: Partial<Initiative> = {}): Initiative {
  return {
    id: 'init-1', name: 'Deep work', kind: 'career', color: 0, purpose: 'Because it matters', goal: '',
    deadline: null, sessionsPerWeek: 3, sessionMinutes: 45, energyNeeded: 'medium', preferredDays: [], preferredTime: null,
    nextAction: '', milestones: [], reminderAfterDays: null, archived: false, isExample: false, createdOn: date('2026-09-01'),
    ...overrides,
  };
}

let sessionCounter = 0;
export function aSession(initiativeId: string, day: string, minutes = 30): Session {
  return { id: `s-${++sessionCounter}`, initiativeId, date: date(day), minutes, note: '' };
}

export function aState(initiatives: Initiative[], sessions: Session[] = [], extra: Partial<PlannerState> = {}): PlannerState {
  return { ...emptyState(), initiatives, sessions, ...extra };
}
