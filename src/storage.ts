import { base64ToBytes, bytesToBase64Url } from './encoding';
import type { Halves } from './secrets';

const STORAGE_KEY = 'secret-sharer-halves';
export const MAX_AGE_MS = 10 * 60 * 1000;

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

const isExpired = ({ savedAt }: StoredHalves): boolean => Date.now() - savedAt >= MAX_AGE_MS;

export function clearHalves(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function clearExpiredHalves(): void {
  const stored = readStoredHalves();
  if (stored === null || isExpired(stored)) clearHalves();
}

export function loadHalves(): Halves {
  clearExpiredHalves();
  const stored = readStoredHalves();
  return {
    data: stored?.data ? base64ToBytes(stored.data) : undefined,
    key: stored?.key ? base64ToBytes(stored.key) : undefined,
  };
}

export function saveHalves({ data, key }: Halves): void {
  const stored: StoredHalves = {
    data: data && bytesToBase64Url(data),
    key: key && bytesToBase64Url(key),
    savedAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  setTimeout(clearExpiredHalves, MAX_AGE_MS);
}
