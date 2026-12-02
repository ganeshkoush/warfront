import Link from 'next/link';
import { TECH } from '@/data/tech';
import { ERAS } from '@/data/history';
import { WORLD_COUNTRIES } from '@/data/world';
import { GAMES } from '@/components/games/catalog';

/** Line icons drawn to match the reticle cursor: thin strokes, square caps. */
function Icon({ kind }: { kind: 'globe' | 'library' | 'history' | 'sim' }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'square' as const };
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" className="text-signal">
      {kind === 'globe' && (
        <g {...common}>
          <circle cx="20" cy="20" r="14" />
          <ellipse cx="20" cy="20" rx="6" ry="14" />
          <path d="M6 20h28M9 12h22M9 28h22" />
        </g>
      )}
      {kind === 'library' && (
        <g {...common}>
          <path d="M6 26l10-4 6 2 12-6M16 22l-3 7M22 24l4 6" />
          <path d="M8 31h24" />
          <circle cx="29" cy="12" r="3" />
        </g>
      )}
      {kind === 'history' && (
        <g {...common}>
          <path d="M5 20h30" />
          <path d="M9 16v8M16 14v12M23 17v6M30 13v14" />
        </g>
      )}
      {kind === 'sim' && (
        <g {...common}>
          <circle cx="20" cy="20" r="13" />
          <circle cx="20" cy="20" r="6" />
          <path d="M20 4v6M20 30v6M4 20h6M30 20h6" />
        </g>
      )}
    </svg>
  );
}

/**
 * "Start here": the four ways into WARFRONT, with live counts, right under the hero — so a first-time
 * visitor can jump straight to what they came for instead of scrolling the whole story.
 */
export function StartHere() {
  const events = ERAS.reduce((n, e) => n + e.events.length, 0);
  const tiles = [
    { href: '/countries', icon: 'globe' as const, count: WORLD_COUNTRIES.length, unit: 'countries', title: 'The world atlas', text: 'Spending, forces and history for every country, on an interactive globe.', cta: 'Open the globe' },
    { href: '/technology', icon: 'library' as const, count: TECH.length, unit: 'machines and systems', title: 'Technology library', text: 'Aircraft, ships, land vehicles and defence systems, with specs and sources.', cta: 'Browse the library' },
    { href: '/history', icon: 'history' as const, count: events, unit: `events in ${ERAS.length} eras`, title: 'History of warfare', text: 'Three thousand years, from Kadesh to drones, with dates and sources.', cta: 'Read the timeline' },
    { href: '/challenges#simulations', icon: 'sim' as const, count: GAMES.length, unit: 'simulations', title: 'Play and learn', text: 'Radar, sonar, carrier landings, codebreaking: short games with clear briefings.', cta: 'Choose a simulation' },
  ];
  return (
    <section aria-labelledby="start-h" className="border-t border-[var(--line)] bg-ink-0 py-[clamp(48px,7vw,96px)]">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="start-h" className="mono text-steel">
            <span className="text-signal">Start here</span> · four ways in
          </h2>
          <a href="#intro" className="mono-sm link-u text-sand hover:text-paper">
            Or scroll for the full story ↓
          </a>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {tiles.map((t, i) => (
            <li key={t.href}>
              <Link href={t.href} className="start-tile group relative flex h-full flex-col overflow-hidden border border-[var(--line)] bg-ink-1/40 p-4 text-paper sm:p-6" data-cursor="card" data-cursor-label="Open">
                <span className="flex items-start justify-between">
                  <Icon kind={t.icon} />
                  <span className="mono-sm text-steel">0{i + 1}</span>
                </span>
                <span className="mt-4 flex flex-wrap items-baseline gap-x-2 sm:mt-6">
                  <span className="font-display text-[clamp(36px,4.4vw,64px)] leading-none tabular-nums">{t.count}</span>
                  <span className="mono-sm text-steel">{t.unit}</span>
                </span>
                <span className="mt-2 font-display text-[20px] leading-tight sm:mt-3 sm:text-[26px]">{t.title}</span>
                <span className="mt-2 hidden text-[15px] leading-relaxed text-sand sm:block">{t.text}</span>
                <span className="mono-sm mt-auto flex items-center gap-2 pt-4 text-paper sm:pt-6 opacity-75 transition-opacity group-hover:opacity-100">
                  {t.cta}
                  <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
