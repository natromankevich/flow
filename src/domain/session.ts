import { type LocalDate } from './dates';

export interface Session {
  readonly id: string;
  readonly initiativeId: string;
  readonly date: LocalDate;
  readonly minutes: number;
  readonly note: string;
}

export const SESSION_LIMITS = { minMinutes: 1, maxMinutes: 600, noteLength: 160 } as const;

/** Builds a valid session: minutes are clamped and a date in the future becomes today. */
export function createSession(input: {
  id: string;
  initiativeId: string;
  date: LocalDate;
  minutes: number;
  note: string;
  today: LocalDate;
}): Session {
  const minutes = Math.min(SESSION_LIMITS.maxMinutes, Math.max(SESSION_LIMITS.minMinutes, Math.round(input.minutes)));
  return {
    id: input.id,
    initiativeId: input.initiativeId,
    date: input.date > input.today ? input.today : input.date,
    minutes,
    note: input.note.trim().slice(0, SESSION_LIMITS.noteLength),
  };
}
