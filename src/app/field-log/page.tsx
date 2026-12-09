import type { Metadata } from 'next';
import { FieldLog } from '@/components/experience/FieldLog';
import { WORLD_COUNTRIES } from '@/data/world';
import { TECH } from '@/data/tech';
import { ERAS } from '@/data/history';

export const metadata: Metadata = {
  alternates: { canonical: '/field-log' },
  title: 'Field log',
  description: 'Your exploration progress across WARFRONT — countries, technology, history and challenges. Stored only in your browser.',
};

export default function FieldLogPage() {
  return (
    <>
      <header className="relative overflow-hidden bg-ink-0">
        <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
        <div className="wrap relative grid gap-8 pb-12 pt-[calc(var(--nav-h)+56px)] lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mono text-signal">Field log</p>
            <h1 className="display mt-4 text-[clamp(60px,10vw,180px)]">
              Your<br />
              <span className="display-italic text-sand">expedition</span>
            </h1>
          </div>
          <p className="lede text-paper/90 lg:col-span-5">
            Everything you have explored so far. Revisit any country, entry or era from here. Nothing on WARFRONT is locked: the log only records the
            journey.
          </p>
        </div>
      </header>
      <section className="bg-ink-0 pb-[clamp(64px,9vw,140px)]">
        <div className="wrap">
          <FieldLog
            countries={WORLD_COUNTRIES.map((c) => ({ iso3: c.iso3, iso2: c.iso2, slug: c.slug, name: c.name, region: c.region }))}
            tech={TECH.map((t) => ({ key: `${t.domain}/${t.slug}`, name: t.name, domain: t.domain, category: t.category }))}
            eras={ERAS.map((e) => ({ id: e.id, name: e.name, index: e.index }))}
          />
        </div>
      </section>
    </>
  );
}
