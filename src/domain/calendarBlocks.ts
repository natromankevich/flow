import { firstOnOrAfter, type LocalDate, type Weekday } from './dates';
import { type Initiative } from './initiative';

export const DEFAULT_START_TIME = '18:00';

export interface WeeklyBlock {
  readonly initiative: Initiative;
  readonly firstDate: LocalDate;
  readonly weekdays: readonly Weekday[];
  readonly startTime: string;
  readonly durationMinutes: number;
  /** Last day the block repeats: the deadline, when it has not passed yet. */
  readonly repeatsUntil: LocalDate | null;
}

/** Turns preferred days into repeating weekly blocks. Initiatives without preferred days produce none. */
export function weeklyBlocks(initiatives: readonly Initiative[], today: LocalDate): WeeklyBlock[] {
  return initiatives.flatMap((initiative) => {
    const firstDate = firstOnOrAfter(today, initiative.preferredDays);
    if (initiative.archived || firstDate === null) return [];
    return [{
      initiative,
      firstDate,
      weekdays: initiative.preferredDays,
      startTime: initiative.preferredTime ?? DEFAULT_START_TIME,
      durationMinutes: initiative.sessionMinutes,
      repeatsUntil: initiative.deadline !== null && initiative.deadline >= firstDate ? initiative.deadline : null,
    }];
  });
}
