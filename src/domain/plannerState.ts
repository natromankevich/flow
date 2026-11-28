import { type LocalDate } from './dates';
import { type EnergyLevel, type Initiative } from './initiative';
import { type Session } from './session';

export const STATE_VERSION = 1;

export interface CheckIn {
  readonly energy: EnergyLevel;
  readonly minutes: number;
}

/** The whole aggregate. Small enough to store and sync as a single document. */
export interface PlannerState {
  readonly version: typeof STATE_VERSION;
  /** Epoch milliseconds of the last user change. 0 for untouched example data. */
  readonly updatedAt: number;
  readonly hasExamples: boolean;
  readonly initiatives: readonly Initiative[];
  readonly sessions: readonly Session[];
  /** Reminder snoozes: initiative id -> first day the reminder may show again. */
  readonly snoozedUntil: Readonly<Record<string, LocalDate>>;
  readonly lastCheckIn: CheckIn;
}

export const DEFAULT_CHECK_IN: CheckIn = { energy: 'medium', minutes: 30 };

export function emptyState(): PlannerState {
  return {
    version: STATE_VERSION,
    updatedAt: 0,
    hasExamples: false,
    initiatives: [],
    sessions: [],
    snoozedUntil: {},
    lastCheckIn: DEFAULT_CHECK_IN,
  };
}

export const activeInitiatives = (state: PlannerState): Initiative[] => state.initiatives.filter((i) => !i.archived);
export const findInitiative = (state: PlannerState, id: string): Initiative | undefined =>
  state.initiatives.find((i) => i.id === id);
