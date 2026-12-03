'use client';

import Link from 'next/link';
import { useState } from 'react';
import { GAMES as SIMS } from '@/components/games/catalog';
import { SUPABASE_ENABLED, useAccount } from '@/lib/supabase/client';
import { useExperience } from '@/lib/experience/Experience';
import { BADGES } from '@/lib/experience/progress';
import { cls } from '@/lib/format';

export interface LogCountry { iso3: string; iso2: string; slug: string; name: string; region: string }
export interface LogTech { key: string; name: string; domain: string; category: string }
export interface LogEra { id: string; name: string; index: string }

const REGIONS = ['Asia', 'Europe', 'Middle East', 'Africa', 'North America', 'South America', 'Oceania'];
const QUIZ_NAMES: Record<string, string> = {
  silhouette: 'Identify the silhouette',
  origin: 'Country of origin',
  era: 'Place it in time',
  chronology: 'Order the timeline',
  region: 'Where in the world?',
};
/** Quick quizzes and simulations, with where each one is played. Daily-challenge keys are not counted. */
const CHALLENGES: { id: string; name: string; href: string }[] = [
  ...Object.entries(QUIZ_NAMES).map(([id, name]) => ({ id, name, href: '/challenges' })),
  ...SIMS.map((g) => ({ id: g.id, name: g.title, href: `/challenges?play=${g.id}#simulations` })),
];

function Ring({ value, label, detail }: { value: number; label: string; detail: string }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-5">
      <svg width="124" height="124" viewBox="0 0 124 124" aria-hidden="true" className="-rotate-90">
        <circle cx="62" cy="62" r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
        <circle cx="62" cy="62" r={r} fill="none" stroke="var(--signal)" strokeWidth="3" strokeDasharray={c} strokeDashoffset={c * (1 - value)} className="transition-[stroke-dashoffset] duration-1000" />
      </svg>
      <div>
        <p className="display text-[52px] leading-none">{Math.round(value * 100)}%</p>
        <p className="mono-sm mt-2 text-paper">{label}</p>
        <p className="mono-sm text-steel">{detail}</p>
      </div>
    </div>
  );
}

export function FieldLog({ countries, tech, eras }: { countries: LogCountry[]; tech: LogTech[]; eras: LogEra[] }) {
  const { progress, resetProgress } = useExperience();
  const { user, loading } = useAccount();
  const [confirm, setConfirm] = useState(false);
  const seenC = new Set(progress.countries);
  const seenT = new Set(progress.tech);
  const seenE = new Set(progress.eras);
  const done = CHALLENGES.filter((g) => progress.games[g.id] !== undefined).length;

  return (
    <div className="space-y-20">
      {SUPABASE_ENABLED && !loading && !user && (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2 border-l-2 border-signal pl-4 text-[15px] text-sand">
          This log lives in this browser only.
          <Link href="/sign-in" className="mono-sm link-u text-paper hover:text-signal">
            Sign in to keep it on every device →
          </Link>
        </p>
      )}
      <section aria-label="Overall progress" className="grid gap-10 sm:grid-cols-2 xl:grid-cols-4">
        <Ring value={seenC.size / countries.length} label="Countries" detail={`${seenC.size} of ${countries.length} profiles opened`} />
        <Ring value={seenT.size / tech.length} label="Technology" detail={`${seenT.size} of ${tech.length} entries opened`} />
        <Ring value={seenE.size / eras.length} label="History" detail={`${seenE.size} of ${eras.length} eras viewed`} />
        <Ring value={done / CHALLENGES.length} label="Challenges" detail={`${done} of ${CHALLENGES.length} quizzes and simulations`} />
      </section>

      <section aria-labelledby="badges-h">
        <h2 id="badges-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none">Badges</h2>
        <p className="mono-sm mt-2 text-steel">{progress.badges.length} of {BADGES.length} earned · badges never lock any content</p>
        <ul className="mt-6 grid gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
          {BADGES.map((b) => {
            const got = progress.badges.includes(b.id);
            return (
              <li key={b.id} className={cls('flex items-start gap-4 bg-ink-0 p-5', !got && 'opacity-55')}>
                <svg width="34" height="34" viewBox="0 0 30 30" className="shrink-0" aria-hidden="true">
                  <path d="M15 1l12 6v8c0 7-5 12-12 14C8 27 3 22 3 15V7z" fill={got ? 'rgba(208,86,74,.18)' : 'none'} stroke={got ? 'var(--signal)' : 'var(--steel)'} />
                  {got && <path d="M9 15l4 4 8-8" fill="none" stroke="var(--signal)" strokeWidth="1.6" />}
                </svg>
                <div>
                  <p className="mono text-paper">{b.title}</p>
                  <p className="mt-1 text-[13px] leading-snug text-sand">{b.detail}</p>
                  <p className="mono-sm mt-2 text-steel">{got ? 'Earned' : 'Not yet'}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="atlas-h">
        <h2 id="atlas-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none">Discovered countries</h2>
        <div className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-4">
          {REGIONS.map((r) => {
            const list = countries.filter((c) => c.region === r);
            const found = list.filter((c) => seenC.has(c.iso3));
            return (
              <div key={r}>
                <p className="flex justify-between border-b border-[var(--line)] pb-2">
                  <span className="mono text-paper">{r}</span>
                  <span className="mono-sm text-steel">{found.length}/{list.length}</span>
                </p>
                <div className="mt-2 h-[3px] bg-[var(--line)]">
                  <div className="h-full bg-signal" style={{ width: `${(found.length / list.length) * 100}%` }} />
                </div>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {found.length ? (
                    found.map((c) => (
                      <li key={c.iso3}>
                        <Link href={`/countries/${c.slug}`} className="chip inline-flex items-center gap-1.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/flags/${c.iso2}.svg`} alt="" width={16} height={12} loading="lazy" className="h-[10px] w-[14px] object-cover" />
                          {c.name}
                        </Link>
                      </li>
                    ))
                  ) : (
                    <li className="mono-sm text-steel">None yet — <Link href="/countries" className="link-u text-sand">open the globe</Link></li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-12 lg:grid-cols-2" aria-label="Technology and history">
        <div>
          <h2 className="font-display text-[clamp(32px,3vw,52px)] leading-none">Technology collection</h2>
          {seenT.size ? (
            <ul className="mt-6 grid gap-x-6 sm:grid-cols-2">
              {tech.filter((t) => seenT.has(t.key)).map((t) => (
                <li key={t.key} className="border-b border-[var(--line)] py-2">
                  <Link href={`/technology/${t.key}`} className="link-u text-[15px] text-sand hover:text-paper">{t.name}</Link>
                  <span className="mono-sm ml-2 text-steel">{t.category}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[15px] text-steel">Nothing collected yet. <Link href="/technology" className="link-u text-sand">Browse the library</Link>.</p>
          )}
        </div>
        <div>
          <h2 className="font-display text-[clamp(32px,3vw,52px)] leading-none">Historical milestones</h2>
          <ol className="mt-6">
            {eras.map((e) => (
              <li key={e.id} className="flex items-center gap-4 border-b border-[var(--line)] py-2.5">
                <span className={cls('mono-sm grid h-7 w-7 place-items-center border', seenE.has(e.id) ? 'border-signal text-signal' : 'border-[var(--line)] text-steel')}>{e.index}</span>
                <Link href={`/history#${e.id}`} className={cls('link-u text-[15px]', seenE.has(e.id) ? 'text-paper' : 'text-steel')}>{e.name}</Link>
                <span className="mono-sm ml-auto text-steel">{seenE.has(e.id) ? 'Viewed' : '—'}</span>
              </li>
            ))}
          </ol>
          <h3 className="mono mt-10 text-steel">Challenge results</h3>
          <ul className="mt-3">
            {CHALLENGES.map((g) => (
              <li key={g.id} className="flex justify-between gap-4 border-b border-[var(--line)] py-2.5 text-[15px]">
                <Link href={g.href} className="link-u text-sand hover:text-paper">{g.name}</Link>
                <span className="mono-sm shrink-0 text-paper">{progress.games[g.id] !== undefined ? `Best ${Math.round(progress.games[g.id] * 100)}%` : '—'}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-[var(--line)] pt-8">
        <p className="mono-sm max-w-xl leading-relaxed text-steel">
          Your field log is stored only in this browser (localStorage). It is never sent anywhere, and clearing your browser data removes it.
        </p>
        {confirm ? (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span className="text-[15px] text-sand">Erase all progress and badges?</span>
            <button type="button" className="btn border-[var(--alert)] text-signal" onClick={() => (resetProgress(), setConfirm(false))}>Yes, erase</button>
            <button type="button" className="mono-sm link-u text-sand" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        ) : (
          <button type="button" className="mono-sm link-u mt-4 text-sand hover:text-paper" onClick={() => setConfirm(true)}>Reset field log…</button>
        )}
      </section>
    </div>
  );
}
