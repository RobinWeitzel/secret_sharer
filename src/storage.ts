import { base64ToBytes, bytesToBase64Url } from './encoding';
import type { Halves } from './secrets';

const STORAGE_KEY = 'secret-sharer-halves';
const MAX_AGE_MS = 10 * 60 * 1000;

interface StoredHalves {
  data?: string;
  key?: string;
  savedAt: number;
}

function readStoredHalves(): StoredHalves | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function clearHalves(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function loadHalves(): Halves {
  const stored = readStoredHalves();
  if (!stored || Date.now() - stored.savedAt > MAX_AGE_MS) {
    clearHalves();
    return {};
  }
  return {
    data: stored.data ? base64ToBytes(stored.data) : undefined,
    key: stored.key ? base64ToBytes(stored.key) : undefined,
  };
}

export function saveHalves({ data, key }: Halves): void {
  const stored: StoredHalves = {
    data: data && bytesToBase64Url(data),
    key: key && bytesToBase64Url(key),
    savedAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
}
