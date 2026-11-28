import { type LocalDate } from './dates';
import { reminderThresholdDays, type Initiative } from './initiative';
import { type PlannerState } from './plannerState';
import { daysSinceLastSession } from './progress';

export interface DueReminder {
  readonly initiative: Initiative;
  readonly idleDays: number;
  /** idleDays relative to the threshold; larger means more overdue. */
  readonly urgency: number;
}

/** Initiatives left alone for longer than their threshold and not snoozed, most overdue first. */
export function dueReminders(state: PlannerState, today: LocalDate): DueReminder[] {
  return state.initiatives
    .filter((i) => !i.archived)
    .filter((i) => !((state.snoozedUntil[i.id] ?? '') > today))
    .map((initiative) => {
      const idleDays = daysSinceLastSession(state.sessions, initiative, today);
      return { initiative, idleDays, urgency: idleDays / reminderThresholdDays(initiative) };
    })
    .filter((r) => r.urgency >= 1)
    .sort((a, b) => b.urgency - a.urgency);
}
