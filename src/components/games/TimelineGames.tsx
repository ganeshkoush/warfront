'use client';

/**
 * Two history games built from the WARFRONT timeline and library.
 *  order — drag five events into chronological order (or use the ↑ ↓ buttons).
 *  place — drop each technology card into the period when it first flew, sailed or entered service
 *          (drag it, or select it and then a period).
 * Cards snap into place with shared-layout animation (motion's layoutId).
 */
import { useMemo, useState } from 'react';
import { LayoutGroup, Reorder, motion } from 'motion/react';
import { mulberry32, shuffle } from './rng';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';

export interface TEvent {
  date: string;
  sort: number;
  title: string;
  era: string;
  text: string;
}
export interface TTech {
  slug: string;
  name: string;
  domain: string;
  year: number;
  milestone: string;
}

const PERIODS = [
  { label: 'Before 1945', test: (y: number) => y < 1945 },
  { label: '1945–69', test: (y: number) => y >= 1945 && y < 1970 },
  { label: '1970–89', test: (y: number) => y >= 1970 && y < 1990 },
  { label: '1990–2009', test: (y: number) => y >= 1990 && y < 2010 },
  { label: '2010 on', test: (y: number) => y >= 2010 },
];
const periodOf = (y: number) => PERIODS.findIndex((p) => p.test(y));

// ─────────────────────────────── Order the timeline ───────────────────────────────
export function OrderTimeline({ seed, daily, onExit, onAgain, events }: GameProps & { events: TEvent[] }) {
  const { play } = useExperience();
  const ROUNDS = 3;
  const rounds = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: ROUNDS }, () => {
      // One event from each of five different eras, so the order is never a tie.
      const eras = shuffle(r, [...new Set(events.map((e) => e.era))]).slice(0, 5);
      return shuffle(
        r,
        eras.map((era) => shuffle(r, events.filter((e) => e.era === era))[0]),
      );
    });
  }, [seed, events]);
  const [i, setI] = useState(0);
  const [items, setItems] = useState<TEvent[]>(rounds[0]);
  const [checked, setChecked] = useState(false);
  const [log, setLog] = useState<{ right: number; set: TEvent[] }[]>([]);
  const sorted = [...items].sort((a, b) => a.sort - b.sort);

  const move = (k: number, d: -1 | 1) => {
    const j = k + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[k], next[j]] = [next[j], next[k]];
    setItems(next);
  };
  const check = () => {
    const right = items.filter((e, k) => e === sorted[k]).length;
    setChecked(true);
    setLog((l) => [...l, { right, set: sorted }]);
    play(right === items.length ? 'correct' : 'wrong');
  };
  const next = () => {
    const n = i + 1;
    setI(n);
    setChecked(false);
    if (rounds[n]) setItems(rounds[n]);
  };

  if (i >= ROUNDS) {
    const reviews: Review[] = log.map((l, k) => ({ label: `Round ${k + 1}: ${l.right} of 5 in the right place`, ok: l.right === 5, explain: l.set.map((e) => `${e.date} — ${e.title}`).join(' · '), link: { href: '/history', label: 'Open the history timeline' } }));
    return (
      <GameShell n="05" title="Order the Timeline" onExit={onExit}>
        <Result id="order" daily={daily} score={log.reduce((s, l) => s + l.right, 0)} of={ROUNDS * 5} reviews={reviews} onAgain={onAgain} onExit={onExit} />
      </GameShell>
    );
  }

  return (
    <GameShell n="05" title="Order the Timeline" status={`Round ${i + 1} / ${ROUNDS}`} onExit={onExit}>
      <p className="text-[15px] text-sand">Drag the events from earliest (top) to latest (bottom), or use the arrows.</p>
      <Reorder.Group axis="y" values={items} onReorder={checked ? () => {} : setItems} className="mt-4 space-y-2">
        {items.map((e, k) => {
          const ok = checked && e === sorted[k];
          return (
            <Reorder.Item key={e.title} value={e} dragListener={!checked} className={cls('flex cursor-grab items-center gap-3 border bg-ink-1 px-3 py-2.5 active:cursor-grabbing', checked ? (ok ? 'border-[#8fbf7a]' : 'border-signal') : 'border-[var(--line)]')} whileDrag={{ scale: 1.02, boxShadow: '0 12px 30px rgba(0,0,0,.5)' }}>
              <span className="mono-sm w-5 text-steel">{k + 1}</span>
              <span className="flex-1">
                <span className="block text-[15px] text-paper">{e.title}</span>
                <span className="mono-sm text-steel">{checked ? `${e.date} · ${e.era}` : e.era}</span>
              </span>
              {!checked && (
                <span className="flex flex-col">
                  <button type="button" onClick={() => move(k, -1)} className="px-2 text-steel hover:text-paper" aria-label={`Move ${e.title} earlier`}>
                    ↑
                  </button>
                  <button type="button" onClick={() => move(k, 1)} className="px-2 text-steel hover:text-paper" aria-label={`Move ${e.title} later`}>
                    ↓
                  </button>
                </span>
              )}
            </Reorder.Item>
          );
        })}
      </Reorder.Group>
      {!checked ? (
        <button type="button" onClick={check} className="btn mt-5 text-paper">
          Check order
        </button>
      ) : (
        <div className="mt-5" aria-live="polite">
          <p className="text-[15px] text-paper">{log[log.length - 1].right} of 5 in the right place.</p>
          <p className="mt-1 text-[14px] text-sand">Correct order: {sorted.map((e) => `${e.date} ${e.title}`).join(' → ')}</p>
          <button type="button" onClick={next} className="btn mt-3 text-paper" autoFocus>
            {i + 1 < ROUNDS ? 'Next round →' : 'See results →'}
          </button>
        </div>
      )}
    </GameShell>
  );
}

/** A draggable technology card. Rendered in the hand or inside a period; layoutId animates the move. */
function Card({ c, period, checked, selected, onSelect, onDrop }: { c: TTech; period: number | undefined; checked: boolean; selected: boolean; onSelect: () => void; onDrop: (x: number, y: number) => void }) {
  const ok = checked && period === periodOf(c.year);
  return (
    <motion.button
      layoutId={c.slug}
      type="button"
      drag={!checked}
      dragSnapToOrigin
      // info.point is in page coordinates; elementsFromPoint wants viewport coordinates.
      onDragEnd={(_, info) => onDrop(info.point.x - window.scrollX, info.point.y - window.scrollY)}
      onClick={() => !checked && onSelect()}
      aria-pressed={selected}
      whileDrag={{ scale: 1.05, zIndex: 20 }}
      className={cls('relative w-full touch-none border bg-ink-1 px-3 py-2 text-left text-[14px]', checked ? (ok ? 'border-[#8fbf7a]' : 'border-signal') : selected ? 'border-signal' : 'border-[var(--line)]')}
    >
      {c.name}
      {checked && <span className="mono-sm block text-steel">{c.milestone}</span>}
    </motion.button>
  );
}

// ─────────────────────────────── Place it in time ───────────────────────────────
export function PlaceInTime({ seed, daily, onExit, onAgain, tech }: GameProps & { tech: TTech[] }) {
  const { play } = useExperience();
  const ROUNDS = 2;
  const N = 6;
  const rounds = useMemo(() => {
    const r = mulberry32(seed);
    // Spread across periods: up to two per period, shuffled.
    return Array.from({ length: ROUNDS }, () => {
      const byP = PERIODS.map((_, p) => shuffle(r, tech.filter((t) => periodOf(t.year) === p)));
      return shuffle(r, byP.flatMap((list) => list.slice(0, 2))).slice(0, N);
    });
  }, [seed, tech]);
  const [i, setI] = useState(0);
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [log, setLog] = useState<{ right: number; cards: TTech[]; placed: Record<string, number> }[]>([]);
  const cards = rounds[i] ?? [];
  const hand = cards.filter((c) => placed[c.slug] === undefined);

  const put = (slug: string, p: number) => {
    if (checked) return;
    setPlaced((m) => ({ ...m, [slug]: p }));
    setSel(null);
    play('tick');
  };
  // Drag: find the period slot under the pointer when the card is released.
  const onDrop = (slug: string, x: number, y: number) => {
    const el = document.elementsFromPoint(x, y).find((n) => (n as HTMLElement).dataset?.slot !== undefined) as HTMLElement | undefined;
    if (el) put(slug, Number(el.dataset.slot));
  };
  const check = () => {
    const right = cards.filter((c) => placed[c.slug] === periodOf(c.year)).length;
    setChecked(true);
    setLog((l) => [...l, { right, cards, placed }]);
    play(right === cards.length ? 'correct' : 'wrong');
  };
  const next = () => {
    setI((n) => n + 1);
    setPlaced({});
    setChecked(false);
  };

  if (i >= ROUNDS) {
    const reviews: Review[] = log.flatMap((l) =>
      l.cards.map((c) => ({
        label: `${c.name}: ${PERIODS[periodOf(c.year)].label}${l.placed[c.slug] !== periodOf(c.year) ? ` (you said ${PERIODS[l.placed[c.slug]]?.label ?? '—'})` : ''}`,
        ok: l.placed[c.slug] === periodOf(c.year),
        explain: `${c.milestone}.`,
        link: { href: `/technology/${c.domain}/${c.slug}`, label: `Open ${c.name}` },
      })),
    );
    return (
      <GameShell n="06" title="Place it in Time" onExit={onExit}>
        <Result id="place" daily={daily} score={log.reduce((s, l) => s + l.right, 0)} of={ROUNDS * N} reviews={reviews} onAgain={onAgain} onExit={onExit} />
      </GameShell>
    );
  }

  return (
    <GameShell n="06" title="Place it in Time" status={`Round ${i + 1} / ${ROUNDS} · ${Object.keys(placed).length} / ${N} placed`} onExit={onExit}>
      <p className="text-[15px] text-sand">Drag each card to the period of its first flight, launch or entry into service — or select a card, then a period.</p>
      <LayoutGroup>
        <div className="mt-4 grid min-h-[52px] gap-2 sm:grid-cols-3">
          {hand.map((c) => (
            <Card key={c.slug} c={c} period={placed[c.slug]} checked={checked} selected={sel === c.slug} onSelect={() => setSel(sel === c.slug ? null : c.slug)} onDrop={(x, y) => onDrop(c.slug, x, y)} />
          ))}
        </div>
        <div className="mt-6 grid gap-2 md:grid-cols-5">
          {PERIODS.map((p, k) => (
            <div
              key={p.label}
              data-slot={k}
              role="button"
              tabIndex={0}
              aria-label={`Place ${sel ? cards.find((c) => c.slug === sel)?.name : 'the selected card'} in ${p.label}`}
              onClick={() => sel && put(sel, k)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && sel && put(sel, k)}
              className={cls('min-h-[180px] border border-dashed p-2 transition-colors', sel ? 'border-signal/70 bg-signal/5' : 'border-[var(--line)]')}
            >
              <p data-slot={k} className="mono-sm mb-2 text-steel">
                {p.label}
              </p>
              <div className="space-y-2">
                {cards
                  .filter((c) => placed[c.slug] === k)
                  .map((c) => (
                    <Card key={c.slug} c={c} period={placed[c.slug]} checked={checked} selected={sel === c.slug} onSelect={() => setSel(sel === c.slug ? null : c.slug)} onDrop={(x, y) => onDrop(c.slug, x, y)} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </LayoutGroup>
      {!checked ? (
        <button type="button" disabled={hand.length > 0} onClick={check} className="btn mt-5 text-paper disabled:opacity-40">
          Check
        </button>
      ) : (
        <div className="mt-5" aria-live="polite">
          <p className="text-[15px] text-paper">{log[log.length - 1].right} of {N} correct.</p>
          <button type="button" onClick={next} className="btn mt-3 text-paper" autoFocus>
            {i + 1 < ROUNDS ? 'Next round →' : 'See results →'}
          </button>
        </div>
      )}
    </GameShell>
  );
}
