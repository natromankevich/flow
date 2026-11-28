import { isLocalDate, type LocalDate, type Weekday } from '@/domain/dates';
import { COLOR_SLOTS, LIMITS, type EnergyLevel, type Initiative, type Kind, type Milestone } from '@/domain/initiative';
import { DEFAULT_CHECK_IN, STATE_VERSION, type CheckIn, type PlannerState } from '@/domain/plannerState';
import { SESSION_LIMITS, type Session } from '@/domain/session';
import { type PlannerCodec } from '@/application/ports';

type Raw = Record<string, unknown>;
const isRecord = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const finite = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);

function milestone(raw: unknown): Milestone | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.text !== 'string') return null;
  return { id: raw.id, text: raw.text, done: raw.done === true };
}

function initiative(raw: unknown): Initiative | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.name !== 'string' || !isLocalDate(raw.createdOn)) return null;
  const days = Array.isArray(raw.preferredDays)
    ? raw.preferredDays.filter((d): d is Weekday => Number.isInteger(d) && d >= 0 && d <= 6)
    : [];
  return {
    id: raw.id, name: raw.name,
    kind: oneOf<Kind>(raw.kind, ['career', 'hobby'], 'career'),
    color: COLOR_SLOTS.find((slot) => slot === raw.color) ?? 0,
    purpose: text(raw.purpose), goal: text(raw.goal), nextAction: text(raw.nextAction),
    deadline: isLocalDate(raw.deadline) ? raw.deadline : null,
    sessionsPerWeek: Math.min(LIMITS.sessionsPerWeek.max, Math.max(LIMITS.sessionsPerWeek.min, Math.round(finite(raw.sessionsPerWeek, 3)))),
    sessionMinutes: Math.min(LIMITS.sessionMinutes.max, Math.max(LIMITS.sessionMinutes.min, Math.round(finite(raw.sessionMinutes, 30)))),
    energyNeeded: oneOf<EnergyLevel>(raw.energyNeeded, ['low', 'medium', 'high'], 'medium'),
    preferredDays: days,
    preferredTime: typeof raw.preferredTime === 'string' && raw.preferredTime !== '' ? raw.preferredTime : null,
    milestones: Array.isArray(raw.milestones) ? raw.milestones.map(milestone).filter((m): m is Milestone => m !== null) : [],
    reminderAfterDays: typeof raw.reminderAfterDays === 'number' ? raw.reminderAfterDays : null,
    archived: raw.archived === true, isExample: raw.isExample === true, createdOn: raw.createdOn,
  };
}

function session(raw: unknown): Session | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.initiativeId !== 'string' || !isLocalDate(raw.date)) return null;
  const minutes = Math.min(SESSION_LIMITS.maxMinutes, Math.max(SESSION_LIMITS.minMinutes, Math.round(finite(raw.minutes, 30))));
  return { id: raw.id, initiativeId: raw.initiativeId, date: raw.date, minutes, note: text(raw.note) };
}

function snoozes(raw: unknown): Record<string, LocalDate> {
  if (!isRecord(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, LocalDate] => isLocalDate(entry[1])));
}

function checkIn(raw: unknown): CheckIn {
  if (!isRecord(raw)) return DEFAULT_CHECK_IN;
  return { energy: oneOf<EnergyLevel>(raw.energy, ['low', 'medium', 'high'], 'medium'), minutes: Math.max(5, Math.round(finite(raw.minutes, 30))) };
}

/** Stores the planner as JSON and refuses anything that does not look like planner data. */
export class JsonPlannerCodec implements PlannerCodec {
  serialize(state: PlannerState): string {
    return JSON.stringify(state);
  }

  parse(raw: string): PlannerState | null {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
    if (!isRecord(data) || data.version !== STATE_VERSION || !Array.isArray(data.initiatives) || !Array.isArray(data.sessions)) return null;
    const initiatives = data.initiatives.map(initiative);
    if (initiatives.some((i) => i === null)) return null;
    const valid = initiatives as Initiative[];
    const known = new Set(valid.map((i) => i.id));
    return {
      version: STATE_VERSION,
      updatedAt: finite(data.updatedAt, 0),
      hasExamples: valid.some((i) => i.isExample),
      initiatives: valid,
      sessions: data.sessions.map(session).filter((s): s is Session => s !== null && known.has(s.initiativeId)),
      snoozedUntil: snoozes(data.snoozedUntil),
      lastCheckIn: checkIn(data.lastCheckIn),
    };
  }
}
