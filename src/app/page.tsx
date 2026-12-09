import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Hero } from '@/components/home/Hero';
import { StartHere } from '@/components/home/StartHere';
import { Manifesto } from '@/components/home/Manifesto';
import { EraFilmstrip } from '@/components/home/EraFilmstrip';
import { Figures, type BarItem, type FigureItem } from '@/components/home/Figures';
import { NavalReveal } from '@/components/home/NavalReveal';
import { Closing } from '@/components/home/Closing';
import { AircraftExplorer } from '@/components/tech/AircraftExplorer';
import { NavalExplorer } from '@/components/tech/NavalExplorer';
import { LandEvolution } from '@/components/tech/LandEvolution';
import { SystemsIndex } from '@/components/tech/SystemsIndex';
import { RadarDiagram } from '@/components/tech/RadarDiagram';
import { WorldMap } from '@/components/map/WorldMap';
import { WhenNear } from '@/components/ui/WhenNear';
import { ArticleCard } from '@/components/articles/ArticleCard';
import { Reveal } from '@/components/ui/Reveal';
import { techByDomain } from '@/data/tech';
import { domainById } from '@/data/domains';
import { ARTICLES } from '@/data/articles';
import { WORLD, rankedBySpend, SIPRI_ESTIMATE } from '@/data/countries';
import { usdShort } from '@/lib/format';
import { ChapterLaunch } from '@/components/experience/ChapterLaunch';
import { ChapterRail } from '@/components/experience/ChapterRail';
import { TECH } from '@/data/tech';
import { atlasCountries, regionalLeaders, atlasSources } from '@/data/atlas';
import { GlobeTour } from '@/components/globe3d/GlobeTour';
import { AirShowpiece } from '@/components/showpieces/AirShowpiece';
import { airShowcase, navalLineup, tankShowcase } from '@/data/showpieces';
import { NavalScale } from '@/components/showpieces/NavalScale';
import { TankCutaway } from '@/components/showpieces/TankCutaway';
import { INDICATOR_META, INDICATOR_RANGE, worldSeries, countrySeries, type IndicatorKey } from '@/data/indicators';
import type { TrendSource } from '@/components/home/SpendTrend';
import { JsonLd, websiteLd } from '@/lib/jsonld';
import { cardEntry } from '@/lib/tech-card';

/** Source line for an indicator: compiler via the World Bank, licence, update date. */
function sourceOf(k: IndicatorKey): TrendSource {
  const m = INDICATOR_META[k];
  const org = m.organization.match(/\(([A-Z]+)\)/)?.[1] ?? m.organization.split(',')[0];
  return { label: `${org} via World Bank WDI`, url: m.url, licence: m.licence.name, licenceUrl: m.licence.url, updated: m.lastUpdated };
}

const RAIL = [
  { id: 'intro', n: '00', label: 'Prologue' },
  { id: 'eras', n: '01', label: 'History' },
  { id: 'figures', n: '02', label: 'The figures' },
  { id: 'air', n: '03', label: 'Air' },
  { id: 'naval', n: '04', label: 'Naval' },
  { id: 'land', n: '05', label: 'Land' },
  { id: 'systems', n: '06', label: 'Technology' },
  { id: 'global', n: '07', label: 'The world' },
];

const LAND_MILESTONES = ['mark-i-tank', 'm113', 'bmp-1', 'leopard-2', 'm1-abrams', 'hemtt', 'boxer', 'k2-black-panther'];

function SectionHead({ index, label, id }: { index: string; label: string; id: string }) {
  const d = domainById(id)!;
  return (
    <div className="wrap grid gap-8 pb-10 pt-[clamp(80px,12vw,160px)] md:grid-cols-12">
      <div className="md:col-span-5">
        <p className="mono text-steel" data-scramble>{`§ ${index} — ${label}`}</p>
        <h2 className="display mt-4 text-[clamp(64px,10vw,180px)]">{d.title.split(' ')[0]}<br /><span className="display-italic text-sand">{d.title.split(' ').slice(1).join(' ')}</span></h2>
      </div>
      <Reveal className="md:col-span-6 md:col-start-7 md:self-end">
        <p className="mono-sm text-signal">{d.kicker}</p>
        <p className="lede mt-4 text-paper/90">{d.intro}</p>
        <Link href={`/technology/${d.id}`} className="mono-sm link-u mt-6 inline-block text-sand hover:text-paper">The full {d.title.toLowerCase()} chapter →</Link>
      </Reveal>
    </div>
  );
}

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function Home() {
  const ranked = rankedBySpend();
  const atlas = atlasCountries();
  const year = WORLD.spendUsd.y;
  const total = WORLD.spendUsd.v;
  const usa = ranked.find((r) => r.iso3 === 'USA')!;
  const top5 = ranked.slice(0, 5).reduce((s, c) => s + c.spendUsd!.value, 0);

  const usdSrc = sourceOf('spendUsd');
  const lic = usdSrc.licence;
  const [y0, v0] = WORLD.trend[0];
  const figures: FigureItem[] = [
    { value: Math.round((total / 1e6 / v0 - 1) * 100), prefix: '+', suffix: '%', label: `Change in world spending since ${y0}`, note: `${y0}–${year} · nominal US$ · SIPRI via World Bank · ${lic}` },
    { value: WORLD.spendGdp.v, decimals: 1, suffix: '%', label: 'Share of world GDP', note: `${WORLD.spendGdp.y} · SIPRI via World Bank · ${lic}` },
    { value: Math.round((top5 / total) * 100), suffix: '%', label: 'Spent by the five largest spenders', note: `${year} · WARFRONT calculation from SIPRI data · ${lic}` },
    { value: WORLD.personnel.v / 1e6, decimals: 1, suffix: ' m', label: 'Armed forces personnel worldwide', note: `${WORLD.personnel.y} · IISS via World Bank · ${lic}`, estimate: true },
  ];
  const bars: BarItem[] = ranked.slice(0, 10).map((c) => ({
    iso3: c.iso3,
    name: c.name,
    value: c.spendUsd!.value,
    label: usdShort(c.spendUsd!.value),
    share: (c.spendUsd!.value / total) * 100,
    estimate: SIPRI_ESTIMATE.has(c.iso3),
  }));
  // Long-run series for the trend chart: the world plus the ten largest spenders (the reader picks up to three).
  const trend = {
    world: { usd: worldSeries('spendUsd'), gdp: worldSeries('spendGdp') },
    countries: ranked.slice(0, 10).map((c) => ({ iso3: c.iso3, name: c.name, usd: countrySeries(c.iso3, 'spendUsd'), gdp: countrySeries(c.iso3, 'spendGdp') })),
    range: INDICATOR_RANGE,
    sources: { usd: usdSrc, gdp: sourceOf('spendGdp') },
  };

  const [lead, second, third, ...rest] = ARTICLES;
  const airCountries = new Set(TECH.filter((t) => t.domain === 'air').flatMap((t) => t.country.split(/\s*\/\s*/))).size;

  return (
    <>
      <JsonLd data={websiteLd()} />
      {/* Each chapter below the hero sits in its own Suspense boundary. React then hydrates and runs
          effects chapter by chapter (selective hydration) instead of in one long task, which keeps
          the page responsive while dozens of scroll scenes are set up. */}
      <ChapterRail chapters={RAIL} />
      <Hero />
      <StartHere />
      <Suspense fallback={null}>
        <Manifesto />
        <ChapterLaunch compact href="#eras" variant="reel" index="01" title="History" teaser="Three thousand years of military history across every continent — dated facts, kept apart from interpretation." />
      </Suspense>
      <Suspense fallback={null}>
        <EraFilmstrip />
      </Suspense>
      <Suspense fallback={null}>
        <div id="figures">
          <Figures figures={figures} bars={bars} year={year} worldTotal={total} barSource={usdSrc} trend={trend} />
        </div>
        <ChapterLaunch compact href="#air" variant="flyby" index="03" title="Air power" teaser={`Fighters, transports, helicopters and drones from ${airCountries} countries of origin.`} />
      </Suspense>

      <Suspense fallback={null}>
        {/* AIR */}
        <section id="air" aria-label="Air power" className="bg-ink-0">
          <SectionHead index="03" label="Air power" id="air" />
          <AirShowpiece fighters={airShowcase()} />
          <AircraftExplorer items={techByDomain('air').map((t) => cardEntry(t))} />
          <div className="wrap pb-10">
            <p className="mono-sm text-steel">
              Aircraft from {airCountries} countries of origin. For scale: the United States accounted for about {Math.round((usa.spendUsd!.value / total) * 100)}% of world military expenditure in {year} (SIPRI), so many widely used types are American — but most of the world’s air forces fly a mix from several suppliers.
            </p>
          </div>
        </section>

        <ChapterLaunch compact href="#naval" variant="wave" index="04" title="Naval power" teaser="Carriers, destroyers, frigates and submarines — from Mumbai and Ulsan to Itaguaí and Shanghai." />
      </Suspense>

      <Suspense fallback={null}>
        {/* NAVAL */}
        <section id="naval" aria-label="Naval power" className="bg-ink-0">
          <NavalReveal />
          <NavalScale ships={navalLineup()} />
          <div className="pt-16">
            <div className="wrap mb-6 flex items-end justify-between gap-6">
              <h3 className="font-display text-[clamp(32px,3.4vw,56px)] leading-none">The ship register</h3>
              <Link href="/technology/naval" className="mono-sm link-u text-sand hover:text-paper">Naval chapter →</Link>
            </div>
            <NavalExplorer items={techByDomain('naval').map((t) => cardEntry(t))} />
          </div>
        </section>

        <ChapterLaunch compact href="#land" variant="armour" index="05" title="Land systems" teaser="A century of armour, from the first tanks of 1916 to today’s tracked and wheeled vehicles." />
      </Suspense>

      <Suspense fallback={null}>
        {/* LAND */}
        <section id="land" aria-label="Land systems" className="bg-[#0e120d]">
          <SectionHead index="05" label="Land systems" id="land" />
          <TankCutaway tanks={tankShowcase()} />
          <LandEvolution items={techByDomain('land').filter((t) => LAND_MILESTONES.includes(t.slug)).map((t) => cardEntry(t, 6))} />
          <div className="wrap pb-20 pt-10">
            <Link href="/technology/land" className="btn">All {techByDomain('land').length} land systems — the full chapter →</Link>
          </div>
        </section>

        <ChapterLaunch compact href="#systems" variant="orbit" index="06" title="Defence technology" teaser="Radar, satellites, communications and cyberspace — explained at a conceptual level." />
      </Suspense>

      <Suspense fallback={null}>
        {/* SYSTEMS */}
        <section id="systems" aria-labelledby="systems-h" className="bg-ink-1 py-[clamp(80px,12vw,160px)]">
          <div className="wrap grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-[calc(var(--nav-h)+32px)]">
                <p className="mono text-steel" data-scramble>§ 06 — Defence technology</p>
                <h2 id="systems-h" className="display mt-4 text-[clamp(56px,7vw,124px)]">
                  The invisible<br /><span className="display-italic text-sand">battlefield</span>
                </h2>
                <RadarDiagram className="mt-10 max-w-md" />
              </div>
            </div>
            <div className="lg:col-span-7">
              <p className="lede max-w-2xl text-paper/90">{domainById('systems')!.intro}</p>
              <div className="mt-12">
                <SystemsIndex items={techByDomain('systems').map((t) => cardEntry(t))} />
              </div>
              <Link href="/technology/systems" className="btn mt-10">Defence technology chapter →</Link>
            </div>
          </div>
        </section>

        <ChapterLaunch compact href="#global" variant="map" index="07" title="The world, measured" teaser="Sourced figures for every country that publishes them, with clear gaps where none exist." />
      </Suspense>

      <Suspense fallback={null}>
        {/* GLOBAL */}
        <div id="global" className="border-t border-[var(--line)]">
          <GlobeTour countries={atlas} leaders={regionalLeaders(atlas)} sources={atlasSources()} />
          <section aria-labelledby="global-map-h" className="bg-ink-0 pb-[clamp(80px,12vw,160px)] pt-[clamp(48px,6vw,80px)]">
            <div className="wrap">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
                <h3 id="global-map-h" className="font-display text-[clamp(32px,3.4vw,56px)] leading-none">
                  Every country, <span className="display-italic text-sand">ranked</span>
                </h3>
                <Link href="/global-defence" className="mono-sm link-u text-paper">
                  Full map, rankings and methodology →
                </Link>
              </div>
              {/* Heavy and interactive, and last on the page: mounted only as it approaches. */}
              <WhenNear minHeight={700} label="Loading the map…">
                <WorldMap compactMode />
              </WhenNear>
            </div>
          </section>
        </div>

        <ChapterLaunch href="/countries" variant="rocket" index="08" title="World explorer" prompt="Ready to explore the next frontier?" teaser="Turn the globe, open any of 197 countries and follow its story — then compare, test yourself and build your field log." />
      </Suspense>

      <Suspense fallback={null}>
        {/* ARTICLES */}
        <section className="paper py-[clamp(80px,12vw,160px)]" aria-labelledby="articles-h">
          <div className="wrap">
            <div className="mb-14 flex flex-col justify-between gap-6 border-b border-[var(--line-dark)] pb-8 md:flex-row md:items-end">
              <div>
                <p className="mono text-[#5b5f57]" data-scramble>§ 09 — Explainers</p>
                <h2 id="articles-h" className="display mt-4 text-[clamp(56px,8vw,140px)]">The briefing</h2>
              </div>
              <p className="max-w-sm text-[15px] text-[#3e423b]">
                Long-form explainers compiled from public sources and cited in full. Analysis is marked as such. No news, no live intelligence.
              </p>
            </div>
            <div className="grid gap-12 lg:grid-cols-12">
              <ArticleCard a={lead} size="lg" className="lg:col-span-7" />
              <div className="grid gap-12 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                <ArticleCard a={second} />
                <ArticleCard a={third} />
              </div>
            </div>
            <div className="mt-16 grid gap-x-12 md:grid-cols-2">
              {rest.slice(0, 4).map((a) => (
                <ArticleCard key={a.slug} a={a} size="row" />
              ))}
            </div>
            <Link href="/articles" className="btn mt-12 text-ink-1">All explainers →</Link>
          </div>
        </section>

        <Closing />
      </Suspense>
    </>
  );
}
