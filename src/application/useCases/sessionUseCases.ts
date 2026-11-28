import { type LocalDate } from '@/domain/dates';
import { type CheckIn, type PlannerState } from '@/domain/plannerState';
import { createSession } from '@/domain/session';
import { type PlannerWorkspace } from '../PlannerWorkspace';
import { type Clock, type IdGenerator } from '../ports';

export interface LogSessionInput {
  readonly initiativeId: string;
  readonly minutes: number;
  readonly date: LocalDate;
  readonly note: string;
  /** Replaces the initiative's next action, so the next start is easy. */
  readonly nextAction: string;
  readonly finishedMilestoneIds: readonly string[];
}

export class LogSession {
  constructor(private readonly workspace: PlannerWorkspace, private readonly clock: Clock, private readonly ids: IdGenerator) {}

  execute(input: LogSessionInput): Promise<PlannerState> {
    const session = createSession({
      id: this.ids.next(), initiativeId: input.initiativeId, date: input.date,
      minutes: input.minutes, note: input.note, today: this.clock.today(),
    });
    return this.workspace.apply((state) => {
      if (!state.initiatives.some((i) => i.id === input.initiativeId)) return state;
      const { [input.initiativeId]: _cleared, ...stillSnoozed } = state.snoozedUntil;
      return {
        ...state,
        sessions: [...state.sessions, session],
        snoozedUntil: stillSnoozed,
        initiatives: state.initiatives.map((i) =>
          i.id !== input.initiativeId ? i : {
            ...i,
            nextAction: input.nextAction.trim(),
            milestones: i.milestones.map((m) => (input.finishedMilestoneIds.includes(m.id) ? { ...m, done: true } : m)),
          }),
      };
    });
  }
}

export class DeleteSession {
  constructor(private readonly workspace: PlannerWorkspace) {}

  execute(sessionId: string): Promise<PlannerState> {
    return this.workspace.apply((state) => ({ ...state, sessions: state.sessions.filter((s) => s.id !== sessionId) }));
  }
}

export class RememberCheckIn {
  constructor(private readonly workspace: PlannerWorkspace) {}

  execute(checkIn: CheckIn): Promise<PlannerState> {
    return this.workspace.apply((state) => ({ ...state, lastCheckIn: checkIn }));
  }
}
