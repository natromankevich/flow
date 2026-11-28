import { type KeyValueStore } from './LocalStoragePlannerRepository';

/** window.localStorage when it works, otherwise a store that lasts until the tab closes (private modes, blocked storage). */
export function browserStore(): KeyValueStore {
  try {
    const probe = '__throughline_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => void memory.set(key, value) };
  }
}
