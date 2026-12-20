import type { StateStorage } from 'zustand/middleware';

export const SCHEMA_VERSION = 1;
export const KEY_PREFIX = 'group1:';
export const SCHEMA_KEY = `${KEY_PREFIX}schema`;
export const RESEEDED_FLAG = `${KEY_PREFIX}reseeded`; // sessionStorage
export const APPROX_QUOTA_BYTES = 5 * 1024 * 1024;

type ErrorHandler = (message: string) => void;
let errorHandler: ErrorHandler = (m) => console.warn(m);
let lastWriteFailed = false;

export function setStorageErrorHandler(fn: ErrorHandler) {
  errorHandler = fn;
}

export function isQuotaError(e: unknown): boolean {
  return (
    e instanceof DOMException &&
    (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014)
  );
}

function ls(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readItem(key: string): string | null {
  try {
    return ls()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Returns false (and reports) if the write failed. */
export function writeItem(key: string, value: string): boolean {
  try {
    ls()?.setItem(key, value);
    return true;
  } catch (e) {
    lastWriteFailed = true;
    errorHandler(
      isQuotaError(e)
        ? 'Browser storage is full, so this change could not be saved. Try a smaller prescription photo, or reset demo data in Admin → Settings.'
        : 'Could not save to browser storage.',
    );
    return false;
  }
}

export function removeItem(key: string) {
  try {
    ls()?.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function readJSON<T>(key: string, fallback: T): T {
  const raw = readItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Returns and clears the "a write failed since last check" flag. */
export function consumeWriteFailure(): boolean {
  const f = lastWriteFailed;
  lastWriteFailed = false;
  return f;
}

/** Storage adapter for zustand persist that never throws. */
export const safeStorage: StateStorage = {
  getItem: (k) => readItem(k),
  setItem: (k, v) => {
    writeItem(k, v);
  },
  removeItem: (k) => removeItem(k),
};

export function appKeys(): string[] {
  const s = ls();
  if (!s) return [];
  const keys: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (k?.startsWith(KEY_PREFIX)) keys.push(k);
  }
  return keys;
}

export function clearAppData() {
  for (const k of appKeys()) removeItem(k);
}

/** Approximate bytes used by this app (UTF-16: 2 bytes per char). */
export function storageUsageBytes(): number {
  return appKeys().reduce((sum, k) => sum + (k.length + (readItem(k)?.length ?? 0)) * 2, 0);
}

/**
 * Run before any store is created. If stored data is from a different schema version,
 * wipe it so stores re-seed from JSON. Returns true when a re-seed happened.
 */
export function ensureSchemaVersion(): boolean {
  const stored = readItem(SCHEMA_KEY);
  if (stored !== null && stored !== String(SCHEMA_VERSION)) {
    clearAppData();
    writeItem(SCHEMA_KEY, String(SCHEMA_VERSION));
    try {
      sessionStorage.setItem(RESEEDED_FLAG, '1');
    } catch {
      /* ignore */
    }
    return true;
  }
  if (stored === null) writeItem(SCHEMA_KEY, String(SCHEMA_VERSION));
  return false;
}

/** Clear all group1:* keys and reload so everything re-seeds. */
export function resetDemoData() {
  clearAppData();
  writeItem(SCHEMA_KEY, String(SCHEMA_VERSION));
  window.location.reload();
}
