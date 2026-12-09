import { Discover } from '@/components/experience/Toaster';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Plate, Credit } from '@/components/ui/Plate';
import { Sources, Refs } from '@/components/ui/Sources';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { TECH, techBySlug } from '@/data/tech';
import { libraryEntry, type LibraryEntry } from '@/data/library';
import { domainById } from '@/data/domains';
import { TRIO, TRIO_SLUGS } from '@/data/fighters';
import { BY_ISO3 } from '@/data/world';
import { DriftPlate } from '@/components/ui/DriftPlate';
import { TrioCompare } from '@/components/showpieces/TrioCompare';
import { Glossed } from '@/components/ui/Glossed';
import { cls } from '@/lib/format';
import { GalleryViewer, type GalleryItem } from '@/components/ui/GalleryViewer';
import { getImage, srcSet, defaultSrc } from '@/lib/images';
import { JsonLd, breadcrumbs, abs } from '@/lib/jsonld';

// Every valid param is prerendered by generateStaticParams; unknown params 404. Blocking is acceptable here.
export const instant = false;

export function generateStaticParams() {
  return TECH.map((t) => ({ domain: t.domain, slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<'/technology/[domain]/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const t = techBySlug(slug);
  return t ? { title: t.name, description: t.summary, alternates: { canonical: `/technology/${t.domain}/${t.slug}` } } : {};
}

const STATUS_LABEL: Record<string, string> = {
  prototype: 'Prototype',
  'in-production': 'In production',
  'in-service': 'In service',
  retired: 'Retired',
  cancelled: 'Cancelled',
  museum: 'Museum',
};
const QTY_LABEL = { number_built: 'Number built', number_planned: 'Number planned', unit_cost: 'Unit cost' } as const;

/**
 * Key specifications per domain. On a verified entry, any of these without a two-source figure is shown as "—", so a
 * reader can tell "no reliable public figure" apart from "not covered". Armament is skipped for unarmed vehicles.
 */
const KEY_SPECS: Record<string, string[]> = {
  air: ['Crew', 'Length', 'Wingspan', 'Max take-off weight', 'Max speed', 'Entered service'],
  naval: ['Displacement', 'Length', 'Beam', 'Propulsion', 'Speed', 'Complement', 'Entered service'],
  land: ['Crew', 'Weight', 'Length', 'Main armament', 'Engine', 'Speed (road)', 'Range (road)', 'Entered service'],
  systems: [],
};
const UNARMED = new Set(['engineering', 'logistics']);

/** Up to four headline figures for the strip under the hero, picked by domain from the entry's own specs. */
const GLANCE: Record<string, string[][]> = {
  air: [['Max speed'], ['Combat radius', 'Ferry range'], ['Crew'], ['Engines', 'Engine']],
  naval: [['Displacement'], ['Length'], ['Speed'], ['Complement', 'Ships']],
  land: [['Weight'], ['Main armament', 'Calibre'], ['Crew'], ['Speed (road)', 'Range (road)']],
  systems: [['Role'], ['Platforms', 'Coverage', 'Orbit'], ['Developer', 'Operator'], ['Range class', 'Layer']],
};

/** "In excess of 30 kn (55.6 km/h); 2 shafts…" → "In excess of 30 kn": first clause, no bracketed conversion, kept short. */
function shortValue(v: string) {
  let s = v.split(/;\s/)[0].replace(/\s*\([^)]*\)/g, '').trim();
  if (s.length > 26) s = s.slice(0, 25).replace(/[\s,·-]+\S*$/, '') + '…';
  return s;
}

function atAGlance(e: LibraryEntry) {
  const byLabel = new Map(e.specs.map((s) => [s.label, s.value]));
  // The year means whatever the milestone says it means (first flight, commissioning, start of construction…).
  const m = e.milestone.toLowerCase();
  const yearLabel = /first flight|flew/.test(m) ? 'First flight' : /commission/.test(m) ? 'Commissioned' : /construction|laid down/.test(m) ? 'Construction began' : /launch/.test(m) ? 'Launched' : /shown|unveiled/.test(m) ? 'First shown' : /production/.test(m) ? 'Production from' : 'Entered service';
  const out: { label: string; value: string; full: string }[] = [{ label: yearLabel, value: String(e.year || '—'), full: e.milestone }];
  for (const group of GLANCE[e.domain] ?? []) {
    const label = group.find((l) => byLabel.has(l) && byLabel.get(l) !== '—');
    if (label) out.push({ label, value: shortValue(byLabel.get(label)!), full: byLabel.get(label)! });
    if (out.length === 4) break;
  }
  // a strip of just the year says little: show it only when at least two figures exist
  return out.length >= 3 ? out : [];
}

export default async function TechDetail({ params }: PageProps<'/technology/[domain]/[slug]'>) {
  const { domain, slug } = await params;
  const e = libraryEntry(slug);
  if (!e || e.domain !== domain) notFound();
  const d = domainById(e.domain)!;
  const wikiSource = e.sources.find((s) => s.url.includes('wikipedia.org'));
  const siblings = TECH.filter((x) => x.domain === e.domain).sort((a, b) => a.year - b.year);
  const i = siblings.findIndex((x) => x.slug === e.slug);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const linked = e.links.filter((l) => l.kind === 'related').map((l) => techBySlug(l.slug)).filter((x) => !!x);
  const related = linked.length ? linked : siblings.filter((x) => x.category === e.category && x.slug !== e.slug).slice(0, 3);
  const primaryAlt = e.images.find((im) => im.isPrimary)?.alt ?? e.name;
  const seen = new Set<string>(); // gloss each term once per page

  const facts: { label: string; value: string; estimate?: boolean; refs?: number[]; note?: string }[] = [
    { label: 'Country of origin', value: e.country },
    ...(e.manufacturer ? [{ label: 'Manufacturer', value: e.manufacturer }] : []),
    ...(e.builders?.length ? [{ label: 'Builders', value: e.builders.join(' · ') }] : []),
    ...(e.status ? [{ label: 'Status', value: STATUS_LABEL[e.status] ?? e.status }] : []),
    { label: 'Milestone', value: e.milestone },
    ...e.quantities.map((q) => ({ label: QTY_LABEL[q.kind], value: `${q.value}${q.label ? ` (${q.label})` : ''}`, estimate: q.estimate, refs: q.sourceRef != null ? [q.sourceRef] : undefined, note: `as of ${q.asOf}` })),
    ...e.specs.map((s) => ({ ...s, note: [s.note, s.asOf && `as of ${s.asOf}`].filter(Boolean).join(' · ') || undefined })),
  ];
  if (e.lastVerified) {
    const have = new Set(e.specs.map((s) => s.label.replace(/^Engines$/, 'Engine')));
    for (const label of KEY_SPECS[e.domain] ?? []) {
      if (have.has(label) || (label === 'Main armament' && UNARMED.has(e.subcategory ?? ''))) continue;
      facts.push({ label, value: '—', note: 'No figure confirmed by two sources' });
    }
  }

  const glance = atAGlance(e);

  return (
    <article>
      <JsonLd data={breadcrumbs(['Technology', '/technology'], [d.title, `/technology/${d.id}`], [e.name, `/technology/${e.domain}/${e.slug}`])} />
      <Discover kind="tech" id={`${e.domain}/${e.slug}`} />
      <header className="relative min-h-[88svh] overflow-hidden bg-ink-0">
        <DriftPlate id={e.image} alt={primaryAlt} bank={e.domain === 'air'} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-0 via-ink-0/30 to-ink-0/50" />
        <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
        <div className="wrap relative flex min-h-[88svh] flex-col justify-end pb-12 pt-[calc(var(--nav-h)+40px)]">
          <nav aria-label="Breadcrumb" className="mono-sm mb-auto flex flex-wrap gap-2 text-sand">
            <Link href="/technology" className="link-u">Technology</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/technology/${d.id}`} className="link-u">{d.title}</Link>
            <span aria-hidden="true">/</span>
            <span className="text-paper" aria-current="page">{e.name}</span>
          </nav>
          <p className="mono text-signal">{e.category} · {e.country}</p>
          <h1 className="display mt-3 text-[clamp(52px,9vw,170px)]">{e.name}</h1>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
            <p className="mono-sm text-sand">{e.milestone}{e.manufacturer && ` · ${e.manufacturer}`}</p>
            <div className="flex items-center gap-6">
              <BookmarkButton id={`tech:${e.slug}`} label={e.name} />
              <Credit id={e.image} />
            </div>
          </div>
        </div>
      </header>

      {glance.length > 0 && (
        <section aria-label="At a glance" className="border-b border-[var(--line)] bg-ink-0">
          <dl className="wrap grid grid-cols-2 md:grid-cols-4">
            {glance.map((g, k) => (
              <div key={g.label} className={cls('border-[var(--line)] py-6 md:py-8', k % 2 === 1 && 'border-l pl-5', k >= 2 && 'border-t md:border-t-0', k > 0 && 'md:border-l md:pl-6')}>
                <dt className="mono-sm text-steel">{g.label}</dt>
                <dd className="mt-2 font-display text-[clamp(26px,2.6vw,40px)] leading-[1.05] text-paper" title={g.full}>
                  {g.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="bg-ink-0 py-[clamp(56px,8vw,112px)]">
        <div className="wrap grid gap-14 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <p className="dropcap font-display text-[clamp(24px,2.2vw,36px)] leading-[1.2]"><Glossed text={e.summary} seen={seen} /></p>
            {e.description && e.description.length > 0 && (
              <div className="mt-10 max-w-[64ch] space-y-5 text-[17px] leading-relaxed text-sand">
                {e.description.map((p) => (
                  <p key={p.slice(0, 40)}><Glossed text={p} seen={seen} /></p>
                ))}
                {!e.lastVerified && wikiSource && (
                  <p className="mono-sm text-steel">
                    Text from{' '}
                    <a href={wikiSource.url} target="_blank" rel="noopener noreferrer" className="link-u hover:text-paper">
                      Wikipedia
                    </a>
                    , available under{' '}
                    <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="link-u hover:text-paper">
                      CC BY-SA 4.0
                    </a>
                    .
                  </p>
                )}
              </div>
            )}
            <h2 className="mono mt-14 text-steel">Historical significance</h2>
            <p className="mt-4 max-w-[64ch] text-[17px] leading-relaxed text-sand"><Glossed text={e.significance} seen={seen} /></p>
            {e.facts && e.facts.length > 0 && (
              <>
                <h2 className="mono mt-12 text-steel">Notes</h2>
                <ul className="mt-4 space-y-4">
                  {e.facts.map((f) => (
                    <li key={f} className="border-l-2 border-signal pl-4 text-[16px] leading-relaxed text-sand"><Glossed text={f} seen={seen} /></li>
                  ))}
                </ul>
              </>
            )}
            {(e.armamentTypes?.length || e.sensors?.length) ? (
              <div className="mt-12 grid gap-10 sm:grid-cols-2">
                {e.armamentTypes?.length ? <TypeList title="Armament (types)" items={e.armamentTypes} /> : null}
                {e.sensors?.length ? <TypeList title="Sensors" items={e.sensors} /> : null}
              </div>
            ) : null}
            {e.combatHistory.length > 0 && (
              <>
                <h2 className="mono mt-12 text-steel">Documented service history</h2>
                <ol className="mt-4 space-y-5">
                  {e.combatHistory.map((c) => (
                    <li key={c.conflict + c.years} className="border-l-2 border-[var(--line)] pl-4">
                      <p className="text-[16px] text-paper">{c.conflict} <span className="mono-sm text-steel">· {c.years}</span><Refs refs={c.refs} /></p>
                      <p className="mt-1 text-[15px] leading-relaxed text-sand">{c.summary}</p>
                    </li>
                  ))}
                </ol>
              </>
            )}
            <Sources sources={e.sources} className="mt-14" />
          </div>

          <aside className="min-w-0 lg:col-span-4 lg:col-start-9">
            <div data-lenis-prevent className="lg:sticky lg:top-[calc(var(--nav-h)+24px)] lg:max-h-[calc(100svh-var(--nav-h)-48px)] lg:overflow-y-auto lg:pr-2 lg:[scrollbar-width:thin]">
              <h2 className="mono text-steel">Documented specifications</h2>
              <dl className="mt-4 border-t border-[var(--line)]">
                {facts.map((s) => (
                  <div key={s.label} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-[var(--line)] py-3">
                    <dt className="mono-sm pt-1 text-steel">{s.label}</dt>
                    <dd className="min-w-0 text-[15px]">
                      {s.value}
                      <Refs refs={s.refs} />
                      {s.estimate && <span className="tag-est ml-1">Estimate</span>}
                      {s.note && <span className="mono-sm mt-0.5 block text-steel">{s.note}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mono-sm mt-4 leading-relaxed text-steel">
                Only publicly documented figures are shown. “—” or omission means no reliable public figure. Estimates are labelled.{' '}
                {e.lastVerified
                  ? `Every figure checked against at least two sources (numbers in brackets), last verified ${e.lastVerified}.`
                  : 'Figures on this entry are taken from the public sources listed (mostly Wikipedia) and have not been cross-checked against a second source.'}
              </p>
            </div>
          </aside>
        </div>
      </div>

      <DossierSections e={e} seen={seen} />
      {TRIO_SLUGS.has(e.slug) && <TrioCompare jets={TRIO} current={e.slug} />}

      {related.length > 0 && (
        <section className="border-t border-[var(--line)] bg-ink-1 py-16" aria-labelledby="rel-h">
          <div className="wrap">
            <h2 id="rel-h" className="mono text-steel">{linked.length ? 'Related entries' : `Related — ${e.category}`}</h2>
            <ul className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.slug} className="group">
                  <Link href={`/technology/${r.domain}/${r.slug}`}>
                    <Plate id={r.image} alt={r.name} sizes="33vw" className="aspect-[16/10]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                    <p className="mt-3 font-display text-[28px] leading-none">{r.name}</p>
                    <p className="mono-sm mt-2 text-steel">{r.country} · {r.milestone}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <nav aria-label="Adjacent entries" className="grid border-t border-[var(--line)] bg-ink-0 sm:grid-cols-2">
        {prev ? (
          <Link href={`/technology/${prev.domain}/${prev.slug}`} className="group wrap block py-10 sm:border-r sm:border-[var(--line)]">
            <p className="mono-sm text-steel">← Earlier · {prev.year}</p>
            <p className="mt-2 font-display text-[clamp(28px,3vw,48px)] leading-none group-hover:text-signal">{prev.name}</p>
          </Link>
        ) : <span />}
        {next ? (
          <Link href={`/technology/${next.domain}/${next.slug}`} className="group wrap block py-10 text-right">
            <p className="mono-sm text-steel">Later · {next.year} →</p>
            <p className="mt-2 font-display text-[clamp(28px,3vw,48px)] leading-none group-hover:text-signal">{next.name}</p>
          </Link>
        ) : <span />}
      </nav>
    </article>
  );
}

function TypeList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2 className="mono text-steel">{title}</h2>
      <ul className="mt-3 space-y-1.5 text-[15px] text-sand">
        {items.map((a) => (
          <li key={a} className="border-b border-[var(--line)] pb-1.5">{a}</li>
        ))}
      </ul>
    </div>
  );
}

const FATE_LABEL: Record<string, string> = { building: 'Building', active: 'Active', reserve: 'Reserve', decommissioned: 'Decommissioned', lost: 'Lost', museum: 'Museum ship' };

/** Plain data for the client-side photo viewer (the manifest itself stays on the server). */
function galleryItem(key: string, alt: string): GalleryItem {
  const im = getImage(key);
  return { key, src: defaultSrc(key), srcSet: srcSet(key), w: im.local.w, h: im.local.h, alt, caption: alt, credit: im.credit, license: im.license, page: im.page };
}

/** Operators beyond this many are tucked behind a "show all" disclosure so long lists stay readable. */
const OPERATORS_SHOWN = 12;

function OperatorRow({ o }: { o: LibraryEntry['operators'][number] }) {
  const c = BY_ISO3[o.iso3];
  if (!c) return null;
  return (
    <li>
      <Link href={`/countries/${c.slug}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 border border-current/20 px-3 py-2 text-[14px] hover:border-current/60">
        {/* eslint-disable-next-line @next/next/no-img-element -- static flag SVG */}
        <img src={`/flags/${c.iso2}.svg`} alt="" width={20} height={15} loading="lazy" className="h-[13px] w-[18px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,.15)]" />
        <span>{c.name}</span>
        {o.service && <span className="opacity-70">· {o.service}</span>}
        <span className="mono-sm opacity-60">· {o.role === 'primary' ? 'primary operator' : o.role === 'former' ? 'former operator' : 'operator'}{o.years ? `, ${o.years}` : ''}</span>
        {o.ordered && <span className="mono-sm opacity-60">· ordered {o.ordered.value} (as of {o.ordered.asOf})</span>}
        {o.inService && (
          <span className="mono-sm opacity-60">
            · in service {o.inService.value} (as of {o.inService.asOf}){o.inService.estimate ? ' — estimate' : ''}
          </span>
        )}
        {o.notes && <span className="mono-sm opacity-60">· {o.notes}</span>}
      </Link>
    </li>
  );
}

/** Milestones, variants, operators, ships and gallery — shown only when the entry has them (backend/data/equipment). */
function DossierSections({ e, seen }: { e: LibraryEntry; seen: Set<string> }) {
  const gallery = e.images.filter((im) => !im.isPrimary);
  const hasDossier = e.milestones.length > 0 || e.variants.length > 0 || e.operators.length > 0;
  return (
    <>
      {hasDossier && (
        <section className="paper border-t border-[var(--line)] py-[clamp(56px,8vw,112px)]" aria-labelledby="dossier-h">
          <div className="wrap grid gap-14 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              <p className="mono opacity-60">Dossier</p>
              <h2 id="dossier-h" className="display mt-3 text-[clamp(40px,4.4vw,76px)]">
                Milestones
              </h2>
              {e.milestones.length ? (
                <ol className="relative mt-8 border-l border-current/20">
                  {e.milestones.map((m) => (
                    <li key={m.date + m.text} className="relative pb-7 pl-6 last:pb-0">
                      <span aria-hidden="true" className="absolute -left-[5px] top-[7px] h-[9px] w-[9px] rounded-full bg-[var(--alert)]" />
                      <p className="mono-sm opacity-60">{m.date}</p>
                      <p className="mt-1 max-w-[52ch] text-[16px] leading-relaxed"><Glossed text={m.text} seen={seen} /></p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-6 opacity-60">—</p>
              )}
            </div>
            <div className="min-w-0 lg:col-span-5 lg:col-start-8">
              {e.variants.length > 0 && (
                <>
                  <h2 className="mono opacity-60">Variants</h2>
                  <dl className="mt-4 border-t border-current/15">
                    {e.variants.map((v) => (
                      <div key={v.name} className="border-b border-current/15 py-4">
                        <dt className="font-display text-[26px] leading-none">
                          {v.name} {v.years && <span className="mono-sm align-middle opacity-60">{v.years}</span>}
                        </dt>
                        <dd className="mt-2 text-[15px] leading-relaxed opacity-80"><Glossed text={v.note} seen={seen} /></dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}

              {e.operators.length > 0 && (
                <>
                  <h2 className={cls('mono opacity-60', e.variants.length > 0 && 'mt-12')}>Operators</h2>
                  <ul className="mt-4 space-y-2">
                    {e.operators.slice(0, OPERATORS_SHOWN).map((o) => (
                      <OperatorRow key={o.iso3 + (o.service ?? '')} o={o} />
                    ))}
                  </ul>
                  {e.operators.length > OPERATORS_SHOWN && (
                    <details className="mt-2">
                      <summary className="mono-sm cursor-pointer py-2 opacity-70 hover:opacity-100">
                        Show all {e.operators.length} operators
                      </summary>
                      <ul className="mt-2 space-y-2">
                        {e.operators.slice(OPERATORS_SHOWN).map((o) => (
                          <OperatorRow key={o.iso3 + (o.service ?? '')} o={o} />
                        ))}
                      </ul>
                    </details>
                  )}
                  <p className="mono-sm mt-4 leading-relaxed opacity-60">
                    {e.operatorsNote ?? 'Operators at country level.'} Quantities are shown only where an official source states them.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {e.ships.length > 0 && <ShipList e={e} />}

      {gallery.length > 0 && (
        <section className="border-t border-[var(--line)] bg-ink-0 py-[clamp(56px,8vw,112px)]" aria-label={`${e.name} photographs`}>
          <GalleryViewer label={`${e.name} photographs`} items={gallery.map((g) => galleryItem(g.key, g.alt ?? e.name))} />
        </section>
      )}
    </>
  );
}

/** Ships of a naval class. Long lists stay compact: a table that scrolls sideways on small screens. */
function ShipList({ e }: { e: LibraryEntry }) {
  return (
    <section className="border-t border-[var(--line)] bg-ink-1 py-[clamp(56px,8vw,112px)]" aria-labelledby="ships-h">
      <div className="wrap">
        <p className="mono text-steel">The class</p>
        <h2 id="ships-h" className="display mt-3 text-[clamp(36px,4vw,64px)]">
          {e.ships.length} ship{e.ships.length === 1 ? '' : 's'}
        </h2>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-[14px]">
            <thead className="mono-sm text-steel">
              <tr className="border-b border-[var(--line)]">
                <th scope="col" className="py-2 pr-4 font-normal">Ship</th>
                <th scope="col" className="py-2 pr-4 font-normal">Pennant</th>
                <th scope="col" className="py-2 pr-4 font-normal">Commissioned</th>
                <th scope="col" className="py-2 pr-4 font-normal">Status</th>
                <th scope="col" className="py-2 font-normal">Note</th>
              </tr>
            </thead>
            <tbody>
              {e.ships.map((s) => (
                <tr key={s.name + (s.pennant ?? '')} className="border-b border-[var(--line)]">
                  <th scope="row" className="py-2 pr-4 font-normal text-paper">
                    {s.name}
                    {s.isLead && <span className="mono-sm ml-2 text-steel">lead ship</span>}
                    {s.flight && <span className="mono-sm ml-2 text-steel">{s.flight}</span>}
                  </th>
                  <td className="mono-sm py-2 pr-4 text-sand">{s.pennant ?? '—'}</td>
                  <td className="py-2 pr-4 text-sand">{s.commissioned ?? '—'}</td>
                  <td className="py-2 pr-4 text-sand">{s.fate ? FATE_LABEL[s.fate] : '—'}</td>
                  <td className="py-2 text-steel">{s.note ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
