import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlaceholderSignInGateway } from './PlaceholderSignInGateway';

const credentials = { email: 'alex@example.com', password: 'correct horse' };

class MemoryStorage {
  readonly data = new Map<string, string>();
  get length() { return this.data.size; }
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
  removeItem(key: string) { this.data.delete(key); }
  clear() { this.data.clear(); }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('PlaceholderSignInGateway', () => {
  it('resolves not-connected for valid credentials (FR4.1)', async () => {
    const gateway = new PlaceholderSignInGateway({ delayMs: 0 });
    await expect(gateway.signIn(credentials)).resolves.toEqual({ status: 'not-connected' });
  });

  it('writes nothing to localStorage or sessionStorage (NFR2)', async () => {
    const local = new MemoryStorage();
    const perTab = new MemoryStorage();
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', perTab);

    await new PlaceholderSignInGateway({ delayMs: 0 }).signIn(credentials);

    expect(local.length).toBe(0);
    expect(perTab.length).toBe(0);
  });

  it('resolves only after the configured delay', async () => {
    vi.useFakeTimers();
    const gateway = new PlaceholderSignInGateway({ delayMs: 600 });
    let settled = false;
    const pending = gateway.signIn(credentials).then((result) => { settled = true; return result; });

    await vi.advanceTimersByTimeAsync(599);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toEqual({ status: 'not-connected' });
    expect(settled).toBe(true);
  });

  it('rejects a negative or non-finite delay', () => {
    expect(() => new PlaceholderSignInGateway({ delayMs: -1 })).toThrow(RangeError);
    expect(() => new PlaceholderSignInGateway({ delayMs: Number.NaN })).toThrow(RangeError);
  });
});
