import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { GlobeFromParams } from '@/components/globe/GlobeFromParams';
import { Globe } from '@/components/globe/Globe';
import { globeCountries } from '@/data/globe';
import { REGIONS, byRegion, availability, flagSrc, WORLD_META, WORLD_COUNTRIES } from '@/data/world';
import { ChapterLaunch } from '@/components/experience/ChapterLaunch';
import { cls } from '@/lib/format';

export const metadata: Metadata = {
  alternates: { canonical: '/countries' },
  title: 'World Military Atlas: Armed Forces of All 197 Countries',
  description: 'An interactive globe and directory of all 197 countries covered by WARFRONT, with sourced defence statistics and clear data-availability states.',
};

export default function CountriesPage() {
  const countries = globeCountries();
  const counts = { profile: 0, statistics: 0, limited: 0 } as Record<string, number>;
  WORLD_COUNTRIES.forEach((c) => counts[availability(c.iso3)]++);

  return (
    <>
      <header className="relative overflow-hidden bg-ink-0">
        <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
        <div className="wrap relative grid gap-8 pb-10 pt-[calc(var(--nav-h)+56px)] lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mono text-signal">Chapter 08 — The world</p>
            <h1 className="display mt-4 text-[clamp(60px,10vw,180px)]">
              World<br />
              <span className="display-italic text-sand">explorer</span>
            </h1>
          </div>
          <div className="lg:col-span-5">
            <p className="lede text-paper/90">
              {WORLD_COUNTRIES.length} countries, every continent, equal weight. Turn the globe, open any country, and see exactly how much public data
              exists for it.
            </p>
            <ul className="mono-sm mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sand">
              <li><span className="tabular-nums text-paper">{counts.profile}</span> with statistics + editorial profile</li>
              <li><span className="tabular-nums text-paper">{counts.statistics}</span> with statistics only</li>
              <li><span className="tabular-nums text-paper">{counts.limited}</span> with limited public data</li>
            </ul>
          </div>
        </div>
      </header>

      <section className="bg-ink-0 pb-[clamp(64px,8vw,120px)]" aria-label="Interactive globe">
        <div className="wrap">
          <Suspense fallback={<Globe countries={countries} />}>
            <GlobeFromParams countries={countries} />
          </Suspense>
        </div>
      </section>

      <section className="paper py-[clamp(64px,9vw,140px)]" aria-labelledby="dir-h">
        <div className="wrap">
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--line-dark)] pb-8 md:flex-row md:items-end">
            <div>
              <p className="mono text-[#5b5f57]">Directory</p>
              <h2 id="dir-h" className="display mt-3 text-[clamp(48px,7vw,120px)]">Every country</h2>
            </div>
            <ul className="mono-sm flex flex-wrap gap-5 text-[#4a4e47]">
              <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 bg-[#56674a]" /> Statistics + profile</li>
              <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 bg-[#9aa48a]" /> Statistics only</li>
              <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 border border-[#8b8e86]" /> Limited public data</li>
            </ul>
          </div>
          <nav aria-label="Jump to region" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
            {REGIONS.map((r) => (
              <a key={r} href={`#r-${r.replace(/\s/g, '-').toLowerCase()}`} className="chip">{r}</a>
            ))}
          </nav>
          <div className="mt-10 grid gap-x-12 gap-y-14 md:grid-cols-2 xl:grid-cols-3">
            {REGIONS.map((r) => {
              const list = byRegion(r);
              return (
                <section key={r} id={`r-${r.replace(/\s/g, '-').toLowerCase()}`} aria-labelledby={`h-${r}`}>
                  <h3 id={`h-${r}`} className="flex items-baseline justify-between border-b border-[var(--line-dark)] pb-2">
                    <span className="font-display text-[34px] leading-none">{r}</span>
                    <span className="mono-sm text-[#5b5f57]">{list.length}</span>
                  </h3>
                  <ul className="mt-2">
                    {list.map((c) => {
                      const a = availability(c.iso3);
                      return (
                        <li key={c.iso3}>
                          <Link href={`/countries/${c.slug}`} className="group flex items-center gap-3 border-b border-[var(--line-dark)] py-2 text-[15px]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={flagSrc(c.iso2)} alt="" width={20} height={15} loading="lazy" className="h-[13px] w-[18px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,.12)]" />
                            <span className="text-ink-1 group-hover:text-[var(--alert)]">{c.name}</span>
                            <span
                              className={cls('ml-auto h-2 w-2 shrink-0', a === 'profile' ? 'bg-[#56674a]' : a === 'statistics' ? 'bg-[#9aa48a]' : 'border border-[#8b8e86]')}
                              title={a === 'profile' ? 'Statistics + profile' : a === 'statistics' ? 'Statistics only' : 'Limited public data'}
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
          <p className="mono-sm mt-12 max-w-3xl leading-relaxed text-[#5b5f57]">
            Country list: {WORLD_META.dataset} ({WORLD_META.license}) — all UN member states, the Holy See and Palestine (UN observer states), Kosovo and
            Taiwan. Inclusion does not imply any position on status. Flags: {WORLD_META.flags}. Regions follow the UN geoscheme, with Western Asia and
            Iran grouped as the Middle East.
          </p>
        </div>
      </section>

      <ChapterLaunch href="/compare" variant="map" index="09" title="Compare" teaser="Put two or more countries side by side — every metric separately, with its year and source, and no invented overall ranking." />
    </>
  );
}
