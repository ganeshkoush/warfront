import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CompareClient, type CompareCountry } from '@/components/compare/CompareClient';
import { globeCountries } from '@/data/globe';
import { statsFor, profileFor } from '@/data/world';
import { techFor } from '@/data/country-links';
import { Sources } from '@/components/ui/Sources';
import { SRC } from '@/data/sources';
import { ChapterLaunch } from '@/components/experience/ChapterLaunch';

export const metadata: Metadata = {
  title: 'Compare countries',
  description: 'Compare defence expenditure, personnel estimates, capability categories and history for two or more countries — each metric with its year and source.',
};

function compareData(): CompareCountry[] {
  return globeCountries().map((g) => {
    const p = profileFor(g.iso3);
    const t = techFor(g.iso3);
    return {
      iso3: g.iso3,
      iso2: g.iso2,
      slug: g.slug,
      name: g.name,
      region: g.region,
      availability: g.availability,
      spend: g.spend,
      gdp: g.gdp,
      personnel: g.personnel,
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
            Choose up to five countries. Every category is compared on its own terms — with its unit, year and source — and gaps in the data are shown
            as gaps.
          </p>
        </div>
      </header>
      <section className="bg-ink-0 pb-16">
        <div className="wrap">
          <Suspense fallback={<p className="mono-sm py-20 text-steel">Loading comparison…</p>}>
            <CompareClient all={all} />
          </Suspense>
          <Sources className="mt-10 text-paper" title="Sources" sources={[SRC.sipri, SRC.wbSpend, SRC.wbGdp, SRC.wbPers, SRC.iiss]} />
        </div>
      </section>
      <ChapterLaunch href="/challenges" variant="reel" index="10" title="Challenges" teaser="Test what you have learned — identify aircraft, match vehicles to their country of origin and put history in order." />
    </>
  );
}
