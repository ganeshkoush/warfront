import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DATA_META, LATEST_YEAR, SIPRI_ESTIMATE, rankOf } from '@/data/countries';
import { BY_SLUG, BY_ISO3, WORLD_COUNTRIES, WORLD_META, availability, AVAILABILITY_LABEL, byRegion, countryPath, flagSrc, statsFor, profileFor, VERIFIED } from '@/data/world';
import { techFor, eventsFor } from '@/data/country-links';
import { operatedBy } from '@/data/library';
import { domainById } from '@/data/domains';
import { SRC } from '@/data/sources';
import { CountryLocator } from '@/components/country/CountryLocator';
import { TrendChart } from '@/components/country/TrendChart';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { Sources } from '@/components/ui/Sources';
import { Plate } from '@/components/ui/Plate';
import { Discover } from '@/components/experience/Toaster';
import { usdShort, num, cls } from '@/lib/format';
import { conflictsFor, CONFLICTS_SOURCE } from '@/data/conflicts';
import { nuclearFor, NUCLEAR_SOURCE } from '@/data/nuclear';
import { ConflictRecord } from '@/components/country/ConflictRecord';
import { ViolenceRecord } from '@/components/country/ViolenceRecord';
import { violenceFor } from '@/data/violence';
import { NuclearPanel } from '@/components/country/NuclearPanel';
import { SectionNav } from '@/components/country/SectionNav';
import type { Figure, Source, TechEntry } from '@/lib/types';
import { JsonLd, breadcrumbs, abs } from '@/lib/jsonld';

export const instant = false;

export function generateStaticParams() {
  return WORLD_COUNTRIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<'/countries/[slug]'>): Promise<Metadata> {
  const c = BY_SLUG[(await params).slug];
  if (!c) return {};
  return {
    title: `${c.name} Military: Defence Spending, Armed Forces & History`,
    alternates: { canonical: `/countries/${c.slug}` },
    description: `${c.name}'s military at a glance: defence spending, armed forces personnel, air force, navy and army equipment where documented, and military history — every figure sourced.`,
  };
}

function Stat({ label, value, unit, fig, source, href, rank, tags }: { label: string; value: string; unit: string; fig: Figure; source: string; href: string; rank: { rank: number; of: number } | null; tags: string[] }) {
  return (
    <div className="border-t border-[var(--line)] py-6 sm:pr-6">
      <p className="mono-sm flex flex-wrap items-center gap-2 text-steel">
        {label}
        {tags.map((t) => (
          <span key={t} className="tag-est">{t}</span>
        ))}
      </p>
      <p className="display mt-3 text-[clamp(48px,5vw,84px)] leading-none">{value}</p>
      <dl className="mono-sm mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sand">
        <dt className="text-steel">Unit</dt>
        <dd>{unit}</dd>
        <dt className="text-steel">Year</dt>
        <dd>{fig.year}</dd>
        <dt className="text-steel">Source</dt>
        <dd>
          <a href={href} target="_blank" rel="noreferrer" className="link-u hover:text-paper">{source} ↗</a>
        </dd>
        <dt className="text-steel">Verified</dt>
        <dd>{VERIFIED}</dd>
        {rank && (
          <>
            <dt className="text-steel">Rank</dt>
            <dd>{rank.rank} of {rank.of} reporting countries</dd>
          </>
        )}
      </dl>
    </div>
  );
}

function Missing({ label, note }: { label: string; note: string }) {
  return (
    <div className="border-t border-[var(--line)] py-6 sm:pr-6">
      <p className="mono-sm text-steel">{label}</p>
      <p className="display mt-3 text-[clamp(40px,4vw,64px)] leading-none text-steel/60">—</p>
      <p className="mono-sm mt-4 max-w-xs leading-relaxed text-steel">{note}</p>
    </div>
  );
}

function Chapter({ n, title, text, items, fallback, empty }: { n: string; title: string; text?: string; items?: TechEntry[]; fallback: string; empty?: boolean }) {
  return (
    <section className="grid gap-6 border-t border-[var(--line-dark)] py-10 md:grid-cols-12" aria-label={title}>
      <div className="md:col-span-4">
        <p className="mono-sm text-[#5b5f57]">{n}</p>
        <h3 className="mt-2 font-display text-[clamp(34px,3vw,52px)] leading-none">{title}</h3>
      </div>
      <div className="md:col-span-8">
        {text ? (
          <p className="font-display text-[clamp(21px,1.7vw,27px)] leading-snug text-ink-1">{text}</p>
        ) : (
          <p className={cls('flex items-start gap-3 text-[15px] leading-relaxed', empty ? 'text-[#5b5f57]' : 'text-[#3e423b]')}>
            <span className="mono-sm mt-0.5 shrink-0 border border-[#8b8e86] px-1.5 py-0.5 text-[#5b5f57]">Not documented</span>
            {fallback}
          </p>
        )}
        {items && items.length > 0 && (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.slice(0, 6).map((t) => (
              <li key={t.slug}>
                <Link href={`/technology/${t.domain}/${t.slug}`} className="group block" data-cursor="card">
                  <Plate id={t.image} alt={t.name} sizes="(min-width:1024px) 20vw, 45vw" className="aspect-[16/10]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                  <p className="mt-2 font-display text-[22px] leading-none text-ink-1">{t.name}</p>
                  <p className="mono-sm mt-1 text-[#5b5f57]">{t.category} · {t.milestone}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default async function CountryProfilePage({ params }: PageProps<'/countries/[slug]'>) {
  const c = BY_SLUG[(await params).slug];
  if (!c) notFound();
  const s = statsFor(c.iso3);
  const p = profileFor(c.iso3);
  const avail = availability(c.iso3);
  const est = SIPRI_ESTIMATE.has(c.iso3);
  const tech = techFor(c.iso3);
  const events = eventsFor(c.iso3);
  const operates = operatedBy(c.iso3);
  // Signature equipment for the photo row: designs from this country first, then the newest in service.
  const featured = [...operates]
    .filter((o) => o.role !== 'former')
    .sort((a, b) => Number(b.role === 'primary') - Number(a.role === 'primary') || b.year - a.year)
    .slice(0, 4);
  const byDomain = (d: TechEntry['domain']) => tech.filter((t) => t.domain === d);

  const tagsFor = (fig: Figure, extra: string[] = []) => [...extra, ...(fig.year < LATEST_YEAR ? [`Older figure · ${fig.year}`] : [])];

  const peers = byRegion(c.region)
    .map((w) => ({ w, s: statsFor(w.iso3) }))
    .filter((r) => r.s?.spendUsd)
    .sort((a, b) => b.s!.spendUsd!.value - a.s!.spendUsd!.value);
  const regionTotal = peers.reduce((t, r) => t + r.s!.spendUsd!.value, 0);
  const peerMax = peers[0]?.s?.spendUsd?.value ?? 1;
  const shownPeers = (() => {
    const top = peers.slice(0, 8);
    const me = peers.find((r) => r.w.iso3 === c.iso3);
    return !me || top.includes(me) ? top : [...top.slice(0, 7), me];
  })();

  const regionList = byRegion(c.region);
  const i = regionList.findIndex((x) => x.iso3 === c.iso3);
  const prev = regionList[(i - 1 + regionList.length) % regionList.length];
  const next = regionList[(i + 1) % regionList.length];
  const neighbours = c.borders.map((b) => BY_ISO3[b]).filter(Boolean);

  const nuclear = nuclearFor(c.iso3);
  const sources: Source[] = [
    ...(s?.spendUsd || s?.spendGdp ? [SRC.sipri, SRC.wbSpend, SRC.wbGdp] : []),
    ...(s?.personnel ? [SRC.wbPers, SRC.iiss] : []),
    ...(p?.sources ?? []),
    { label: `Country reference data — ${WORLD_META.dataset} (${WORLD_META.license})`, url: 'https://github.com/mledoze/countries' },
    { label: `${CONFLICTS_SOURCE.name} v${CONFLICTS_SOURCE.version} — UCDP/PRIO (${CONFLICTS_SOURCE.licence.name})`, url: CONFLICTS_SOURCE.url },
    ...(nuclear ? [{ label: `${NUCLEAR_SOURCE.publisher} — ${NUCLEAR_SOURCE.title} (estimates)`, url: NUCLEAR_SOURCE.url }] : []),
  ];

  return (
    <article>
      <JsonLd data={[breadcrumbs(['World', '/countries'], [c.name, `/countries/${c.slug}`]), { '@context': 'https://schema.org', '@type': 'Country', name: c.name, url: abs(`/countries/${c.slug}`) }]} />
      <Discover kind="country" id={c.iso3} label={c.name} region={c.region} />
      <header className="relative overflow-hidden bg-ink-0">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: `url(${flagSrc(c.iso2)})`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'grayscale(1) blur(40px)' }} />
        <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
        <div className="wrap relative grid gap-10 pb-14 pt-[calc(var(--nav-h)+40px)] lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <nav aria-label="Breadcrumb" className="mono-sm flex flex-wrap gap-2 text-sand">
              <Link href="/countries" className="link-u">World</Link>
              <span aria-hidden="true">/</span>
              <Link href={`/countries#r-${c.region.replace(/\s/g, '-').toLowerCase()}`} className="link-u">{c.region}</Link>
            </nav>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={flagSrc(c.iso2)} alt={`Flag of ${c.name}`} width={120} height={90} className="mt-10 h-[60px] w-[80px] object-cover shadow-[0_0_0_1px_rgba(233,232,224,.18),0_20px_40px_rgba(0,0,0,.5)]" />
            <p className="mono mt-6 text-signal">{c.subregion} · {c.iso3}</p>
            <h1 className="display mt-3 text-[clamp(56px,8.5vw,156px)]">{c.name}</h1>
            <p className="mono-sm mt-3 text-steel">{c.official}</p>
            <dl className="mt-8 grid max-w-lg grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)]">
              {[
                ['Capital', c.capital.join(', ') || '—'],
                ['Region', c.region],
                ['Area', `${num(Math.round(c.area))} km²`],
                ['Public data', AVAILABILITY_LABEL[avail]],
              ].map(([k, v]) => (
                <div key={k} className="bg-ink-0 px-4 py-3">
                  <dt className="mono-sm text-steel">{k}</dt>
                  <dd className="mt-1 text-[15px]">{v}</dd>
                </div>
              ))}
            </dl>
            {c.status && <p className="mono-sm mt-4 text-sand">Status note: {c.status}. Inclusion implies no position.</p>}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <BookmarkButton id={`country:${c.iso3}`} label={c.name} />
              <Link href={`/countries?focus=${c.iso3}`} className="mono-sm link-u text-sand hover:text-paper">On the globe →</Link>
              <Link href={`/compare?c=${c.iso3}`} className="mono-sm link-u text-sand hover:text-paper">Compare →</Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            <CountryLocator iso3={c.iso3} name={c.name} />
          </div>
        </div>
      </header>

      <SectionNav />

      {/* Introduction */}
      <section className="border-t border-[var(--line)] bg-ink-0 py-14" aria-labelledby="intro-h">
        <div className="wrap grid gap-8 md:grid-cols-12">
          <h2 id="intro-h" className="mono text-steel md:col-span-3">Introduction</h2>
          <div className="md:col-span-8">
            {p ? (
              <>
                <p className="lede text-paper/90">{p.overview}</p>
                <p className="mt-5 text-[16px] leading-relaxed text-sand">{p.history}</p>
              </>
            ) : (
              <div className="border-l-2 border-[var(--alert)] pl-5">
                <p className="mono-sm text-signal">Information availability · {AVAILABILITY_LABEL[avail]}</p>
                <p className="lede mt-3 text-paper/90">
                  {avail === 'statistics'
                    ? `WARFRONT has not yet written an editorial profile for ${c.name}. This page shows the sourced annual statistics that exist, and nothing more — sections below are marked where nothing has been documented.`
                    : `The datasets WARFRONT uses publish no military expenditure or personnel figures for ${c.name}. Some small states maintain no standing armed forces or rely on partners for defence; others simply do not report. Rather than estimate, this page leaves those figures blank.`}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Defence overview */}
      <section className="bg-ink-0 pb-16" aria-labelledby="figures-h">
        <div className="wrap">
          <h2 id="figures-h" className="mono mb-4 text-steel">Defence overview</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4">
            {s?.spendUsd ? (
              <Stat label="Defence expenditure" value={usdShort(s.spendUsd.value)} unit="Current US$" fig={s.spendUsd} source="SIPRI via World Bank" href={SRC.wbSpend.url} rank={rankOf(c.iso3, 'spendUsd')} tags={tagsFor(s.spendUsd, est ? ['Estimate'] : [])} />
            ) : (
              <Missing label="Defence expenditure" note="No figure in the SIPRI series published via the World Bank." />
            )}
            {s?.spendGdp ? (
              <Stat label="Share of GDP" value={`${s.spendGdp.value.toFixed(1)}%`} unit="% of GDP" fig={s.spendGdp} source="SIPRI via World Bank" href={SRC.wbGdp.url} rank={rankOf(c.iso3, 'spendGdp')} tags={tagsFor(s.spendGdp, est ? ['Estimate'] : [])} />
            ) : (
              <Missing label="Share of GDP" note="No figure published." />
            )}
            {s?.personnel ? (
              <Stat label="Active personnel" value={num(s.personnel.value)} unit="Persons, incl. paramilitary" fig={s.personnel} source="IISS via World Bank" href={SRC.wbPers.url} rank={rankOf(c.iso3, 'personnel')} tags={tagsFor(s.personnel, ['Estimate'])} />
            ) : (
              <Missing label="Active personnel" note="No IISS estimate in the World Bank series." />
            )}
            <Missing label="Reserve personnel" note="Not included in the open datasets used here. Reserve figures are published by the IISS Military Balance (subscription), so WARFRONT does not reproduce them." />
          </div>
          <p className="mono-sm mt-2 max-w-3xl leading-relaxed text-steel">
            Each figure is the most recent year available, which can differ between countries and metrics. Ranks only compare countries that report the
            metric; they are not an overall measure of military capability. Annual data — not real-time.
          </p>
        </div>
      </section>

      {s && s.trend.length > 1 && (
        <section className="border-t border-[var(--line)] bg-ink-1 py-[clamp(56px,8vw,112px)]" aria-labelledby="trend-h">
          <div className="wrap grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 id="trend-h" className="font-display text-[clamp(32px,3vw,52px)] leading-none">Expenditure over a decade</h2>
              <div className="mt-8">
                <TrendChart data={s.trend} name={c.name} />
              </div>
            </div>
            <div className="lg:col-span-4 lg:col-start-9">
              <h2 className="font-display text-[clamp(32px,3vw,52px)] leading-none">Within {c.region}</h2>
              {s.spendUsd && regionTotal > 0 && (
                <p className="mt-4 text-[15px] text-sand">
                  {c.name} accounts for <span className="text-paper">{((s.spendUsd.value / regionTotal) * 100).toFixed(1)}%</span> of reported expenditure among {peers.length} reporting countries in {c.region} (latest year for each).
                </p>
              )}
              <ol className="mt-6">
                {shownPeers.map(({ w, s: ps }) => {
                  const self = w.iso3 === c.iso3;
                  return (
                    <li key={w.iso3} className="border-b border-[var(--line)] py-2.5">
                      <div className="flex items-baseline justify-between gap-3">
                        {self ? <span className="text-[15px] text-signal">{w.name}</span> : <Link href={countryPath(w.iso3)} className="link-u text-[15px] text-sand hover:text-paper">{w.name}</Link>}
                        <span className="mono-sm tabular-nums text-steel">{usdShort(ps!.spendUsd!.value)} · {ps!.spendUsd!.year}</span>
                      </div>
                      <span className="mt-1.5 block h-[3px] bg-[var(--line)]">
                        <span className={cls('block h-full', self ? 'bg-signal' : 'bg-moss')} style={{ width: `${(ps!.spendUsd!.value / peerMax) * 100}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>
      )}

      {/* Chapters */}
      <section className="paper py-[clamp(56px,8vw,112px)]" aria-labelledby="profile-h">
        <div className="wrap">
          <div className="grid gap-6 pb-8 md:grid-cols-12">
            <div className="md:col-span-7">
              <p className="mono text-[#5b5f57]">{p ? 'Editorial overview' : 'Information availability'}</p>
              <h2 id="profile-h" className="display mt-3 text-[clamp(44px,5vw,90px)]">Force profile</h2>
            </div>
            <p className="mono-sm leading-relaxed text-[#61655c] md:col-span-4 md:col-start-9 md:self-end">
              Qualitative, compiled from public references. Not an inventory: WARFRONT does not publish equipment counts, deployments or basing. Linked
              entries are from the WARFRONT library, not a list of what {c.name} operates.
            </p>
          </div>
          <Chapter n="01" title="Organisation" text={p?.overview} fallback={`No organisational overview has been written for ${c.name}.`} empty={!p} />
          <Chapter n="02" title="Air force" text={p?.air} items={byDomain('air')} fallback={`No air force overview has been written for ${c.name}.`} empty={!p} />
          <Chapter n="03" title="Navy" text={p?.naval} items={byDomain('naval')} fallback={c.landlocked ? `${c.name} is landlocked; no naval overview has been written.` : `No naval overview has been written for ${c.name}.`} empty={!p} />
          <Chapter n="04" title="Land forces" text={p?.land} items={byDomain('land')} fallback={p ? `A land forces overview for ${c.name} has not been written yet.` : `No land forces overview has been written for ${c.name}.`} empty />
          <Chapter n="05" title="Defence technology" items={byDomain('systems')} text={p?.industry?.length ? `Publicly known defence-industrial organisations include ${p.industry.join(', ')}.` : undefined} fallback={`No defence technology or industry overview has been written for ${c.name}.`} empty />
          {p && (
            <section className="grid gap-6 border-t border-[var(--line-dark)] py-10 md:grid-cols-12" aria-label="Capability categories">
              <div className="md:col-span-4">
                <p className="mono-sm text-[#5b5f57]">06</p>
                <h3 className="mt-2 font-display text-[clamp(34px,3vw,52px)] leading-none">Capability categories</h3>
              </div>
              <ul className="flex flex-wrap content-start gap-2 md:col-span-8">
                {p.inventory.map((x) => (
                  <li key={x} className="mono-sm border border-[var(--line-dark)] px-3 py-1.5 text-[#3e423b]">{x}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </section>

      {operates.length > 0 && (
        <section className="border-t border-[var(--line)] bg-ink-0 py-[clamp(56px,8vw,112px)]" aria-labelledby="ops-h">
          <div className="wrap grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="mono text-steel">From the library</p>
              <h2 id="ops-h" className="display mt-3 text-[clamp(40px,4.4vw,76px)]">What it operates</h2>
              <p className="mono-sm mt-5 max-w-sm leading-relaxed text-steel">
                Library entries that list {c.name} as an operator, at country level only — no numbers, units or locations. Most operator lists come from
                Wikipedia and have not been cross-checked; “former” means no longer in service.
              </p>
            </div>
            <div className="md:col-span-8">
              {featured.length > 0 && (
                <ul className="mb-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {featured.map((o) => (
                    <li key={o.slug}>
                      <Link href={`/technology/${o.domain}/${o.slug}`} className="lib-card group relative block overflow-hidden border border-[var(--line)] bg-ink-0" data-cursor="card" data-cursor-label="Open">
                        <Plate id={o.image} alt="" sizes="(min-width:1024px) 16vw, 45vw" className="aspect-[4/5]" imgClassName="transition-transform duration-[900ms] group-hover:scale-[1.06]" />
                        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-0 via-ink-0/20 to-transparent" />
                        <span className="absolute inset-x-0 bottom-0 p-3">
                          <span className="mono-sm block text-signal">{o.role === 'primary' ? 'Built here' : o.category}</span>
                          <span className="mt-1 block font-display text-[20px] leading-[1.05] text-paper">{o.name}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <div className="grid gap-10 sm:grid-cols-2">
              {(['air', 'naval', 'land', 'systems'] as const).map((d) => {
                const rows = operates.filter((o) => o.domain === d);
                if (!rows.length) return null;
                return (
                  <div key={d}>
                    <h3 className="mono text-steel">
                      {domainById(d)?.title ?? d} <span className="opacity-60">· {rows.length}</span>
                    </h3>
                    <ul className="mt-3 border-t border-[var(--line)]">
                      {rows.map((o) => (
                        <li key={o.slug} className="border-b border-[var(--line)]">
                          <Link href={`/technology/${o.domain}/${o.slug}`} className="group flex items-baseline justify-between gap-3 py-2.5">
                            <span className="text-[16px] text-paper group-hover:text-signal">{o.name}</span>
                            <span className="mono-sm shrink-0 text-steel">
                              {o.category}
                              {o.role === 'former' ? ' · former' : o.role === 'primary' ? ' · origin' : ''}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* History */}
      <section className="bg-ink-1 py-[clamp(56px,8vw,112px)]" aria-labelledby="hist-h">
        <div className="wrap grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="mono text-steel">Military history</p>
            <h2 id="hist-h" className="display mt-3 text-[clamp(40px,4.4vw,76px)]">In the timeline</h2>
          </div>
          <div className="md:col-span-8">
            {events.length ? (
              <ol className="border-l border-[var(--line)]">
                {events.map((e) => (
                  <li key={e.title} className="relative pb-8 pl-8">
                    <span className="absolute -left-[4px] top-2 h-2 w-2 bg-signal" />
                    <p className="mono-sm text-steel">{e.date} · {e.era.name}</p>
                    <p className="mt-1 font-display text-[26px] leading-tight">{e.title}</p>
                    <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-sand">{e.text}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[15px] leading-relaxed text-sand">{c.name} is not yet mentioned in the WARFRONT history timeline.{p ? '' : ' No historical overview has been written.'}</p>
            )}
            <Link href="/history" className="mono-sm link-u mt-4 inline-block text-sand hover:text-paper">The full history of warfare →</Link>
          </div>
        </div>
      </section>

      <ConflictRecord name={c.name} record={conflictsFor(c.iso3)} />
      <ViolenceRecord name={c.name} v={violenceFor(c.iso3)} />
      {nuclear && <NuclearPanel row={nuclear} />}

      {neighbours.length > 0 && (
        <section className="border-t border-[var(--line)] bg-ink-0 py-12" aria-labelledby="nb-h">
          <div className="wrap">
            <h2 id="nb-h" className="mono text-steel">Shares a land border with</h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {neighbours.map((n) => (
                <li key={n.iso3}>
                  <Link href={countryPath(n.iso3)} className="chip inline-flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={flagSrc(n.iso2)} alt="" width={16} height={12} loading="lazy" className="h-[10px] w-[14px] object-cover" />
                    {n.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="border-t border-[var(--line)] bg-ink-0 py-14">
        <div className="wrap grid gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <Sources className="text-paper" title="Sources" sources={sources} />
            <p className="mono-sm mt-4 text-steel">Last verified {VERIFIED} · World Bank WDI updated {DATA_META.wbLastUpdated}</p>
          </div>
          <nav aria-label={`More countries in ${c.region}`} className="grid grid-cols-2 gap-6 md:col-span-5 md:col-start-8">
            <Link href={countryPath(prev.iso3)} className="group">
              <p className="mono-sm text-steel">← {c.region}</p>
              <p className="mt-1 font-display text-[28px] leading-none group-hover:text-signal">{prev.name}</p>
            </Link>
            <Link href={countryPath(next.iso3)} className="group text-right">
              <p className="mono-sm text-steel">{c.region} →</p>
              <p className="mt-1 font-display text-[28px] leading-none group-hover:text-signal">{next.name}</p>
            </Link>
          </nav>
        </div>
      </section>
    </article>
  );
}
