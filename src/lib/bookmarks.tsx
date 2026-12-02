'use client';

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react';

/** Bookmarks persist in this browser only (localStorage). Keys look like "tech:f-35-lightning-ii" or "article:slug". */
const KEY = 'warfront:bookmarks:v1';
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    cache = Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: string[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode) — keep in-memory only */
  }
  listeners.forEach((l) => l());
}

const EMPTY: string[] = [];
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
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

/** Non-React access for account sync (src/lib/sync.tsx). */
export const bookmarkStore = { get: read, set: write, subscribe };

interface Ctx {
  items: string[];
  has: (k: string) => boolean;
  toggle: (k: string) => void;
  clear: () => void;
}

const BookmarkCtx = createContext<Ctx | null>(null);

export function BookmarkProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const has = useCallback((k: string) => items.includes(k), [items]);
  const toggle = useCallback((k: string) => {
    const cur = read();
    write(cur.includes(k) ? cur.filter((x) => x !== k) : [k, ...cur]);
  }, []);
  const clear = useCallback(() => write([]), []);
  const value = useMemo(() => ({ items, has, toggle, clear }), [items, has, toggle, clear]);
  return <BookmarkCtx.Provider value={value}>{children}</BookmarkCtx.Provider>;
}

export function useBookmarks(): Ctx {
  const c = useContext(BookmarkCtx);
  if (!c) throw new Error('useBookmarks outside provider');
  return c;
}
