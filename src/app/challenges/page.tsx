import type { Metadata } from 'next';
import { Challenges, type GEvent, type GTech, type GCountry } from '@/components/challenges/Challenges';
import { TECH } from '@/data/tech';
import { ERAS } from '@/data/history';
import { WORLD_COUNTRIES } from '@/data/world';
import { defaultSrc } from '@/lib/images';
import silhouettes from '@/data/silhouettes.generated.json';

export const metadata: Metadata = {
  title: 'Challenges',
  description: 'Short educational challenges: identify aircraft silhouettes, match equipment to its country of origin, place technology in time and order historical events.',
};

/** Sortable year from dates such as "c. 1274 BCE", "12th century", "6 Jun 1944" or "1853–1856". */
function yearOf(d: string): number {
  const bce = /BCE/.test(d);
  const cent = d.match(/(\d+)(st|nd|rd|th) century/);
  if (cent) return (bce ? -1 : 1) * ((Number(cent[1]) - 1) * 100 + 50);
  const four = d.match(/\d{3,4}/);
  const n = Number(four ? four[0] : d.match(/\d+/)?.[0] ?? 0);
  return bce ? -n : n;
}

export default function ChallengesPage() {
  const tech: GTech[] = TECH.map((t) => ({
    slug: t.slug,
    name: t.name,
    domain: t.domain,
    category: t.category,
    country: t.country,
    manufacturer: t.manufacturer,
    year: t.year,
    milestone: t.milestone,
    img: defaultSrc(t.image),
    silhouette: (silhouettes as string[]).includes(t.image) ? `/silhouettes/${t.image}.webp` : undefined,
    summary: t.summary,
  }));
  const events: GEvent[] = ERAS.flatMap((e) => e.events.map((ev) => ({ date: ev.date, sort: yearOf(ev.date), title: ev.title, era: e.name, text: ev.text })));
  const countries: GCountry[] = WORLD_COUNTRIES.map((c) => ({ slug: c.slug, name: c.name, region: c.region, capital: c.capital.join(', '), iso2: c.iso2 }));

  return (
    <div className="paper min-h-screen">
      <header className="wrap grid gap-8 pb-12 pt-[calc(var(--nav-h)+56px)] lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="mono text-[var(--alert)]">Chapter 10 — Challenges</p>
          <h1 className="display mt-4 text-[clamp(60px,10vw,180px)]">
            Test your<br />
            <span className="display-italic text-[#56674a]">knowledge</span>
          </h1>
        </div>
        <p className="lede text-[#2c302a] lg:col-span-5">
          Five short challenges built from the library, the timeline and the world atlas. Each answer comes with an explanation and a link to read
          more. Hints are always available.
        </p>
      </header>
      <section className="wrap pb-[clamp(64px,9vw,140px)]">
        <Challenges tech={tech} events={events} countries={countries} />
      </section>
    </div>
  );
}
