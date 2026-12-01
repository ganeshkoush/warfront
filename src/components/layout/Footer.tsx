import Link from 'next/link';
import { Logo } from './Nav';
import { DOMAINS } from '@/data/domains';
import { DATA_META } from '@/data/countries';

export function Footer() {
  const cols = [
    {
      title: 'Explore',
      links: [
        { href: '/countries', label: 'World explorer — 197 countries' },
        { href: '/compare', label: 'Compare countries' },
        { href: '/challenges', label: 'Challenges' },
        { href: '/field-log', label: 'Your field log' },
        { href: '/explore', label: 'Search the archive' },
        { href: '/global-defence', label: 'Global defence data' },
        { href: '/history', label: 'History of warfare' },
        { href: '/treaties', label: 'Arms-control treaties' },
        { href: '/glossary', label: 'Glossary' },
        { href: '/articles', label: 'Explainers' },
        { href: '/explore?tab=saved', label: 'Your saved items' },
      ],
    },
    {
      title: 'Categories',
      links: DOMAINS.map((d) => ({ href: `/technology/${d.id}`, label: d.title })),
    },
    {
      title: 'WARFRONT',
      links: [
        { href: '/about', label: 'About' },
        { href: '/data-sources', label: 'Data sources & methodology' },
        { href: '/privacy', label: 'Privacy' },
        { href: '/about#contact', label: 'Contact & corrections' },
      ],
    },
  ];
  return (
    <footer className="relative bg-ink-0 text-paper">
      <div className="wrap grid gap-12 border-t border-[var(--line)] py-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo />
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-sand">
            An independent, educational publication on the technology, history and evolution of modern warfare. Built entirely from public sources.
          </p>
          <p className="mono-sm mt-6 text-steel">
            Data snapshot {DATA_META.generated} · World Bank WDI updated {DATA_META.wbLastUpdated} · Not real-time
          </p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title} className="md:col-span-2 lg:col-span-2">
            <p className="mono-sm mb-4 text-steel">{c.title}</p>
            <ul className="space-y-2.5">
              {c.links.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} className="link-u text-[14px] text-sand hover:text-paper">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap flex flex-col gap-3 border-t border-[var(--line)] py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="mono-sm text-steel">© {DATA_META.generated.slice(0, 4)} WARFRONT. Text licensed for educational reuse with attribution.</p>
        <p className="mono-sm text-steel">Photographs: Wikimedia Commons — credited individually.</p>
      </div>
    </footer>
  );
}
