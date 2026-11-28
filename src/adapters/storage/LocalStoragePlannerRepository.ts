import { type PlannerCodec, type PlannerRepository } from '@/application/ports';
import { type PlannerState } from '@/domain/plannerState';

/** The slice of the Web Storage API this adapter needs. window.localStorage satisfies it. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const STORAGE_KEY = 'throughline.planner.v1';

export class LocalStoragePlannerRepository implements PlannerRepository {
  constructor(private readonly store: KeyValueStore, private readonly codec: PlannerCodec, private readonly key: string = STORAGE_KEY) {}

  async load(): Promise<PlannerState | null> {
    const raw = this.store.getItem(this.key);
    return raw === null ? null : this.codec.parse(raw);
  }

  async save(state: PlannerState): Promise<void> {
    this.store.setItem(this.key, this.codec.serialize(state));
  }
}
