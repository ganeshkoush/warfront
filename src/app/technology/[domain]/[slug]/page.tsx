import { Discover } from '@/components/experience/Toaster';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Plate, Credit } from '@/components/ui/Plate';
import { Sources } from '@/components/ui/Sources';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { TECH, techBySlug } from '@/data/tech';
import { domainById } from '@/data/domains';
import { dossierFor, TRIO, TRIO_SLUGS, DOSSIER_READ, type Dossier } from '@/data/fighters';
import { BY_ISO3 } from '@/data/world';
import { DriftPlate } from '@/components/ui/DriftPlate';
import { TrioCompare } from '@/components/showpieces/TrioCompare';
import { Glossed } from '@/components/ui/Glossed';

// Every valid param is prerendered by generateStaticParams; unknown params 404. Blocking is acceptable here.
export const instant = false;

export function generateStaticParams() {
  return TECH.map((t) => ({ domain: t.domain, slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<'/technology/[domain]/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const t = techBySlug(slug);
  return t ? { title: t.name, description: t.summary } : {};
}

export default async function TechDetail({ params }: PageProps<'/technology/[domain]/[slug]'>) {
  const { domain, slug } = await params;
  const t = techBySlug(slug);
  if (!t || t.domain !== domain) notFound();
  const d = domainById(t.domain)!;
  const siblings = TECH.filter((x) => x.domain === t.domain).sort((a, b) => a.year - b.year);
  const i = siblings.findIndex((x) => x.slug === t.slug);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const related = siblings.filter((x) => x.category === t.category && x.slug !== t.slug).slice(0, 3);
  const dossier = dossierFor(t.slug);
  const seen = new Set<string>(); // gloss each term once per page

  return (
    <article>
      <Discover kind="tech" id={`${t.domain}/${t.slug}`} />
      <header className="relative min-h-[88svh] overflow-hidden bg-ink-0">
        <DriftPlate id={t.image} alt={t.name} bank={t.domain === 'air'} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-0 via-ink-0/30 to-ink-0/50" />
        <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
        <div className="wrap relative flex min-h-[88svh] flex-col justify-end pb-12 pt-[calc(var(--nav-h)+40px)]">
          <nav aria-label="Breadcrumb" className="mono-sm mb-auto flex flex-wrap gap-2 text-sand">
            <Link href="/technology" className="link-u">Technology</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/technology/${d.id}`} className="link-u">{d.title}</Link>
            <span aria-hidden="true">/</span>
            <span className="text-paper" aria-current="page">{t.name}</span>
          </nav>
          <p className="mono text-signal">{t.category} · {t.country}</p>
          <h1 className="display mt-3 text-[clamp(52px,9vw,170px)]">{t.name}</h1>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
            <p className="mono-sm text-sand">{t.milestone}{t.manufacturer && ` · ${t.manufacturer}`}</p>
            <div className="flex items-center gap-6">
              <BookmarkButton id={`tech:${t.slug}`} label={t.name} />
              <Credit id={t.image} />
            </div>
          </div>
        </div>
      </header>

      <div className="bg-ink-0 py-[clamp(56px,8vw,112px)]">
        <div className="wrap grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="dropcap font-display text-[clamp(24px,2.2vw,36px)] leading-[1.2]"><Glossed text={t.summary} seen={seen} /></p>
            <h2 className="mono mt-14 text-steel">Historical significance</h2>
            <p className="mt-4 max-w-[64ch] text-[17px] leading-relaxed text-sand"><Glossed text={t.significance} seen={seen} /></p>
            {t.facts && t.facts.length > 0 && (
              <>
                <h2 className="mono mt-12 text-steel">Notes</h2>
                <ul className="mt-4 space-y-4">
                  {t.facts.map((f) => (
                    <li key={f} className="border-l-2 border-signal pl-4 text-[16px] leading-relaxed text-sand"><Glossed text={f} seen={seen} /></li>
                  ))}
                </ul>
              </>
            )}
            <Sources sources={t.sources} className="mt-14" />
          </div>

          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="lg:sticky lg:top-[calc(var(--nav-h)+24px)]">
              <h2 className="mono text-steel">Documented specifications</h2>
              <dl className="mt-4 border-t border-[var(--line)]">
                {[{ label: 'Country of origin', value: t.country }, ...(t.manufacturer ? [{ label: 'Manufacturer', value: t.manufacturer }] : []), { label: 'Milestone', value: t.milestone }, ...t.specs].map((s) => (
                  <div key={s.label} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-[var(--line)] py-3">
                    <dt className="mono-sm pt-1 text-steel">{s.label}</dt>
                    <dd className="text-[15px]">
                      {s.value} {'estimate' in s && s.estimate && <span className="tag-est ml-1">Estimate</span>}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mono-sm mt-4 leading-relaxed text-steel">
                Only publicly documented figures are shown. “—” or omission means no reliable public figure. Estimates are labelled.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {dossier && <DossierSections name={t.name} d={dossier} seen={seen} />}
      {TRIO_SLUGS.has(t.slug) && <TrioCompare jets={TRIO} current={t.slug} />}

      {related.length > 0 && (
        <section className="border-t border-[var(--line)] bg-ink-1 py-16" aria-labelledby="rel-h">
          <div className="wrap">
            <h2 id="rel-h" className="mono text-steel">Related — {t.category}</h2>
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

/** Timeline, variants, operators and gallery for the flagship fighter pages (src/data/fighters.ts). */
function DossierSections({ name, d, seen }: { name: string; d: Dossier; seen: Set<string> }) {
  return (
    <>
      <section className="paper border-t border-[var(--line)] py-[clamp(56px,8vw,112px)]" aria-labelledby="dossier-h">
        <div className="wrap grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="mono opacity-60">Dossier · {d.status}</p>
            <h2 id="dossier-h" className="display mt-3 text-[clamp(40px,4.4vw,76px)]">
              Milestones
            </h2>
            <ol className="relative mt-8 border-l border-current/20">
              {d.timeline.map((m) => (
                <li key={m.date + m.text} className="relative pb-7 pl-6 last:pb-0">
                  <span aria-hidden="true" className="absolute -left-[5px] top-[7px] h-[9px] w-[9px] rounded-full bg-[var(--alert)]" />
                  <p className="mono-sm opacity-60">{m.date}</p>
                  <p className="mt-1 max-w-[52ch] text-[16px] leading-relaxed"><Glossed text={m.text} seen={seen} /></p>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <h2 className="mono opacity-60">Variants</h2>
            <dl className="mt-4 border-t border-current/15">
              {d.variants.map((v) => (
                <div key={v.name} className="border-b border-current/15 py-4">
                  <dt className="font-display text-[26px] leading-none">{v.name}</dt>
                  <dd className="mt-2 text-[15px] leading-relaxed opacity-80"><Glossed text={v.note} seen={seen} /></dd>
                </div>
              ))}
            </dl>

            <h2 className="mono mt-12 opacity-60">Operators</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {d.operators.map((o) => {
                const c = BY_ISO3[o.iso3];
                if (!c) return null;
                return (
                  <li key={o.iso3}>
                    <Link href={`/countries/${c.slug}`} className="flex items-center gap-2 border border-current/20 px-3 py-2 text-[14px] hover:border-current/60">
                      {/* eslint-disable-next-line @next/next/no-img-element -- static flag SVG */}
                      <img src={`/flags/${c.iso2}.svg`} alt="" width={20} height={15} className="h-[13px] w-[18px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,.15)]" />
                      <span>{c.name}</span>
                      {o.note && <span className="mono-sm opacity-60">· {o.note}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mono-sm mt-4 leading-relaxed opacity-60">
              {d.operatorsNote} Country level only. Read {DOSSIER_READ}.
            </p>
            <Sources sources={d.sources} className="mt-10" title="Dossier sources" />
          </div>
        </div>
      </section>

      {d.gallery.length > 0 && (
        <section className="border-t border-[var(--line)] bg-ink-0 py-[clamp(56px,8vw,112px)]" aria-label={`${name} photographs`}>
          <div className="wrap grid gap-10 md:grid-cols-2">
            {d.gallery.map((g, i) => (
              <figure key={g.image} className={i % 2 ? 'md:mt-24' : ''}>
                <Plate id={g.image} alt={g.caption} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[4/3]" imgClassName="transition-transform duration-[1.2s] hover:scale-[1.04]" />
                <figcaption className="mt-3">
                  <p className="text-[15px] text-sand">{g.caption}</p>
                  <Credit id={g.image} className="mt-1" />
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
