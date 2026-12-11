import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CompareClient, type CompareCountry } from '@/components/compare/CompareClient';
import { globeCountries } from '@/data/globe';
import { statsFor, profileFor } from '@/data/world';
import { techFor } from '@/data/country-links';
import { Sources } from '@/components/ui/Sources';
import { SRC } from '@/data/sources';
import { ChapterLaunch } from '@/components/experience/ChapterLaunch';
import { atlasCountries } from '@/data/atlas';
import { valueAt } from '@/data/indicators';
import { METRICS, percentiles, type MetricId, type Fig } from '@/components/compare/metrics';

export const metadata: Metadata = {
  alternates: { canonical: '/compare' },
  title: 'Compare Countries: Military Spending & Personnel',
  description: 'Compare defence expenditure, personnel estimates, capability categories and history for two or more countries — each metric with its year and source.',
};

/** A derived ratio, only when both inputs exist for the same year. */
function ratio(num: Fig | null, iso3: string, scale: number): Fig | null {
  if (!num) return null;
  const pop = valueAt(iso3, 'population', num.y);
  return pop ? { v: (num.v / pop) * scale, y: num.y } : null;
}

function compareData(): CompareCountry[] {
  const atlas = new Map(atlasCountries().map((a) => [a.iso3, a]));
  const rows = globeCountries().map((g) => {
    const p = profileFor(g.iso3);
    const t = techFor(g.iso3);
    const a = atlas.get(g.iso3);
    const values: Record<MetricId, Fig | null> = {
      spend: g.spend,
      gdp: g.gdp,
      perHead: ratio(g.spend, g.iso3, 1),
      personnel: g.personnel,
      per1000: ratio(g.personnel, g.iso3, 1000),
      imports: a?.imports ?? null,
      exports: a?.exports ?? null,
    };
    return {
      iso3: g.iso3,
      iso2: g.iso2,
      slug: g.slug,
      name: g.name,
      region: g.region,
      availability: g.availability,
      spendEst: g.spend?.est ?? false,
      values,
      pct: {} as Record<MetricId, number | null>,
      trend: statsFor(g.iso3)?.trend ?? [],
      profile: p ? { overview: p.overview, air: p.air, naval: p.naval, land: p.land, history: p.history, inventory: p.inventory, industry: p.industry } : null,
      library: {
        air: t.filter((x) => x.domain === 'air').length,
        naval: t.filter((x) => x.domain === 'naval').length,
        land: t.filter((x) => x.domain === 'land').length,
        systems: t.filter((x) => x.domain === 'systems').length,
        names: t.map((x) => x.name),
      },
    };
  });
  // Percentile of every country on every metric, among the countries that report it.
  for (const m of METRICS) {
    const pct = percentiles(new Map(rows.filter((r) => r.values[m.id]).map((r) => [r.iso3, r.values[m.id]!.v])));
    for (const r of rows) r.pct[m.id] = pct.get(r.iso3) ?? null;
  }
  return rows;
}

export default function ComparePage() {
  const all = compareData();
  return (
    <>
      <header className="relative overflow-hidden bg-ink-0">
        <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
        <div className="wrap relative grid gap-8 pb-10 pt-[calc(var(--nav-h)+56px)] lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mono text-signal">Chapter 09 — Comparison</p>
            <h1 className="display mt-4 text-[clamp(60px,10vw,180px)]">
              Side by<br />
              <span className="display-italic text-sand">side</span>
            </h1>
          </div>
          <p className="lede text-paper/90 lg:col-span-5">
            Choose two or three countries. Every metric is compared on its own terms — with its unit, year and source — and gaps in the data are shown
            as gaps.
          </p>
        </div>
      </header>
      <section className="bg-ink-0 pb-16">
        <div className="wrap">
          <Suspense fallback={<p className="mono-sm min-h-[70vh] py-20 text-steel">Loading comparison…</p>}>
            <CompareClient all={all} />
          </Suspense>
          <Sources className="mt-10 text-paper" title="Sources" sources={[SRC.sipri, SRC.wbSpend, SRC.wbGdp, SRC.wbPers, SRC.iiss, { label: 'World Bank WDI — Arms imports / exports (SIPRI TIV), MS.MIL.MPRT.KD · MS.MIL.XPRT.KD', url: 'https://data.worldbank.org/indicator/MS.MIL.MPRT.KD' }, { label: 'World Bank WDI — Population, SP.POP.TOTL (UN)', url: 'https://data.worldbank.org/indicator/SP.POP.TOTL' }]} />
          <p className="mono-sm mt-4 text-steel">
            All series via World Bank WDI under CC BY 4.0 · annual snapshots, not live data · <a href="/data-sources" className="link-u">Data sources & methodology</a>
          </p>
        </div>
      </section>
      <ChapterLaunch href="/challenges" variant="reel" index="10" title="Challenges" teaser="Test what you have learned — identify aircraft, match vehicles to their country of origin and put history in order." />
    </>
  );
}
