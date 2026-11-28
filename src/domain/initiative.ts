import { type LocalDate, type Weekday } from './dates';

export type Kind = 'career' | 'hobby';
export type EnergyLevel = 'low' | 'medium' | 'high';
export type ColorSlot = 0 | 1 | 2 | 3 | 4 | 5;

export const ENERGY_RANK: Record<EnergyLevel, 1 | 2 | 3> = { low: 1, medium: 2, high: 3 };
export const COLOR_SLOTS: readonly ColorSlot[] = [0, 1, 2, 3, 4, 5];

export interface Milestone {
  readonly id: string;
  readonly text: string;
  readonly done: boolean;
}

export interface Initiative {
  readonly id: string;
  readonly name: string;
  readonly kind: Kind;
  readonly color: ColorSlot;
  /** The user's own reason. Shown whenever they are tempted to drop the initiative. */
  readonly purpose: string;
  readonly goal: string;
  readonly deadline: LocalDate | null;
  readonly sessionsPerWeek: number;
  readonly sessionMinutes: number;
  readonly energyNeeded: EnergyLevel;
  readonly preferredDays: readonly Weekday[];
  /** "HH:MM", used only for calendar export. */
  readonly preferredTime: string | null;
  readonly nextAction: string;
  readonly milestones: readonly Milestone[];
  /** Days without a session before a reminder appears. null = derive from sessionsPerWeek. */
  readonly reminderAfterDays: number | null;
  readonly archived: boolean;
  readonly isExample: boolean;
  readonly createdOn: LocalDate;
}

/** Everything the user edits in the form. Identity and bookkeeping are added by createInitiative. */
export interface InitiativeDraft {
  readonly name: string;
  readonly kind: Kind;
  readonly color: ColorSlot;
  readonly purpose: string;
  readonly goal: string;
  readonly deadline: LocalDate | null;
  readonly sessionsPerWeek: number;
  readonly sessionMinutes: number;
  readonly energyNeeded: EnergyLevel;
  readonly preferredDays: readonly Weekday[];
  readonly preferredTime: string | null;
  readonly nextAction: string;
  readonly milestoneTexts: readonly string[];
  readonly reminderAfterDays: number | null;
}

export const LIMITS = {
  nameLength: 60,
  textLength: 300,
  sessionsPerWeek: { min: 1, max: 7 },
  sessionMinutes: { min: 5, max: 480 },
  reminderAfterDays: { min: 1, max: 60 },
  milestones: 30,
} as const;

const AUTO_REMINDER_FACTOR = 1.5;
const MIN_AUTO_REMINDER_DAYS = 3;
const DAYS_PER_WEEK = 7;

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));

export function validateDraft(draft: InitiativeDraft): string[] {
  const errors: string[] = [];
  if (draft.name.trim().length === 0) errors.push('Give the initiative a name.');
  if (draft.name.length > LIMITS.nameLength) errors.push(`Keep the name under ${LIMITS.nameLength} characters.`);
  if (draft.preferredTime !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.preferredTime)) {
    errors.push('Start time must look like 18:30.');
  }
  return errors;
}

/** Trims text and clamps numbers so a draft can never create an invalid initiative. */
function normalize(draft: InitiativeDraft): InitiativeDraft {
  const { sessionsPerWeek, sessionMinutes, reminderAfterDays } = LIMITS;
  const uniqueDays = [...new Set(draft.preferredDays)].sort((a, b) => a - b);
  return {
    ...draft,
    name: draft.name.trim().slice(0, LIMITS.nameLength),
    purpose: draft.purpose.trim().slice(0, LIMITS.textLength),
    goal: draft.goal.trim().slice(0, LIMITS.textLength),
    nextAction: draft.nextAction.trim().slice(0, LIMITS.textLength),
    sessionsPerWeek: clamp(Math.round(draft.sessionsPerWeek), sessionsPerWeek.min, sessionsPerWeek.max),
    sessionMinutes: clamp(Math.round(draft.sessionMinutes), sessionMinutes.min, sessionMinutes.max),
    reminderAfterDays:
      draft.reminderAfterDays === null
        ? null
        : clamp(Math.round(draft.reminderAfterDays), reminderAfterDays.min, reminderAfterDays.max),
    preferredDays: uniqueDays,
    preferredTime: draft.preferredTime || null,
    milestoneTexts: draft.milestoneTexts.map((t) => t.trim()).filter(Boolean).slice(0, LIMITS.milestones),
  };
}

export function createInitiative(
  draft: InitiativeDraft,
  identity: { id: string; createdOn: LocalDate; newMilestoneId: () => string },
): Initiative {
  const clean = normalize(draft);
  return {
    id: identity.id,
    createdOn: identity.createdOn,
    archived: false,
    isExample: false,
    name: clean.name,
    kind: clean.kind,
    color: clean.color,
    purpose: clean.purpose,
    goal: clean.goal,
    deadline: clean.deadline,
    sessionsPerWeek: clean.sessionsPerWeek,
    sessionMinutes: clean.sessionMinutes,
    energyNeeded: clean.energyNeeded,
    preferredDays: clean.preferredDays,
    preferredTime: clean.preferredTime,
    nextAction: clean.nextAction,
    reminderAfterDays: clean.reminderAfterDays,
    milestones: clean.milestoneTexts.map((text) => ({ id: identity.newMilestoneId(), text, done: false })),
  };
}

/** Applies an edit. Milestones whose text is unchanged keep their done state and id. */
export function applyDraft(existing: Initiative, draft: InitiativeDraft, newMilestoneId: () => string): Initiative {
  const clean = normalize(draft);
  const milestones = clean.milestoneTexts.map(
    (text) => existing.milestones.find((m) => m.text === text) ?? { id: newMilestoneId(), text, done: false },
  );
  const { milestoneTexts: _ignored, ...fields } = clean;
  return { ...existing, ...fields, milestones };
}

export function draftOf(initiative: Initiative): InitiativeDraft {
  return {
    name: initiative.name,
    kind: initiative.kind,
    color: initiative.color,
    purpose: initiative.purpose,
    goal: initiative.goal,
    deadline: initiative.deadline,
    sessionsPerWeek: initiative.sessionsPerWeek,
    sessionMinutes: initiative.sessionMinutes,
    energyNeeded: initiative.energyNeeded,
    preferredDays: initiative.preferredDays,
    preferredTime: initiative.preferredTime,
    nextAction: initiative.nextAction,
    milestoneTexts: initiative.milestones.map((m) => m.text),
    reminderAfterDays: initiative.reminderAfterDays,
  };
}

/** Days without a session after which a reminder is due. */
export function reminderThresholdDays(initiative: Initiative): number {
  if (initiative.reminderAfterDays !== null) return initiative.reminderAfterDays;
  const expectedGap = DAYS_PER_WEEK / initiative.sessionsPerWeek;
  return Math.max(MIN_AUTO_REMINDER_DAYS, Math.round(expectedGap * AUTO_REMINDER_FACTOR));
}

export function milestoneCounts(initiative: Initiative): { done: number; total: number; left: number } {
  const total = initiative.milestones.length;
  const done = initiative.milestones.filter((m) => m.done).length;
  return { done, total, left: total - done };
}

export function firstUnusedColor(initiatives: readonly Initiative[]): ColorSlot {
  const used = new Set(initiatives.map((i) => i.color));
  return COLOR_SLOTS.find((c) => !used.has(c)) ?? 0;
}
