import { type Clock, type IdGenerator, type SyncGateway } from '@/application/ports';
import { type LocalDate } from '@/domain/dates';
import { type PlannerState } from '@/domain/plannerState';
import { SATURDAY } from './builders';

export class FakeClock implements Clock {
  constructor(public day: LocalDate = SATURDAY, public now = 1_000) {}
  today(): LocalDate { return this.day; }
  nowMs(): number { return this.now; }
}

export class SequentialIds implements IdGenerator {
  private n = 0;
  next(): string { return `id-${++this.n}`; }
}

export class FakeSyncGateway implements SyncGateway {
  readonly name = 'fake';
  readonly enabled = true;
  pushed: PlannerState[] = [];
  constructor(public remote: PlannerState | null = null) {}
  async pull(): Promise<PlannerState | null> { return this.remote; }
  async push(state: PlannerState): Promise<void> { this.pushed.push(state); this.remote = state; }
}
