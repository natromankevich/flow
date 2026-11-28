import { describe, expect, it } from 'vitest';
import { JsonPlannerCodec } from './storage/JsonPlannerCodec';
import { LocalStoragePlannerRepository, type KeyValueStore } from './storage/LocalStoragePlannerRepository';
import { foldLine } from './calendar/IcsCalendarFormatter';
import { NoopSyncGateway } from './sync/NoopSyncGateway';
import { exampleState } from '@/domain/exampleData';
import { SATURDAY } from '@/testing/builders';

class MapStore implements KeyValueStore {
  data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

describe('JsonPlannerCodec', () => {
  const codec = new JsonPlannerCodec();
  it('round-trips the example state unchanged', () => {
    const state = exampleState(SATURDAY);
    expect(codec.parse(codec.serialize(state))).toEqual(state);
  });
  it('rejects malformed and foreign data', () => {
    expect(codec.parse('')).toBeNull();
    expect(codec.parse('[]')).toBeNull();
    expect(codec.parse(JSON.stringify({ version: 2, initiatives: [], sessions: [] }))).toBeNull();
    expect(codec.parse(JSON.stringify({ version: 1, initiatives: [{ id: 1 }], sessions: [] }))).toBeNull();
  });
  it('drops sessions of unknown initiatives and repairs out-of-range values', () => {
    const state = exampleState(SATURDAY);
    const raw = JSON.parse(codec.serialize(state));
    raw.sessions.push({ id: 'z', initiativeId: 'ghost', date: '2026-11-01', minutes: 5, note: '' });
    raw.initiatives[0].sessionsPerWeek = 99;
    raw.initiatives[0].color = 17;
    const parsed = codec.parse(JSON.stringify(raw))!;
    expect(parsed.sessions.some((s) => s.initiativeId === 'ghost')).toBe(false);
    expect(parsed.initiatives[0].sessionsPerWeek).toBe(7);
    expect(parsed.initiatives[0].color).toBe(0);
  });
});

describe('LocalStoragePlannerRepository', () => {
  it('returns null when empty and when the stored text is corrupt', async () => {
    const store = new MapStore();
    const repo = new LocalStoragePlannerRepository(store, new JsonPlannerCodec());
    expect(await repo.load()).toBeNull();
    store.setItem('throughline.planner.v1', '{broken');
    expect(await repo.load()).toBeNull();
  });
  it('saves and loads', async () => {
    const repo = new LocalStoragePlannerRepository(new MapStore(), new JsonPlannerCodec());
    const state = exampleState(SATURDAY);
    await repo.save(state);
    expect(await repo.load()).toEqual(state);
  });
});

describe('foldLine', () => {
  it('keeps every line within 75 octets, including multi-byte characters', () => {
    const folded = foldLine('DESCRIPTION:' + 'ñandú — ü '.repeat(30));
    const encoder = new TextEncoder();
    for (const line of folded.split('\r\n')) expect(encoder.encode(line).length).toBeLessThan(76);
    expect(folded.replace(/\r\n /g, '')).toBe('DESCRIPTION:' + 'ñandú — ü '.repeat(30));
  });
});

describe('NoopSyncGateway', () => {
  it('is disabled and returns nothing', async () => {
    const gateway = new NoopSyncGateway();
    expect(gateway.enabled).toBe(false);
    expect(await gateway.pull()).toBeNull();
  });
});
