import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { Reveal } from '@/components/ui/Reveal';
import { Sources } from '@/components/ui/Sources';
import { AircraftExplorer } from '@/components/tech/AircraftExplorer';
import { NavalExplorer } from '@/components/tech/NavalExplorer';
import { LandEvolution } from '@/components/tech/LandEvolution';
import { SystemsIndex } from '@/components/tech/SystemsIndex';
import { RadarDiagram } from '@/components/tech/RadarDiagram';
import { DOMAINS, domainById } from '@/data/domains';
import { techByDomain } from '@/data/tech';
import { JsonLd, breadcrumbs } from '@/lib/jsonld';

// Every valid param is prerendered by generateStaticParams; unknown params 404. Blocking is acceptable here.
export const instant = false;

export function generateStaticParams() {
  return DOMAINS.map((d) => ({ domain: d.id }));
}

/** Search-friendly titles: the words people type ("military aircraft", "warships"), with the section name kept in the page. */
const DOMAIN_TITLES: Record<string, string> = {
  air: 'Military Aircraft: Fighters, Bombers, Helicopters & Drones',
  naval: 'Warships: Aircraft Carriers, Destroyers, Frigates & Submarines',
  land: 'Tanks & Armoured Vehicles: Military Land Systems',
  systems: 'Defence Technology: Radar, Satellites, EW & Cyber',
};

export async function generateMetadata({ params }: PageProps<'/technology/[domain]'>): Promise<Metadata> {
  const { domain } = await params;
  const d = domainById(domain);
  return d ? { title: DOMAIN_TITLES[d.id] ?? d.title, description: d.intro, alternates: { canonical: `/technology/${d.id}` } } : {};
}

export default async function DomainPage({ params }: PageProps<'/technology/[domain]'>) {
  const { domain } = await params;
  const d = domainById(domain);
  if (!d) notFound();
  const items = techByDomain(d.id);
  const idx = DOMAINS.findIndex((x) => x.id === d.id);
  const next = DOMAINS[(idx + 1) % DOMAINS.length];
  const [first, ...restTitle] = d.title.split(' ');

  return (
    <>
      <JsonLd data={breadcrumbs(['Technology', '/technology'], [d.title, `/technology/${d.id}`])} />
      <PageHeader kicker={`Chapter ${d.index} — Military technology`} title={first} italic={restTitle.join(' ')} intro={d.kicker} image={d.image} imageAlt={d.title} plate={`Chapter ${d.index}`} />

      <section className="bg-ink-0 py-[clamp(64px,9vw,128px)]">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <p className="mono text-steel">Introduction</p>
            <p className="dropcap mt-5 font-display text-[clamp(26px,2.3vw,40px)] leading-[1.18] text-paper">{d.intro}</p>
          </Reveal>
          <div className="lg:col-span-4 lg:col-start-9">
            <p className="mono text-steel">Did you know</p>
            <ul className="mt-5 space-y-5">
              {d.facts.map((f, i) => (
                <li key={i} className="border-l-2 border-signal pl-4 text-[15px] leading-relaxed text-sand">{f}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="wrap mt-20">
          <p className="mono text-steel">Historical context</p>
          <ol className="mt-6 grid gap-px bg-[var(--line)] md:grid-cols-3">
            {d.context.map((c, i) => (
              <li key={i} className="bg-ink-0 p-6 md:p-8">
                <span className="display text-[64px] leading-none text-olive">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-4 text-[15px] leading-relaxed text-sand">{c}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-ink-0 pb-20" aria-label={`${d.title} explorer`}>
        <div className="wrap mb-6 flex items-end justify-between">
          <h2 className="font-display text-[clamp(36px,4vw,64px)] leading-none">
            {d.id === 'air' && 'Aircraft explorer'}
            {d.id === 'naval' && 'Vessel register'}
            {d.id === 'land' && 'A century of armour'}
            {d.id === 'systems' && 'Concept index'}
          </h2>
          <span className="mono-sm text-steel">{items.length} entries</span>
        </div>
        {d.id === 'air' && <AircraftExplorer items={items} layout="grid" />}
        {d.id === 'naval' && <NavalExplorer items={items} />}
        {d.id === 'land' && <LandEvolution items={items} />}
        {d.id === 'systems' && (
          <div className="wrap grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-[calc(var(--nav-h)+32px)]">
                <RadarDiagram />
              </div>
            </div>
            <div className="lg:col-span-8">
              <SystemsIndex items={items} />
            </div>
          </div>
        )}
      </section>

      <section className="border-t border-[var(--line)] bg-ink-0 py-16">
        <div className="wrap grid gap-10 md:grid-cols-12">
          <Sources sources={d.sources} className="md:col-span-6" title="Chapter references" />
          <Link href={`/technology/${next.id}`} className="group md:col-span-5 md:col-start-8">
            <p className="mono-sm text-steel">Next chapter — {next.index}</p>
            <p className="display mt-2 text-[clamp(44px,5vw,88px)] transition-colors group-hover:text-signal">{next.title} →</p>
          </Link>
        </div>
      </section>
    </>
  );
}
