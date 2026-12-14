import { type LocalDate, type Weekday } from '@/domain/dates';
import { type PlannerState } from '@/domain/plannerState';

/** Where the planner lives on this device. */
export interface PlannerRepository {
  load(): Promise<PlannerState | null>;
  save(state: PlannerState): Promise<void>;
}

/**
 * Keeps this device and a remote copy in step. The default implementation does nothing,
 * which makes the app local-only. A real gateway (Supabase, Firebase, your own API)
 * only has to implement these two calls.
 */
export interface SyncGateway {
  readonly name: string;
  readonly enabled: boolean;
  pull(): Promise<PlannerState | null>;
  push(state: PlannerState): Promise<void>;
}

/** What a person types into the sign-in form. Never persisted by the app. */
export interface SignInCredentials {
  readonly email: string;
  readonly password: string;
}

/** The outcome a sign-in service reports. `not-connected` means no real service is plugged in yet. */
export type SignInResult = { readonly status: 'signed-in' } | { readonly status: 'not-connected' };

/**
 * Checks an email and password with a sign-in service. The default implementation is a
 * placeholder that never contacts anything. A real service (Supabase, Firebase, your own API)
 * only has to implement `signIn`, and should reject with an Error whose message is safe to show.
 */
export interface SignInGateway {
  readonly name: string;
  signIn(credentials: SignInCredentials): Promise<SignInResult>;
}

export interface Clock {
  today(): LocalDate;
  nowMs(): number;
}

export interface IdGenerator {
  next(): string;
}

/** Turns the state into text and back. Parsing returns null for anything that is not valid planner data. */
export interface PlannerCodec {
  serialize(state: PlannerState): string;
  parse(raw: string): PlannerState | null;
}

export interface CalendarEvent {
  readonly uid: string;
  readonly title: string;
  readonly description: string;
  readonly reminderText: string;
  readonly reminderMinutesBefore: number;
  readonly firstDate: LocalDate;
  readonly startTime: string;
  readonly durationMinutes: number;
  readonly repeat: { readonly weekdays: readonly Weekday[]; readonly until: LocalDate | null } | null;
}

export interface CalendarFormatter {
  format(events: readonly CalendarEvent[]): string;
}

export interface CalendarFile {
  readonly filename: string;
  readonly mimeType: string;
  readonly content: string;
  readonly eventCount: number;
}
