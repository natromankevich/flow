import { type PlannerRepository } from '@/application/ports';
import { type PlannerState } from '@/domain/plannerState';

/** For tests and for environments without storage. */
export class InMemoryPlannerRepository implements PlannerRepository {
  saves = 0;
  constructor(private state: PlannerState | null = null) {}

  async load(): Promise<PlannerState | null> {
    return this.state;
  }

  async save(state: PlannerState): Promise<void> {
    this.state = state;
    this.saves++;
  }
}
