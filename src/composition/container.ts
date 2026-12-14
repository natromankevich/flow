import { PlaceholderSignInGateway } from '@/adapters/auth/PlaceholderSignInGateway';
import { IcsCalendarFormatter } from '@/adapters/calendar/IcsCalendarFormatter';
import { JsonPlannerCodec } from '@/adapters/storage/JsonPlannerCodec';
import { LocalStoragePlannerRepository, type KeyValueStore } from '@/adapters/storage/LocalStoragePlannerRepository';
import { NoopSyncGateway } from '@/adapters/sync/NoopSyncGateway';
import { RandomIdGenerator, SystemClock } from '@/adapters/system/SystemClock';
import { PlannerWorkspace } from '@/application/PlannerWorkspace';
import { type SignInGateway, type SyncGateway } from '@/application/ports';
import { ExportSingleBlock, ExportWeeklyBlocks } from '@/application/useCases/calendarUseCases';
import { ClearExamples, DeleteInitiative, SaveInitiative, SetArchived, SetMilestoneDone, SnoozeReminder } from '@/application/useCases/initiativeUseCases';
import { DeleteSession, LogSession, RememberCheckIn } from '@/application/useCases/sessionUseCases';
import { ExportBackup, ImportBackup, SyncPlanner } from '@/application/useCases/syncAndBackup';

export interface AppDependencies {
  /** Browser storage. Pass window.localStorage. */
  readonly store: KeyValueStore;
  /** Swap this for a real gateway to turn on cross-device sync. */
  readonly syncGateway?: SyncGateway;
}

/**
 * The composition root: the only place that knows which concrete adapter implements which port.
 * Everything inside the application and domain layers receives its collaborators from here.
 */
export function createContainer({ store, syncGateway = new NoopSyncGateway() }: AppDependencies) {
  const clock = new SystemClock();
  const ids = new RandomIdGenerator();
  const codec = new JsonPlannerCodec();
  const workspace = new PlannerWorkspace(new LocalStoragePlannerRepository(store, codec), clock);
  const calendarFormatter = new IcsCalendarFormatter();

  return {
    clock,
    syncGateway,
    loadState: () => workspace.current(),
    saveInitiative: new SaveInitiative(workspace, clock, ids),
    deleteInitiative: new DeleteInitiative(workspace),
    setArchived: new SetArchived(workspace),
    setMilestoneDone: new SetMilestoneDone(workspace),
    snoozeReminder: new SnoozeReminder(workspace, clock),
    clearExamples: new ClearExamples(workspace),
    logSession: new LogSession(workspace, clock, ids),
    deleteSession: new DeleteSession(workspace),
    rememberCheckIn: new RememberCheckIn(workspace),
    syncPlanner: new SyncPlanner(workspace, syncGateway),
    exportBackup: new ExportBackup(workspace, codec),
    importBackup: new ImportBackup(workspace, codec, clock),
    exportWeeklyBlocks: new ExportWeeklyBlocks(workspace, clock, calendarFormatter),
    exportSingleBlock: new ExportSingleBlock(workspace, clock, calendarFormatter),
  };
}

export type Container = ReturnType<typeof createContainer>;

/**
 * The sign-in gateway for the login page. Kept apart from `createContainer` so the login page
 * never loads the planner workspace. Swap the placeholder for a real gateway here.
 */
export function createSignInGateway(): SignInGateway {
  return new PlaceholderSignInGateway();
}
