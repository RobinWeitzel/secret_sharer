import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearExpiredHalves, clearHalves, loadHalves, MAX_AGE_MS, saveHalves } from '../storage';

const DATA = new Uint8Array([1, 2, 3]);
const KEY = new Uint8Array([4, 5, 6]);

function createMemoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (name) => items.get(name) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (name) => items.delete(name),
    setItem: (name, value) => items.set(name, value),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('localStorage', createMemoryStorage());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('half storage', () => {
  it('returns the saved halves', () => {
    saveHalves({ data: DATA, key: KEY });
    expect(loadHalves()).toEqual({ data: DATA, key: KEY });
  });

  it('forgets halves once they expire', () => {
    saveHalves({ data: DATA });
    vi.setSystemTime(Date.now() + MAX_AGE_MS);
    expect(loadHalves()).toEqual({ data: undefined, key: undefined });
    expect(localStorage.length).toBe(0);
  });

  it('removes expired halves while the page stays open', () => {
    saveHalves({ data: DATA });
    vi.advanceTimersByTime(MAX_AGE_MS);
    expect(localStorage.length).toBe(0);
  });

  it('keeps halves that were saved again before the first one expired', () => {
    saveHalves({ data: DATA });
    vi.advanceTimersByTime(MAX_AGE_MS / 2);
    saveHalves({ data: DATA, key: KEY });
    vi.advanceTimersByTime(MAX_AGE_MS / 2);
    expect(loadHalves()).toEqual({ data: DATA, key: KEY });
  });

  it('removes expired halves on any page', () => {
    saveHalves({ key: KEY });
    vi.setSystemTime(Date.now() + MAX_AGE_MS);
    clearExpiredHalves();
    expect(localStorage.length).toBe(0);
  });

  it('removes halves on request', () => {
    saveHalves({ data: DATA, key: KEY });
    clearHalves();
    expect(loadHalves()).toEqual({ data: undefined, key: undefined });
  });

  it('ignores corrupted storage', () => {
    localStorage.setItem('secret-sharer-halves', '{not json');
    expect(loadHalves()).toEqual({ data: undefined, key: undefined });
  });
});
