'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { browserStore } from '@/adapters/storage/browserStore';
import { type CalendarFile, type SyncGateway } from '@/application/ports';
import { InvalidInitiativeError } from '@/application/useCases/initiativeUseCases';
import { type LogSessionInput } from '@/application/useCases/sessionUseCases';
import { createContainer, type Container } from '@/composition/container';
import { type LocalDate } from '@/domain/dates';
import { type InitiativeDraft } from '@/domain/initiative';
import { type CheckIn, type PlannerState } from '@/domain/plannerState';

export type SyncStatus = 'local' | 'saving' | 'saved' | 'error';
const SYNC_DELAY_MS = 1500;

export interface PlannerActions {
  /** Resolves to the list of problems when the draft is invalid, or an empty list once saved. */
  saveInitiative(draft: InitiativeDraft, id: string | null): Promise<string[]>;
  deleteInitiative(id: string): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
  setMilestoneDone(initiativeId: string, milestoneId: string, done: boolean): Promise<void>;
  snoozeReminder(id: string): Promise<void>;
  clearExamples(): Promise<void>;
  logSession(input: LogSessionInput): Promise<void>;
  deleteSession(id: string): Promise<void>;
  rememberCheckIn(checkIn: CheckIn): Promise<void>;
  exportWeeklyBlocks(onlyInitiativeId: string | null): Promise<CalendarFile>;
  exportSingleBlock(initiativeId: string, startTime: string, minutes: number): Promise<CalendarFile>;
  exportBackup(): Promise<string>;
  importBackup(raw: string): Promise<void>;
}

interface PlannerContextValue {
  state: PlannerState;
  today: LocalDate;
  sync: { status: SyncStatus; label: string };
  actions: PlannerActions;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

export function PlannerProvider({ children, syncGateway }: { children: ReactNode; syncGateway?: SyncGateway }) {
  const [container, setContainer] = useState<Container | null>(null);
  const [state, setState] = useState<PlannerState | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSync = useCallback(async (c: Container) => {
    if (!c.syncGateway.enabled) return;
    setSyncStatus('saving');
    try {
      const result = await c.syncPlanner.execute();
      setState(result.state);
      setSyncStatus('saved');
    } catch {
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    const c = createContainer({ store: browserStore(), syncGateway });
    setContainer(c);
    void c.loadState().then((loaded) => {
      setState(loaded);
      void runSync(c);
    });
    return () => { if (syncTimer.current) clearTimeout(syncTimer.current); };
  }, [syncGateway, runSync]);

  const actions = useMemo<PlannerActions | null>(() => {
    if (!container) return null;
    const apply = async (change: Promise<PlannerState>): Promise<void> => {
      setState(await change);
      if (syncTimer.current) clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => void runSync(container), SYNC_DELAY_MS);
    };
    return {
      async saveInitiative(draft, id) {
        try {
          await apply(container.saveInitiative.execute(draft, id));
          return [];
        } catch (error) {
          if (error instanceof InvalidInitiativeError) return [...error.problems];
          throw error;
        }
      },
      deleteInitiative: (id) => apply(container.deleteInitiative.execute(id)),
      setArchived: (id, archived) => apply(container.setArchived.execute(id, archived)),
      setMilestoneDone: (initiativeId, milestoneId, done) => apply(container.setMilestoneDone.execute(initiativeId, milestoneId, done)),
      snoozeReminder: (id) => apply(container.snoozeReminder.execute(id)),
      clearExamples: () => apply(container.clearExamples.execute()),
      logSession: (input) => apply(container.logSession.execute(input)),
      deleteSession: (id) => apply(container.deleteSession.execute(id)),
      rememberCheckIn: (checkIn) => apply(container.rememberCheckIn.execute(checkIn)),
      exportWeeklyBlocks: (onlyId) => container.exportWeeklyBlocks.execute(onlyId),
      exportSingleBlock: (id, startTime, minutes) => container.exportSingleBlock.execute(id, startTime, minutes),
      exportBackup: () => container.exportBackup.execute(),
      importBackup: (raw) => apply(container.importBackup.execute(raw)),
    };
  }, [container, runSync]);

  if (!container || !state || !actions) return <div className="splash">Loading your plan…</div>;
  const label = container.syncGateway.enabled
    ? { local: '', saving: 'Syncing…', saved: `Synced with ${container.syncGateway.name}`, error: 'Could not sync, will retry' }[syncStatus]
    : 'Saved on this device';
  const value: PlannerContextValue = { state, today: container.clock.today(), sync: { status: syncStatus, label }, actions };
  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner(): PlannerContextValue {
  const value = useContext(PlannerContext);
  if (!value) throw new Error('usePlanner must be used inside PlannerProvider');
  return value;
}
