'use client';

/**
 * A tiny localStorage-backed store compatible with useSyncExternalStore.
 * Everything stays in this browser; nothing is sent anywhere.
 */
export function createStore<T>(key: string, fallback: T, sanitize: (v: unknown) => T) {
  const listeners = new Set<() => void>();
  let cache: T | null = null;

  const get = (): T => {
    if (cache !== null) return cache;
    try {
      const raw = localStorage.getItem(key);
      cache = raw ? sanitize(JSON.parse(raw)) : fallback;
    } catch {
      cache = fallback;
    }
    return cache;
  };

  const set = (next: T | ((cur: T) => T)) => {
    const value = typeof next === 'function' ? (next as (c: T) => T)(get()) : next;
    cache = value;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable — keep in memory */
    }
    listeners.forEach((l) => l());
  };

  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = null;
        cb();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener('storage', onStorage);
    };
  };

  return { get, set, subscribe, server: () => fallback };
}

export const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
