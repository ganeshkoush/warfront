import type { Metadata } from 'next';
import { INDICATOR_META, INDICATORS_GENERATED, coverage, type IndicatorKey } from '@/data/indicators';
import { DATA_META } from '@/data/countries';
import { WORLD_META } from '@/data/world';
import { SRC } from '@/data/sources';
import { allImages } from '@/lib/images';
import { Sources } from '@/components/ui/Sources';
import { CONFLICTS_SOURCE, CONFLICTS_RANGE, CONFLICTS_GENERATED, CONFLICTS_HISTORICAL, conflictCountryCount } from '@/data/conflicts';
import { NUCLEAR, NUCLEAR_SOURCE } from '@/data/nuclear';
import { VIOLENCE_SOURCE, VIOLENCE_RANGE, VIOLENCE_GENERATED } from '@/data/violence';

export const metadata: Metadata = {
  alternates: { canonical: '/data-sources' },
  title: 'Data sources',
  description: 'Every dataset, licence and last-updated date behind WARFRONT, with full image credits and the methodology for estimates and missing data.',
};

/** Where each indicator appears on the site. Empty = collected by the pipeline but not shown yet. */
const USED_ON: Record<IndicatorKey, string[]> = {
  spendUsd: ['Home — The figures', 'Global defence map', 'Country pages', 'Compare'],
  spendGdp: ['Home — The figures', 'Global defence map', 'Country pages', 'Compare'],
  personnel: ['Home — The figures', 'Country pages', 'Compare'],
  armsImports: [],
  armsExports: [],
  population: [],
};

/** Other datasets and libraries whose data appears on the site. Licences checked against each project. */
const OTHER = [
  {
    name: 'Country names, capitals, regions and coordinates',
    by: 'mledoze/world-countries',
    version: WORLD_META.dataset,
    licence: 'ODbL 1.0',
    licenceUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
    url: 'https://github.com/mledoze/countries',
    updated: WORLD_META.generated,
    used: 'Country pages, globe, explore, compare',
  },
  {
    name: 'Flags',
    by: 'lipis/flag-icons',
    version: WORLD_META.flags,
    licence: 'MIT',
    licenceUrl: 'https://github.com/lipis/flag-icons/blob/main/LICENSE',
    url: 'https://github.com/lipis/flag-icons',
    updated: WORLD_META.generated,
    used: 'Country pages, globe, compare',
  },
  {
    name: 'Country outlines (1:110m)',
    by: 'Natural Earth via the world-atlas package',
    version: 'world-atlas 2.0.2',
    licence: 'Public domain (Natural Earth); ISC (world-atlas)',
    licenceUrl: 'https://www.naturalearthdata.com/about/terms-of-use/',
    url: 'https://github.com/topojson/world-atlas',
    updated: null,
    used: 'Globe and maps',
  },
  {
    name: 'ISO 3166 numeric ↔ alpha-3 codes',
    by: 'lukes/ISO-3166-Countries-with-Regional-Codes',
    version: null,
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    url: 'https://github.com/lukes/ISO-3166-Countries-with-Regional-Codes',
    updated: DATA_META.generated,
    used: 'Matching map shapes to countries',
  },
];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-4 py-1.5">
      <dt className="mono-sm pt-0.5 text-steel">{label}</dt>
      <dd className="text-[14px] text-sand">{children}</dd>
    </div>
  );
}

export default function DataSourcesPage() {
  const images = allImages().sort((a, b) => a[0].localeCompare(b[0]));
  const keys = Object.keys(INDICATOR_META) as IndicatorKey[];

  return (
    <div className="bg-ink-0 pb-24">
      <header className="wrap pb-12 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-signal">Data sources · licences · methodology</p>
        <h1 className="display mt-4 text-[clamp(56px,9vw,160px)]">The record</h1>
        <p className="lede mt-6 max-w-3xl text-sand">
          Everything on WARFRONT comes from public sources whose licences allow reuse. This page lists every dataset with its licence and when it was last updated, explains how estimates
          and gaps are handled, and credits every photograph.
        </p>
        <p className="mono-sm mt-6 text-steel">
          Data snapshot built {INDICATORS_GENERATED} · nothing on this site is real-time
        </p>
      </header>

      {/* Methodology */}
      <section className="wrap grid gap-10 border-t border-[var(--line)] py-14 lg:grid-cols-12" aria-labelledby="method-h">
        <h2 id="method-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none lg:col-span-4">
          How figures are handled
        </h2>
        <ul className="space-y-4 text-[16px] leading-relaxed text-sand lg:col-span-7 lg:col-start-6">
          <li>
            <span className="text-paper">Snapshots, not live data.</span> Scripts in <code className="mono-sm text-paper">/scripts</code> download each dataset, and the result is saved in the
            repository with its build date. Run <code className="mono-sm text-paper">npm run data:indicators</code> to refresh.
          </li>
          <li>
            <span className="text-paper">Estimates are labelled.</span> Armed-forces personnel figures are IISS estimates; SIPRI also marks some expenditure figures (for example China,
            Russia and Saudi Arabia) as its own estimates. Both carry an “Estimate” tag or asterisk wherever they appear.
          </li>
          <li>
            <span className="text-paper">Missing stays missing.</span> If a year or a country has no published figure, the site shows “No reliable data” or a gap in the chart. Nothing
            is interpolated or guessed.
          </li>
          <li>
            <span className="text-paper">Money is in current US dollars.</span> Expenditure series are not adjusted for inflation, so long-run growth includes price changes; the share of
            GDP is shown alongside to give a scale-free view.
          </li>
          <li>
            <span className="text-paper">When sources disagree, both are shown.</span> Where two datasets give different values for the same thing, both appear with their sources and the
            difference is noted.
          </li>
          <li>
            <span className="text-paper">Not available openly.</span> Counts of aircraft, ships and tanks per country are published by the IISS Military Balance (paid) and are not
            reproduced here.
          </li>
        </ul>
      </section>

      {/* Indicator catalogue */}
      <section className="wrap border-t border-[var(--line)] py-14" aria-labelledby="ind-h">
        <div className="grid gap-6 lg:grid-cols-12">
          <h2 id="ind-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none lg:col-span-4">
            Country statistics
          </h2>
          <p className="text-[15px] text-sand lg:col-span-7 lg:col-start-6">
            Six indicators from the World Bank World Development Indicators, which republishes figures compiled by SIPRI, the IISS and the UN. Built by{' '}
            <code className="mono-sm text-paper">scripts/build-indicators.mjs</code>; transformation logic is unit-tested.
          </p>
        </div>
        <div className="mt-10 grid gap-x-10 gap-y-12 md:grid-cols-2">
          {keys.map((k) => {
            const m = INDICATOR_META[k];
            const cov = coverage(k);
            const used = USED_ON[k];
            return (
              <article key={k} className="border-t border-[var(--line)] pt-5">
                <h3 className="text-[18px] text-paper">
                  {m.name} {m.estimate && <span className="tag-est ml-1 align-middle">Estimate</span>}
                </h3>
                <dl className="mt-3">
                  <Row label="Indicator">
                    <a href={m.url} target="_blank" rel="noopener noreferrer" className="link-u font-mono text-[13px] text-paper">
                      {m.id} ↗
                    </a>
                  </Row>
                  <Row label="Compiled by">
                    {m.organization}
                  </Row>
                  <Row label="Published by">
                    {m.publisher}
                  </Row>
                  <Row label="Licence">
                    <a href={m.licence.url} target="_blank" rel="noopener noreferrer" className="link-u">
                      {m.licence.name}
                    </a>
                  </Row>
                  <Row label="Last updated">
                    {m.lastUpdated ?? 'Not stated'} (source) · {INDICATORS_GENERATED} (snapshot)
                  </Row>
                  <Row label="Coverage">
                    {cov.countries} countries · {cov.from}–{cov.to}
                  </Row>
                  <Row label="Stored as">
                    {m.unit}
                  </Row>
                  <Row label="Used on">
                    {used.length ? used.join(' · ') : <span className="text-steel">Collected, not shown yet — planned for the compare tool</span>}
                  </Row>
                </dl>
                {m.note && (
                  <details className="mt-3">
                    <summary className="mono-sm cursor-pointer text-steel hover:text-paper">Definition from the source</summary>
                    <p className="mt-2 text-[13px] leading-relaxed text-steel">{m.note}</p>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Conflict and nuclear data */}
      <section className="wrap border-t border-[var(--line)] py-14" aria-labelledby="cn-h">
        <h2 id="cn-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none">
          Armed conflict &amp; nuclear forces
        </h2>
        <div className="mt-10 grid gap-x-10 gap-y-12 md:grid-cols-2">
          <article className="border-t border-[var(--line)] pt-5">
            <h3 className="text-[18px] text-paper">
              {CONFLICTS_SOURCE.name} <span className="text-steel">v{CONFLICTS_SOURCE.version}</span>
            </h3>
            <dl className="mt-3">
              <Row label="Published by">{CONFLICTS_SOURCE.publisher}</Row>
              <Row label="Licence">
                <a href={CONFLICTS_SOURCE.licence.url} target="_blank" rel="noopener noreferrer" className="link-u">
                  {CONFLICTS_SOURCE.licence.name}
                </a>
              </Row>
              <Row label="Last updated">
                {CONFLICTS_SOURCE.fileUpdated ? new Date(CONFLICTS_SOURCE.fileUpdated).toISOString().slice(0, 10) : 'Not stated'} (source file) · {CONFLICTS_GENERATED} (snapshot)
              </Row>
              <Row label="Coverage">
                {CONFLICTS_RANGE[0]}–{CONFLICTS_RANGE[1]} · {conflictCountryCount()} countries
              </Row>
              <Row label="Definition">{CONFLICTS_SOURCE.definition}</Row>
              <Row label="How it is used">
                Country pages list the conflicts UCDP records for each country — its “location” field means the government with a primary claim in the dispute, not where the fighting happened. Historical locations
                with no single present-day successor ({CONFLICTS_HISTORICAL.join(', ')}) are not attributed to any country.
              </Row>
              <Row label="Pipeline">
                <code className="mono-sm text-paper">npm run data:conflicts</code> (public CSV download; the UCDP API needs a token)
              </Row>
              <Row label="Cite as">{CONFLICTS_SOURCE.citation}</Row>
              <Row label="Used on">Country pages · Global defence</Row>
            </dl>
          </article>
          <article className="border-t border-[var(--line)] pt-5">
            <h3 className="text-[18px] text-paper">
              {VIOLENCE_SOURCE.name} <span className="text-steel">v{VIOLENCE_SOURCE.version}</span>
            </h3>
            <dl className="mt-3">
              <Row label="Published by">{VIOLENCE_SOURCE.publisher}</Row>
              <Row label="Licence">
                <a href={VIOLENCE_SOURCE.licence.url} target="_blank" rel="noopener noreferrer" className="link-u">
                  {VIOLENCE_SOURCE.licence.name}
                </a>
              </Row>
              <Row label="Last updated">{VIOLENCE_GENERATED} (snapshot)</Row>
              <Row label="Coverage">
                {VIOLENCE_RANGE[0]}–{VIOLENCE_RANGE[1]} · low, best and high fatality estimates
              </Row>
              <Row label="Definitions">
                State-based: {VIOLENCE_SOURCE.definitions.state} Non-state: {VIOLENCE_SOURCE.definitions.nonstate} One-sided: {VIOLENCE_SOURCE.definitions.onesided}
              </Row>
              <Row label="How it is used">
                Rows located in one country are attributed to it. Rows UCDP lists under several countries are counted separately and never split, because the data do not say how many deaths fell in each.
              </Row>
              <Row label="Pipeline">
                <code className="mono-sm text-paper">npm run data:violence</code> (three public CSV downloads)
              </Row>
              <Row label="Cite as">{VIOLENCE_SOURCE.citation}</Row>
              <Row label="Used on">Country pages · Global defence</Row>
            </dl>
          </article>
          <article className="border-t border-[var(--line)] pt-5">
            <h3 className="text-[18px] text-paper">
              {NUCLEAR_SOURCE.title} <span className="tag-est ml-1 align-middle">Estimate</span>
            </h3>
            <dl className="mt-3">
              <Row label="Published by">
                {NUCLEAR_SOURCE.publisher} — {NUCLEAR_SOURCE.authors}
              </Row>
              <Row label="Licence">{NUCLEAR_SOURCE.licence}</Row>
              <Row label="Last updated">
                Estimates as of the {NUCLEAR_SOURCE.asOf} (page byline {NUCLEAR_SOURCE.bylineDate}, which the page does not reconcile) · accessed {NUCLEAR_SOURCE.accessed}
              </Row>
              <Row label="Coverage">{NUCLEAR.length} nuclear-armed states</Row>
              <Row label="How it is used">
                Transcribed by hand into <code className="mono-sm text-paper">src/data/nuclear.ts</code> — FAS publishes no data file. Every figure is shown as an estimate; FAS’s two different world totals are both
                shown.
              </Row>
              <Row label="Source">
                <a href={NUCLEAR_SOURCE.url} target="_blank" rel="noopener noreferrer" className="link-u">
                  {NUCLEAR_SOURCE.url} ↗
                </a>
              </Row>
              <Row label="Used on">Country pages (nine states) · Global defence</Row>
            </dl>
          </article>
        </div>
      </section>

      {/* Other datasets */}
      <section className="wrap border-t border-[var(--line)] py-14" aria-labelledby="other-h">
        <h2 id="other-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none">
          Geography & reference data
        </h2>
        <div className="mt-10 overflow-x-auto" data-lenis-prevent>
          <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="mono-sm text-steel">
                <th scope="col" className="py-2 pr-6 font-normal">
                  Data
                </th>
                <th scope="col" className="py-2 pr-6 font-normal">
                  Source
                </th>
                <th scope="col" className="py-2 pr-6 font-normal">
                  Licence
                </th>
                <th scope="col" className="py-2 pr-6 font-normal">
                  Snapshot
                </th>
                <th scope="col" className="py-2 font-normal">
                  Used on
                </th>
              </tr>
            </thead>
            <tbody>
              {OTHER.map((o) => (
                <tr key={o.name} className="border-t border-[var(--line)] align-top">
                  <th scope="row" className="py-3 pr-6 font-normal text-paper">
                    {o.name}
                  </th>
                  <td className="py-3 pr-6 text-sand">
                    <a href={o.url} target="_blank" rel="noopener noreferrer" className="link-u">
                      {o.by}
                    </a>
                    {o.version && <span className="mono-sm block text-steel">{o.version}</span>}
                  </td>
                  <td className="py-3 pr-6 text-sand">
                    <a href={o.licenceUrl} target="_blank" rel="noopener noreferrer" className="link-u">
                      {o.licence}
                    </a>
                  </td>
                  <td className="mono-sm py-3 pr-6 text-steel">{o.updated ?? 'Package release'}</td>
                  <td className="py-3 text-sand">{o.used}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          <p className="text-[15px] leading-relaxed text-sand lg:col-span-5">
            Technology specifications are limited to widely published values from manufacturer and service fact sheets and reference works, cited on each entry. Where no reliable
            public value exists, none is shown.
          </p>
          <Sources sources={[SRC.sipri, SRC.iiss, SRC.usafFacts, SRC.navyFacts, SRC.gps]} title="Primary references" className="text-paper lg:col-span-6 lg:col-start-7" />
        </div>
      </section>

      {/* Images */}
      <section className="wrap border-t border-[var(--line)] py-14" aria-labelledby="img-h">
        <div className="grid gap-6 lg:grid-cols-12">
          <h2 id="img-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none lg:col-span-4">
            Image credits
          </h2>
          <p className="text-[15px] text-sand lg:col-span-7 lg:col-start-6">
            {images.length} photographs and illustrations from Wikimedia Commons, each public domain or under a Creative Commons licence. Downloaded at build time and served from this
            site as optimised WebP by <code className="mono-sm text-paper">scripts/self-host-images.mjs</code>; each credit links to the original Commons page with its full licence.
          </p>
        </div>
        <ul className="mt-10 grid gap-x-10 md:grid-cols-2">
          {images.map(([id, im]) => (
            <li key={id} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-4 border-b border-[var(--line)] py-3 text-[13px]">
              <span className="mono-sm break-all pt-0.5 text-steel">{id}</span>
              <a href={im.page} target="_blank" rel="noopener noreferrer" className="link-u break-words text-sand [overflow-wrap:anywhere] hover:text-paper">
                {im.credit} <span className="text-steel">— {im.license}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
