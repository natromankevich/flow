import { type PlannerState } from '@/domain/plannerState';
import { type PlannerWorkspace } from '../PlannerWorkspace';
import { type Clock, type PlannerCodec, type SyncGateway } from '../ports';

export type SyncOutcome = 'disabled' | 'pulled' | 'pushed' | 'in-sync';

/** Last write wins: whichever side changed most recently replaces the other. */
export class SyncPlanner {
  constructor(private readonly workspace: PlannerWorkspace, private readonly gateway: SyncGateway) {}

  async execute(): Promise<{ state: PlannerState; outcome: SyncOutcome }> {
    const local = await this.workspace.current();
    if (!this.gateway.enabled) return { state: local, outcome: 'disabled' };
    const remote = await this.gateway.pull();
    if (remote !== null && remote.updatedAt > local.updatedAt) {
      return { state: await this.workspace.replace(remote), outcome: 'pulled' };
    }
    if (remote !== null && remote.updatedAt === local.updatedAt) return { state: local, outcome: 'in-sync' };
    if (local.updatedAt === 0) return { state: local, outcome: 'in-sync' };
    await this.gateway.push(local);
    return { state: local, outcome: 'pushed' };
  }
}

export class InvalidBackupError extends Error {
  constructor() {
    super('That file is not a Throughline backup.');
    this.name = 'InvalidBackupError';
  }
}

export class ExportBackup {
  constructor(private readonly workspace: PlannerWorkspace, private readonly codec: PlannerCodec) {}

  async execute(): Promise<string> {
    return this.codec.serialize(await this.workspace.current());
  }
}

export class ImportBackup {
  constructor(private readonly workspace: PlannerWorkspace, private readonly codec: PlannerCodec, private readonly clock: Clock) {}

  async execute(raw: string): Promise<PlannerState> {
    const parsed = this.codec.parse(raw);
    if (parsed === null) throw new InvalidBackupError();
    return this.workspace.replace({ ...parsed, hasExamples: parsed.initiatives.some((i) => i.isExample), updatedAt: this.clock.nowMs() });
  }
}
