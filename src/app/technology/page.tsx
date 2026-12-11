import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Plate } from '@/components/ui/Plate';
import { Reveal } from '@/components/ui/Reveal';
import { TechLibrary } from '@/components/tech/TechLibrary';
import { DOMAINS } from '@/data/domains';
import { TECH } from '@/data/tech';
import { getLibrary } from '@/lib/api';
import { cls } from '@/lib/format';
import type { TechEntry } from '@/lib/types';

export const metadata: Metadata = {
  alternates: { canonical: '/technology' },
  title: 'Military Technology: Aircraft, Warships, Tanks & Systems',
  description: 'Air power, naval power, land systems and defence technology — an illustrated, sourced library.',
};

/** Only the fields the library list uses, so the browser download stays small however rich the API data gets. */
const slim = (t: TechEntry): TechEntry => ({
  slug: t.slug, name: t.name, domain: t.domain, category: t.category, country: t.country, manufacturer: t.manufacturer,
  year: t.year, milestone: t.milestone, image: t.image, summary: t.summary, significance: t.significance, specs: t.specs, sources: t.sources,
});

export default async function TechnologyPage() {
  // First page read from the WARFRONT API (backend/); falls back to the built-in data if the API is unreachable.
  const lib = await getLibrary();
  const items = (lib?.items ?? TECH).map(slim);
  const count = (d: string) => items.filter((t) => t.domain === d).length;
  return (
    <>
      <PageHeader
        kicker="Military technology"
        title="Four"
        italic="domains"
        intro="Aircraft, ships, armoured vehicles and the invisible systems that connect them — each entry documented with publicly verifiable figures and sources."
        image="burke"
        imageAlt="Guided-missile destroyer USS Roosevelt underway in the Atlantic"
        plate="Plate 031 — USS Roosevelt (DDG 80)"
      />

      <section className="bg-ink-0" aria-label="Domains">
        {DOMAINS.map((d, i) => (
          <Link key={d.id} href={`/technology/${d.id}`} className="group block border-t border-[var(--line)]">
            <div className={cls('wrap grid items-center gap-8 py-10 md:grid-cols-12 md:py-14')}>
              <div className={cls('md:col-span-5', i % 2 === 1 && 'md:order-2 md:col-start-8')}>
                <Plate
                  id={d.image}
                  alt={d.title}
                  sizes="(min-width:768px) 40vw, 100vw"
                  className="aspect-[16/10]"
                  imgClassName="transition-transform duration-[1400ms] ease-[cubic-bezier(.2,.7,.1,1)] group-hover:scale-[1.06]"
                />
              </div>
              <Reveal className={cls('md:col-span-6', i % 2 === 1 ? 'md:order-1 md:col-start-1' : 'md:col-start-7')}>
                <p className="mono text-steel">
                  {d.index} — {count(d.id)} entries
                </p>
                <h2 className="display mt-3 text-[clamp(48px,6vw,108px)] transition-colors group-hover:text-signal">{d.title}</h2>
                <p className="mono-sm mt-3 text-sand">{d.kicker}</p>
                <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-sand">{d.intro}</p>
                <span className="mono-sm mt-6 inline-block text-paper">Enter chapter →</span>
              </Reveal>
            </div>
          </Link>
        ))}
      </section>

      <section id="library" className="bg-ink-1 py-[clamp(72px,10vw,140px)]" aria-labelledby="lib-h">
        <div className="wrap">
          <div className="mb-10 grid gap-6 md:grid-cols-12">
            <h2 id="lib-h" className="display text-[clamp(48px,6vw,100px)] md:col-span-7">
              The library
            </h2>
            <p className="text-[16px] text-sand md:col-span-5 md:self-end">
              Every aircraft, vessel, vehicle and system on WARFRONT in one searchable index. Search by name, country, maker, year or concept.
            </p>
          </div>
          <Suspense fallback={<p className="mono-sm py-10 text-steel">Loading the library…</p>}>
            <TechLibrary items={items} />
          </Suspense>
          <p className="mono-sm mt-6 text-steel">
            {lib ? `Library data: WARFRONT API · ${lib.total} entries` : `Library data: built-in copy · ${items.length} entries (API not reachable at build time)`}
          </p>
        </div>
      </section>
    </>
  );
}
