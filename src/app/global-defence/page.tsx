import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { WorldMap } from '@/components/map/WorldMap';
import { RankingTable } from '@/components/map/RankingTable';
import { Sources } from '@/components/ui/Sources';
import { COUNTRIES, DATA_META, WORLD } from '@/data/countries';
import { SRC } from '@/data/sources';
import { usdShort } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Global Defence',
  description: 'An interactive world map of publicly documented, country-level defence data: expenditure, share of GDP and personnel — with sources.',
};

export default function GlobalDefencePage() {
  return (
    <>
      <PageHeader
        kicker="Global defence"
        title="The world,"
        italic="measured"
        intro={`World military expenditure reached about ${usdShort(WORLD.spendUsd.v)} in ${WORLD.spendUsd.y}. Explore how it is distributed — and read the caveats.`}
        image="carrier-night"
        imageAlt="Night flight operations aboard USS Ronald Reagan"
        plate="Plate 014"
        short
      />

      <section id="map" className="scroll-mt-24 bg-ink-0 py-16">
        <div className="wrap">
          <WorldMap />
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-ink-1 py-[clamp(64px,9vw,120px)]" aria-labelledby="rank-h">
        <div className="wrap">
          <div className="mb-10 grid gap-6 md:grid-cols-12">
            <h2 id="rank-h" className="display text-[clamp(44px,5vw,88px)] md:col-span-6">All countries</h2>
            <p className="text-[16px] text-sand md:col-span-5 md:col-start-8 md:self-end">
              Sort by any column. Rankings are derived directly from the dataset, using each country’s most recent available year.
            </p>
          </div>
          <RankingTable rows={Object.values(COUNTRIES)} />
        </div>
      </section>

      <section className="paper py-[clamp(64px,9vw,120px)]" aria-labelledby="method-h">
        <div className="wrap grid gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="mono text-[#5b5f57]">Methodology</p>
            <h2 id="method-h" className="display mt-3 text-[clamp(40px,4.4vw,72px)]">How to read this map</h2>
          </div>
          <div className="prose-wf md:col-span-7 md:col-start-6">
            <p className="dropcap">
              Expenditure figures come from the Stockholm International Peace Research Institute (SIPRI) Military Expenditure Database, as republished in the World Bank’s World Development Indicators. They are annual figures in current US dollars and are revised as new information becomes available.
            </p>
            <ul>
              <li><strong>Estimates are flagged.</strong> SIPRI publishes estimates for states where official data are incomplete — including China, Russia and Saudi Arabia.</li>
              <li><strong>Personnel</strong> comes from the IISS <em>Military Balance</em> via the World Bank. The most recent year available in that series is 2020, and the definition includes paramilitary forces.</li>
              <li><strong>Not real-time.</strong> This snapshot was compiled on {DATA_META.generated}; the World Bank dataset was last updated {DATA_META.wbLastUpdated}.</li>
              <li><strong>No operational data.</strong> WARFRONT deliberately excludes deployments, basing and unit locations.</li>
              <li><strong>Boundaries</strong> are from Natural Earth (1:110m) and do not imply any position on disputed territory.</li>
            </ul>
            <p>Spending measures inputs, not capability. For a fuller discussion, read our explainer on reading military expenditure data.</p>
            <Sources sources={[SRC.sipri, SRC.wbSpend, SRC.wbGdp, SRC.wbPers, SRC.iiss, { label: 'Natural Earth / world-atlas', url: 'https://github.com/topojson/world-atlas' }]} className="mt-10" title="Data sources" />
          </div>
        </div>
      </section>
    </>
  );
}
