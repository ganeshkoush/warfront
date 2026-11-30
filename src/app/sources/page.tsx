import type { Metadata } from 'next';
import { SRC } from '@/data/sources';
import { DATA_META } from '@/data/countries';
import { allImages } from '@/lib/images';
import { Sources } from '@/components/ui/Sources';

export const metadata: Metadata = {
  title: 'Sources & Methodology',
  description: 'Datasets, references and full image credits used across WARFRONT.',
};

export default function SourcesPage() {
  const images = allImages().sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <div className="bg-ink-0 pb-24">
      <header className="wrap pb-12 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-signal">Sources & methodology</p>
        <h1 className="display mt-4 text-[clamp(56px,9vw,160px)]">The record</h1>
        <p className="lede mt-6 max-w-3xl text-sand">
          Everything on WARFRONT is drawn from public sources. This page lists the datasets behind the figures and the credit and licence for every photograph.
        </p>
      </header>

      <section className="wrap grid gap-12 border-t border-[var(--line)] py-14 lg:grid-cols-12" aria-labelledby="ds-h">
        <h2 id="ds-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none lg:col-span-4">Datasets</h2>
        <div className="space-y-8 lg:col-span-7 lg:col-start-6">
          <div className="text-[16px] leading-relaxed text-sand">
            <p>
              Country-level figures are fetched from the World Bank World Development Indicators API by a reproducible script (<code className="mono-sm text-paper">scripts/build-countries.mjs</code>). The snapshot used in this build was generated on {DATA_META.generated}; the World Bank series were last updated on {DATA_META.wbLastUpdated}.
            </p>
            <p className="mt-4">
              Technology specifications are limited to widely published values (manufacturer and service fact sheets as summarised in reference works). Where no reliable public value exists, none is shown; estimates are labelled.
            </p>
          </div>
          <Sources sources={[SRC.sipri, SRC.wbSpend, SRC.wbGdp, SRC.wbPers, SRC.iiss, SRC.usafFacts, SRC.navyFacts, SRC.gps]} title="Primary datasets & references" className="text-paper" />
        </div>
      </section>

      <section className="wrap border-t border-[var(--line)] py-14" aria-labelledby="img-h">
        <div className="grid gap-6 lg:grid-cols-12">
          <h2 id="img-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none lg:col-span-4">Image credits</h2>
          <p className="text-[15px] text-sand lg:col-span-7 lg:col-start-6">
            {images.length} photographs and illustrations from Wikimedia Commons. Downloaded at build time and served from this site as optimised WebP by <code className="mono-sm text-paper">scripts/self-host-images.mjs</code>; each credit links to the original Commons page.
          </p>
        </div>
        <ul className="mt-10 grid gap-x-10 md:grid-cols-2">
          {images.map(([id, im]) => (
            <li key={id} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-[var(--line)] py-3 text-[13px]">
              <span className="mono-sm pt-0.5 text-steel">{id}</span>
              <a href={im.page} target="_blank" rel="noopener noreferrer" className="link-u text-sand hover:text-paper">
                {im.credit} <span className="text-steel">— {im.license}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
