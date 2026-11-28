import { type SyncGateway } from '@/application/ports';
import { type PlannerState } from '@/domain/plannerState';

/** The default: nothing leaves this device. */
export class NoopSyncGateway implements SyncGateway {
  readonly name = 'This device only';
  readonly enabled = false;

  async pull(): Promise<PlannerState | null> {
    return null;
  }

  async push(): Promise<void> {}
}
