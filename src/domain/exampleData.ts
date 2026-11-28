import { addDays, startOfWeek, type LocalDate, type Weekday } from './dates';
import { type ColorSlot, type EnergyLevel, type Initiative, type Kind } from './initiative';
import { STATE_VERSION, DEFAULT_CHECK_IN, type PlannerState } from './plannerState';
import { type Session } from './session';

type Example = Pick<Initiative, 'id' | 'name' | 'purpose' | 'goal' | 'nextAction'> & {
  kind: Kind; color: ColorSlot; sessionsPerWeek: number; sessionMinutes: number; energyNeeded: EnergyLevel;
  preferredDays: Weekday[]; preferredTime: string | null; deadlineInDays: number | null; milestones: string[]; milestonesDone: number;
  /** Weekday offsets worked per week, newest week first. */
  history: number[][];
};

const EXAMPLES: Example[] = [
  { id: 'ex-arch', name: 'Architecture deep-dives', kind: 'career', color: 0, sessionsPerWeek: 3, sessionMinutes: 45, energyNeeded: 'high',
    preferredDays: [0, 2, 3], preferredTime: '08:00', deadlineInDays: 75,
    purpose: 'Build the depth to lead technical decisions across teams with confidence.',
    goal: 'Write five design-review case studies', nextAction: 'Outline case study 3',
    milestones: ['Pick five systems to study', 'Case study 1', 'Case study 2', 'Case study 3', 'Case study 4', 'Case study 5'], milestonesDone: 2,
    history: [[0, 2], [0, 2, 3], [0, 3], [1, 3, 4], [0, 2], [1, 4, 5]] },
  { id: 'ex-ai', name: 'AI engineering course', kind: 'career', color: 1, sessionsPerWeek: 2, sessionMinutes: 60, energyNeeded: 'medium',
    preferredDays: [1, 5], preferredTime: '10:00', deadlineInDays: 50,
    purpose: 'Stay current on where the field is heading and ship something real with it.',
    goal: 'Finish the course and build one small agent project', nextAction: 'Watch the module 4 intro',
    milestones: ['Modules 1 to 3', 'Modules 4 to 6', 'Capstone outline', 'Capstone build'], milestonesDone: 1,
    history: [[1], [1, 5], [2], [1, 5], [3], [1, 5]] },
  { id: 'ex-strength', name: 'Strength training', kind: 'hobby', color: 2, sessionsPerWeek: 3, sessionMinutes: 60, energyNeeded: 'medium',
    preferredDays: [0, 2, 4], preferredTime: '18:30', deadlineInDays: null,
    purpose: 'Feeling strong makes every other part of the week easier.', goal: 'Three solid sessions every week', nextAction: 'Lower-body day',
    milestones: [], milestonesDone: 0, history: [[0, 2], [0, 2, 4], [0, 3], [0, 2, 4], [1, 3], [0, 2, 4]] },
  { id: 'ex-language', name: 'Language practice', kind: 'hobby', color: 3, sessionsPerWeek: 4, sessionMinutes: 20, energyNeeded: 'low',
    preferredDays: [], preferredTime: null, deadlineInDays: null,
    purpose: 'I want to talk to more people without switching to English.', goal: 'Hold a ten-minute conversation', nextAction: 'Review 20 flashcards',
    milestones: [], milestonesDone: 0, history: [[0, 1, 3], [0, 1, 2, 4], [0, 2, 3], [1, 2, 3, 5], [0, 1, 4], [0, 2, 3, 4]] },
  { id: 'ex-piano', name: 'Piano', kind: 'hobby', color: 4, sessionsPerWeek: 2, sessionMinutes: 30, energyNeeded: 'low',
    preferredDays: [], preferredTime: null, deadlineInDays: null,
    purpose: 'Music is how I switch off. It is just for me.', goal: 'Play one full piece from memory', nextAction: 'Run through the first page twice',
    milestones: [], milestonesDone: 0, history: [] },
];
/** Days before today of the piano sessions: long enough ago that the reminder shows. */
const PIANO_DAYS_AGO = [11, 15, 19, 25, 31];
const SESSION_LENGTH_VARIATION = [1, 0.8, 1.2];
const ROUNDING_MINUTES = 5;
const HISTORY_WEEKS = 6;

/** A believable six-week history so every screen has something to show. Replaced by the user's own data. */
export function exampleState(today: LocalDate): PlannerState {
  const thisWeek = startOfWeek(today);
  const createdOn = addDays(thisWeek, -7 * (HISTORY_WEEKS - 1));
  const initiatives: Initiative[] = EXAMPLES.map((e) => ({
    id: e.id, name: e.name, kind: e.kind, color: e.color, purpose: e.purpose, goal: e.goal,
    deadline: e.deadlineInDays === null ? null : addDays(today, e.deadlineInDays),
    sessionsPerWeek: e.sessionsPerWeek, sessionMinutes: e.sessionMinutes, energyNeeded: e.energyNeeded,
    preferredDays: e.preferredDays, preferredTime: e.preferredTime, nextAction: e.nextAction,
    milestones: e.milestones.map((text, index) => ({ id: `${e.id}-m${index}`, text, done: index < e.milestonesDone })),
    reminderAfterDays: null, archived: false, isExample: true, createdOn,
  }));
  const sessions: Session[] = [];
  const addSession = (initiativeId: string, date: LocalDate, minutes: number): void => {
    sessions.push({ id: `ex-s${sessions.length}`, initiativeId, date, minutes, note: '' });
  };
  for (const e of EXAMPLES) {
    e.history.forEach((offsets, weeksAgo) => {
      offsets.forEach((offset, index) => {
        const date = addDays(thisWeek, offset - 7 * weeksAgo);
        if (date > today) return;
        const variation = SESSION_LENGTH_VARIATION[(index + weeksAgo) % SESSION_LENGTH_VARIATION.length];
        addSession(e.id, date, Math.round((e.sessionMinutes * variation) / ROUNDING_MINUTES) * ROUNDING_MINUTES);
      });
    });
  }
  PIANO_DAYS_AGO.forEach((daysAgo) => addSession('ex-piano', addDays(today, -daysAgo), 30));
  return { version: STATE_VERSION, updatedAt: 0, hasExamples: true, initiatives, sessions, snoozedUntil: {}, lastCheckIn: DEFAULT_CHECK_IN };
}
