import { exampleState } from '@/domain/exampleData';
import { type PlannerState } from '@/domain/plannerState';
import { type Clock, type PlannerRepository } from './ports';

/**
 * The single place that holds the current planner state and writes every change.
 * Use cases describe a change as a pure function; the workspace persists it.
 */
export class PlannerWorkspace {
  private cached: PlannerState | null = null;

  constructor(
    private readonly repository: PlannerRepository,
    private readonly clock: Clock,
  ) {}

  /** The saved state, or example data on first use. Example data is not saved until the user changes something. */
  async current(): Promise<PlannerState> {
    if (this.cached === null) this.cached = (await this.repository.load()) ?? exampleState(this.clock.today());
    return this.cached;
  }

  async apply(change: (state: PlannerState) => PlannerState): Promise<PlannerState> {
    const next = { ...change(await this.current()), updatedAt: this.clock.nowMs() };
    await this.repository.save(next);
    this.cached = next;
    return next;
  }

  /** Adopts a state that already carries its own timestamp, for example one pulled from sync. */
  async replace(state: PlannerState): Promise<PlannerState> {
    await this.repository.save(state);
    this.cached = state;
    return state;
  }
}
