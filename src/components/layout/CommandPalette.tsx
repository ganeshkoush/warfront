'use client';

/**
 * Ctrl+K (⌘K on Mac) or "/" opens a quick-jump palette over the whole site. The index is fetched the
 * first time the palette opens (≈ 40 KB, prerendered at build). Arrow keys move, Enter opens,
 * Esc closes; it is a modal dialog with focus kept inside while open.
 */
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SearchItem } from '@/app/search-index.json/route';
import { cls } from '@/lib/format';

const KIND_ORDER: SearchItem['k'][] = ['Page', 'Country', 'Technology', 'Simulation', 'Article', 'History', 'Glossary'];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Simple ranked match: prefix of title > word-start in title > anywhere in title > aliases/detail. */
function score(it: SearchItem, q: string) {
  const t = norm(it.t);
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.split(/[\s—–\-(/]+/).some((w) => w.startsWith(q))) return 60;
  if (t.includes(q)) return 40;
  const extra = norm(`${it.a ?? ''} ${it.d ?? ''}`);
  if (extra.split(/\s+/).some((w) => w.startsWith(q))) return 20;
  if (extra.includes(q)) return 10;
  return 0;
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<Element | null>(null);

  const show = useCallback(() => {
    opener.current = document.activeElement;
    setOpen(true);
  }, []);
  const hide = useCallback(() => {
    setOpen(false);
    setQ('');
    setActive(0);
    (opener.current as HTMLElement | null)?.focus?.();
  }, []);

  // global shortcut + a custom event so any button can open it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (open) hide();
        else show();
      } else if (e.key === '/' && !typing && !open) {
        e.preventDefault();
        show();
      }
    };
    const onOpen = () => show();
    window.addEventListener('keydown', onKey);
    window.addEventListener('wf:search', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wf:search', onOpen);
    };
  }, [open, show, hide]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    if (!items)
      fetch('/search-index.json')
        .then((r) => r.json() as Promise<SearchItem[]>)
        .then(setItems)
        .catch(() => setItems([]));
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, items]);

  const results = useMemo(() => {
    if (!items) return [];
    const s = norm(q.trim());
    if (!s) return items.filter((i) => i.k === 'Page').slice(0, 10);
    return items
      .map((it) => ({ it, sc: score(it, s) }))
      .filter((x) => x.sc > 0)
      .sort((a, b) => b.sc - a.sc || KIND_ORDER.indexOf(a.it.k) - KIND_ORDER.indexOf(b.it.k) || a.it.t.length - b.it.t.length)
      .slice(0, 24)
      .map((x) => x.it);
  }, [items, q]);

  const go = (it: SearchItem) => {
    hide();
    router.push(it.h);
  };

  if (!open) return null;
  const listId = 'cmdk-list';
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-ink-0/70 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && hide()}>
      <div role="dialog" aria-modal="true" aria-label="Search WARFRONT" className="w-full max-w-xl border border-[var(--line)] bg-ink-1 text-paper shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--line)] px-4">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0 text-steel">
            <circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(results.length - 1, a + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === 'Enter') {
                if (results[active]) go(results[active]);
                else if (q.trim()) {
                  hide();
                  router.push(`/explore?q=${encodeURIComponent(q.trim())}`);
                }
              } else if (e.key === 'Escape') hide();
              else if (e.key === 'Tab') e.preventDefault(); // keep focus in the dialog
            }}
            placeholder="Search countries, aircraft, ships, history, games…"
            className="h-14 w-full bg-transparent text-[16px] outline-none placeholder:text-steel"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[active] ? `cmdk-${active}` : undefined}
            aria-autocomplete="list"
          />
          <kbd className="mono-sm shrink-0 border border-[var(--line)] px-1.5 text-steel">Esc</kbd>
        </div>
        <ul id={listId} role="listbox" aria-label="Results" className="max-h-[56vh] overflow-y-auto py-2">
          {!items && <li className="mono-sm px-4 py-3 text-steel">Loading index…</li>}
          {items && results.length === 0 && (
            <li className="mono-sm px-4 py-3 text-steel">
              No quick matches. Press Enter for full-text search on Explore.
            </li>
          )}
          {results.map((it, i) => (
            <li
              key={it.k + it.h + it.t}
              id={`cmdk-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                go(it);
              }}
              className={cls('flex cursor-pointer items-baseline justify-between gap-4 px-4 py-2', i === active && 'bg-ink-2')}
            >
              <span className="min-w-0">
                <span className="block truncate text-[15px]">{it.t}</span>
                {it.d && <span className="mono-sm block truncate text-steel">{it.d}</span>}
              </span>
              <span className="mono-sm shrink-0 text-steel">{it.k}</span>
            </li>
          ))}
        </ul>
        <p className="mono-sm flex flex-wrap justify-between gap-2 border-t border-[var(--line)] px-4 py-2 text-steel">
          <span>↑ ↓ move · Enter open · Esc close</span>
          <span>Ctrl K or / anywhere</span>
        </p>
      </div>
    </div>
  );
}
