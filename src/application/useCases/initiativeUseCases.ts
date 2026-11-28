import { addDays } from '@/domain/dates';
import { applyDraft, createInitiative, validateDraft, type Initiative, type InitiativeDraft } from '@/domain/initiative';
import { type PlannerState } from '@/domain/plannerState';
import { type PlannerWorkspace } from '../PlannerWorkspace';
import { type Clock, type IdGenerator } from '../ports';

export class InvalidInitiativeError extends Error {
  constructor(public readonly problems: readonly string[]) {
    super(problems.join(' '));
    this.name = 'InvalidInitiativeError';
  }
}

const mapInitiative = (state: PlannerState, id: string, change: (i: Initiative) => Initiative): PlannerState => ({
  ...state,
  initiatives: state.initiatives.map((i) => (i.id === id ? change(i) : i)),
});

export class SaveInitiative {
  constructor(private readonly workspace: PlannerWorkspace, private readonly clock: Clock, private readonly ids: IdGenerator) {}

  /** Creates a new initiative, or edits an existing one when `id` is given. */
  async execute(draft: InitiativeDraft, id: string | null): Promise<PlannerState> {
    const problems = validateDraft(draft);
    if (problems.length > 0) throw new InvalidInitiativeError(problems);
    const newMilestoneId = () => this.ids.next();
    return this.workspace.apply((state) =>
      id === null
        ? { ...state, initiatives: [...state.initiatives, createInitiative(draft, { id: this.ids.next(), createdOn: this.clock.today(), newMilestoneId })] }
        : mapInitiative(state, id, (existing) => applyDraft(existing, draft, newMilestoneId)),
    );
  }
}

export class DeleteInitiative {
  constructor(private readonly workspace: PlannerWorkspace) {}

  execute(id: string): Promise<PlannerState> {
    return this.workspace.apply((state) => ({
      ...state,
      initiatives: state.initiatives.filter((i) => i.id !== id),
      sessions: state.sessions.filter((s) => s.initiativeId !== id),
    }));
  }
}

export class SetArchived {
  constructor(private readonly workspace: PlannerWorkspace) {}

  execute(id: string, archived: boolean): Promise<PlannerState> {
    return this.workspace.apply((state) => mapInitiative(state, id, (i) => ({ ...i, archived })));
  }
}

export class SetMilestoneDone {
  constructor(private readonly workspace: PlannerWorkspace) {}

  execute(initiativeId: string, milestoneId: string, done: boolean): Promise<PlannerState> {
    return this.workspace.apply((state) =>
      mapInitiative(state, initiativeId, (i) => ({
        ...i,
        milestones: i.milestones.map((m) => (m.id === milestoneId ? { ...m, done } : m)),
      })),
    );
  }
}

const SNOOZE_DAYS = 3;

export class SnoozeReminder {
  constructor(private readonly workspace: PlannerWorkspace, private readonly clock: Clock) {}

  execute(initiativeId: string): Promise<PlannerState> {
    const until = addDays(this.clock.today(), SNOOZE_DAYS);
    return this.workspace.apply((state) => ({ ...state, snoozedUntil: { ...state.snoozedUntil, [initiativeId]: until } }));
  }
}

export class ClearExamples {
  constructor(private readonly workspace: PlannerWorkspace) {}

  execute(): Promise<PlannerState> {
    return this.workspace.apply((state) => {
      const exampleIds = new Set(state.initiatives.filter((i) => i.isExample).map((i) => i.id));
      return {
        ...state,
        hasExamples: false,
        initiatives: state.initiatives.filter((i) => !i.isExample),
        sessions: state.sessions.filter((s) => !exampleIds.has(s.initiativeId)),
      };
    });
  }
}
