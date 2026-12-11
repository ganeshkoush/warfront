import type { Metadata } from 'next';
import { GLOSSARY, type Term } from '@/data/glossary';
import { JsonLd, abs } from '@/lib/jsonld';

export const metadata: Metadata = {
  alternates: { canonical: '/glossary' },
  title: 'Military Glossary: Defence Terms Explained',
  description: 'Plain-language definitions of the aircraft, naval, sensor, data, codebreaking and arms-control terms used across WARFRONT.',
};

const GROUPS: Term['group'][] = ['Aircraft', 'Naval', 'Sensors', 'Operations', 'Data', 'Codes', 'Arms control'];

export default function GlossaryPage() {
  const sorted = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term));
  return (
    <div className="min-h-screen bg-ink-0 pb-24">
      <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'DefinedTermSet',
          name: 'WARFRONT glossary',
          url: abs('/glossary'),
          hasDefinedTerm: sorted.map((t) => ({ '@type': 'DefinedTerm', name: t.term, description: t.short, url: abs(`/glossary#${t.slug}`) })),
        }} />
      <header className="wrap pb-10 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-signal">Reference</p>
        <h1 className="display mt-4 text-[clamp(64px,10vw,180px)]">Glossary</h1>
        <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-sand">
          {GLOSSARY.length} terms used across WARFRONT, in plain language. Terms are underlined where they first appear on a page — hover, focus or tap them for the short definition.
        </p>
        <nav aria-label="Glossary groups" className="mono-sm mt-8 flex flex-wrap gap-x-5 gap-y-2 text-steel">
          {GROUPS.map((g) => (
            <a key={g} href={`#group-${g.toLowerCase().replace(/\s+/g, '-')}`} className="link-u hover:text-paper">
              {g} ({GLOSSARY.filter((t) => t.group === g).length})
            </a>
          ))}
        </nav>
      </header>
      <div className="wrap space-y-16">
        {GROUPS.map((g) => (
          <section key={g} id={`group-${g.toLowerCase().replace(/\s+/g, '-')}`} aria-labelledby={`h-${g}`} className="scroll-mt-[calc(var(--nav-h)+24px)]">
            <h2 id={`h-${g}`} className="mono border-b border-[var(--line)] pb-3 text-steel">
              {g}
            </h2>
            <dl className="grid gap-x-12 md:grid-cols-2">
              {sorted
                .filter((t) => t.group === g)
                .map((t) => (
                  <div key={t.slug} id={t.slug} className="scroll-mt-[calc(var(--nav-h)+24px)] border-b border-[var(--line)] py-6 target:bg-ink-1">
                    <dt className="font-display text-[30px] leading-none">{t.term}</dt>
                    {t.aliases && <p className="mono-sm mt-2 text-steel">Also: {t.aliases.join(', ')}</p>}
                    <dd className="mt-3 text-[16px] leading-relaxed text-sand">{t.short}</dd>
                    <a href={t.source.url} target="_blank" rel="noopener noreferrer" className="mono-sm link-u mt-3 inline-block text-steel hover:text-paper">
                      {t.source.label} ↗
                    </a>
                  </div>
                ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
