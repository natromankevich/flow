import { beforeEach, describe, expect, it } from 'vitest';
import { PlannerWorkspace } from '../PlannerWorkspace';
import { ClearExamples, DeleteInitiative, InvalidInitiativeError, SaveInitiative, SetArchived, SetMilestoneDone, SnoozeReminder } from './initiativeUseCases';
import { DeleteSession, LogSession } from './sessionUseCases';
import { ExportBackup, ImportBackup, InvalidBackupError, SyncPlanner } from './syncAndBackup';
import { ExportSingleBlock, ExportWeeklyBlocks } from './calendarUseCases';
import { InMemoryPlannerRepository } from '@/adapters/storage/InMemoryPlannerRepository';
import { JsonPlannerCodec } from '@/adapters/storage/JsonPlannerCodec';
import { IcsCalendarFormatter } from '@/adapters/calendar/IcsCalendarFormatter';
import { draftOf } from '@/domain/initiative';
import { anInitiative, aSession, aState, date, SATURDAY } from '@/testing/builders';
import { FakeClock, FakeSyncGateway, SequentialIds } from '@/testing/fakes';

let repo: InMemoryPlannerRepository;
let clock: FakeClock;
let ids: SequentialIds;
let workspace: PlannerWorkspace;

beforeEach(() => {
  repo = new InMemoryPlannerRepository();
  clock = new FakeClock();
  ids = new SequentialIds();
  workspace = new PlannerWorkspace(repo, clock);
});

describe('PlannerWorkspace', () => {
  it('starts with example data that is not saved until something changes', async () => {
    const state = await workspace.current();
    expect(state.hasExamples).toBe(true);
    expect(repo.saves).toBe(0);
    await new SetArchived(workspace).execute('ex-piano', true);
    expect(repo.saves).toBe(1);
  });
  it('stamps every change with the clock', async () => {
    clock.now = 5_000;
    const next = await new SetArchived(workspace).execute('ex-piano', true);
    expect(next.updatedAt).toBe(5_000);
  });
});

describe('initiative use cases', () => {
  beforeEach(async () => { repo = new InMemoryPlannerRepository(aState([])); workspace = new PlannerWorkspace(repo, clock); });

  it('creates an initiative dated today', async () => {
    const state = await new SaveInitiative(workspace, clock, ids).execute({ ...draftOf(anInitiative()), name: 'Piano', milestoneTexts: ['Learn scales'] }, null);
    expect(state.initiatives).toHaveLength(1);
    expect(state.initiatives[0]).toMatchObject({ name: 'Piano', createdOn: SATURDAY });
    expect(state.initiatives[0].milestones[0].text).toBe('Learn scales');
  });
  it('rejects an invalid draft without saving', async () => {
    const save = new SaveInitiative(workspace, clock, ids);
    await expect(save.execute({ ...draftOf(anInitiative()), name: '' }, null)).rejects.toThrow(InvalidInitiativeError);
    expect(repo.saves).toBe(0);
  });
  it('edits, archives, ticks milestones and deletes together with its sessions', async () => {
    const save = new SaveInitiative(workspace, clock, ids);
    let state = await save.execute({ ...draftOf(anInitiative()), name: 'Piano', milestoneTexts: ['A'] }, null);
    const { id, milestones } = state.initiatives[0];
    state = await save.execute({ ...draftOf(state.initiatives[0]), name: 'Piano II', milestoneTexts: ['A'] }, id);
    expect(state.initiatives[0].name).toBe('Piano II');
    state = await new SetMilestoneDone(workspace).execute(id, milestones[0].id, true);
    expect(state.initiatives[0].milestones[0].done).toBe(true);
    state = await new SetArchived(workspace).execute(id, true);
    expect(state.initiatives[0].archived).toBe(true);
    await new LogSession(workspace, clock, ids).execute({ initiativeId: id, minutes: 20, date: SATURDAY, note: '', nextAction: '', finishedMilestoneIds: [] });
    state = await new DeleteInitiative(workspace).execute(id);
    expect(state.initiatives).toEqual([]);
    expect(state.sessions).toEqual([]);
  });
  it('snoozes a reminder for three days', async () => {
    const state = await new SnoozeReminder(workspace, clock).execute('x');
    expect(state.snoozedUntil.x).toBe('2026-12-01');
  });
  it('clears only example data', async () => {
    repo = new InMemoryPlannerRepository(aState([anInitiative({ id: 'ex', isExample: true }), anInitiative({ id: 'mine' })], [aSession('ex', '2026-11-20'), aSession('mine', '2026-11-20')], { hasExamples: true }));
    workspace = new PlannerWorkspace(repo, clock);
    const state = await new ClearExamples(workspace).execute();
    expect(state.initiatives.map((i) => i.id)).toEqual(['mine']);
    expect(state.sessions).toHaveLength(1);
    expect(state.hasExamples).toBe(false);
  });
});

describe('session use cases', () => {
  beforeEach(async () => {
    repo = new InMemoryPlannerRepository(aState([anInitiative({ milestones: [{ id: 'm1', text: 'One', done: false }, { id: 'm2', text: 'Two', done: false }] })], [], { snoozedUntil: { 'init-1': date('2026-12-05') } }));
    workspace = new PlannerWorkspace(repo, clock);
  });
  const input = { initiativeId: 'init-1', minutes: 40, date: SATURDAY, note: ' did it ', nextAction: ' next step ', finishedMilestoneIds: ['m2'] };

  it('logs a session, updates the next action, finishes milestones and ends the snooze', async () => {
    const state = await new LogSession(workspace, clock, ids).execute(input);
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0]).toMatchObject({ minutes: 40, note: 'did it' });
    expect(state.initiatives[0].nextAction).toBe('next step');
    expect(state.initiatives[0].milestones.map((m) => m.done)).toEqual([false, true]);
    expect(state.snoozedUntil['init-1']).toBeUndefined();
  });
  it('moves a future date to today and clamps absurd minutes', async () => {
    const state = await new LogSession(workspace, clock, ids).execute({ ...input, date: date('2027-01-01'), minutes: 99_999 });
    expect(state.sessions[0]).toMatchObject({ date: SATURDAY, minutes: 600 });
  });
  it('ignores a session for an unknown initiative', async () => {
    const state = await new LogSession(workspace, clock, ids).execute({ ...input, initiativeId: 'ghost' });
    expect(state.sessions).toEqual([]);
  });
  it('deletes a session', async () => {
    const logged = await new LogSession(workspace, clock, ids).execute(input);
    const state = await new DeleteSession(workspace).execute(logged.sessions[0].id);
    expect(state.sessions).toEqual([]);
  });
});

describe('SyncPlanner', () => {
  const stateAt = (updatedAt: number, name = 'x') => aState([anInitiative({ name })], [], { updatedAt });

  it('does nothing when no gateway is enabled', async () => {
    const disabled = { name: 'off', enabled: false, pull: async () => null, push: async () => {} };
    repo = new InMemoryPlannerRepository(stateAt(10));
    const result = await new SyncPlanner(new PlannerWorkspace(repo, clock), disabled).execute();
    expect(result.outcome).toBe('disabled');
  });
  it('pulls a newer remote copy', async () => {
    repo = new InMemoryPlannerRepository(stateAt(10, 'local'));
    const result = await new SyncPlanner(new PlannerWorkspace(repo, clock), new FakeSyncGateway(stateAt(20, 'remote'))).execute();
    expect(result.outcome).toBe('pulled');
    expect(result.state.initiatives[0].name).toBe('remote');
    expect((await repo.load())?.updatedAt).toBe(20);
  });
  it('pushes a newer local copy and does not touch identical ones', async () => {
    repo = new InMemoryPlannerRepository(stateAt(30, 'local'));
    const gateway = new FakeSyncGateway(stateAt(20, 'remote'));
    const sync = new SyncPlanner(new PlannerWorkspace(repo, clock), gateway);
    expect((await sync.execute()).outcome).toBe('pushed');
    expect(gateway.pushed).toHaveLength(1);
    expect((await sync.execute()).outcome).toBe('in-sync');
    expect(gateway.pushed).toHaveLength(1);
  });
  it('never uploads untouched example data over a remote copy', async () => {
    const gateway = new FakeSyncGateway(null);
    await new SyncPlanner(new PlannerWorkspace(new InMemoryPlannerRepository(), clock), gateway).execute();
    expect(gateway.pushed).toEqual([]);
  });
});

describe('backup', () => {
  it('round-trips through export and import', async () => {
    const codec = new JsonPlannerCodec();
    repo = new InMemoryPlannerRepository(aState([anInitiative()], [aSession('init-1', '2026-11-20')], { updatedAt: 5 }));
    const json = await new ExportBackup(new PlannerWorkspace(repo, clock), codec).execute();
    const other = new PlannerWorkspace(new InMemoryPlannerRepository(), clock);
    const imported = await new ImportBackup(other, codec, clock).execute(json);
    expect(imported.initiatives).toHaveLength(1);
    expect(imported.sessions).toHaveLength(1);
    expect(imported.updatedAt).toBe(1_000);
  });
  it('refuses a file that is not a backup', async () => {
    const importer = new ImportBackup(workspace, new JsonPlannerCodec(), clock);
    await expect(importer.execute('{"hello":1}')).rejects.toThrow(InvalidBackupError);
    await expect(importer.execute('not json')).rejects.toThrow(InvalidBackupError);
  });
});

describe('calendar export', () => {
  const formatter = new IcsCalendarFormatter(() => new Date(Date.UTC(2026, 10, 28, 10, 0, 0)));
  beforeEach(async () => {
    repo = new InMemoryPlannerRepository(aState([
      anInitiative({ id: 'a', name: 'Deep, work; focus', preferredDays: [0, 2], preferredTime: '08:00', purpose: 'Why it matters', deadline: date('2027-02-01') }),
      anInitiative({ id: 'b', name: 'No days' }),
    ]));
    workspace = new PlannerWorkspace(repo, clock);
  });
  it('exports weekly blocks only for initiatives with preferred days', async () => {
    const file = await new ExportWeeklyBlocks(workspace, clock, formatter).execute();
    expect(file.eventCount).toBe(1);
    expect(file.content).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270201T235900');
    expect(file.content).toContain('DTSTART:20261130T080000');
    expect(file.content).toContain('SUMMARY:Career: Deep\\, work\; focus');
    expect(file.content).toContain('TRIGGER:-PT10M');
    expect(file.filename).toBe('throughline-weekly-plan.ics');
  });
  it('returns an empty file when nothing can be scheduled', async () => {
    const file = await new ExportWeeklyBlocks(workspace, clock, formatter).execute('b');
    expect(file).toMatchObject({ eventCount: 0, content: '' });
  });
  it('exports one block for today', async () => {
    const file = await new ExportSingleBlock(workspace, clock, formatter).execute('a', '23:30', 45);
    expect(file.content).toContain('DTSTART:20261128T233000');
    expect(file.content).toContain('DTEND:20261129T001500');
    expect(file.content).not.toContain('RRULE');
  });
});
