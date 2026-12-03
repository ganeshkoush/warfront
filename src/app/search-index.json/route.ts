/**
 * A compact, prerendered index for the Ctrl+K palette: titles, kinds and links only (full-text search
 * stays on /explore). Built from the same data files as the pages, so it never drifts out of date.
 */
import { TECH } from '@/data/tech';
import { libraryEntry } from '@/data/library';
import { ARTICLES } from '@/data/articles';
import { ERAS } from '@/data/history';
import { WORLD_COUNTRIES } from '@/data/world';
import { DOMAINS } from '@/data/domains';
import { GLOSSARY } from '@/data/glossary';
import { GAMES } from '@/components/games/catalog';

export interface SearchItem {
  t: string; // title
  k: 'Page' | 'Country' | 'Technology' | 'Article' | 'History' | 'Simulation' | 'Glossary';
  h: string; // href
  d?: string; // detail line
  a?: string; // extra words to match (aliases)
}

const PAGES: SearchItem[] = [
  { t: 'Home', k: 'Page', h: '/' },
  { t: 'World — all 197 countries', k: 'Page', h: '/countries', a: 'globe map atlas' },
  { t: 'Technology library', k: 'Page', h: '/technology' },
  { t: 'Compare countries', k: 'Page', h: '/compare' },
  { t: 'History of warfare', k: 'Page', h: '/history', a: 'timeline eras' },
  { t: 'Global defence data', k: 'Page', h: '/global-defence', a: 'spending nuclear conflicts statistics' },
  { t: 'Challenges and simulations', k: 'Page', h: '/challenges', a: 'games quiz play' },
  { t: 'Articles', k: 'Page', h: '/articles' },
  { t: 'Glossary', k: 'Page', h: '/glossary', a: 'terms definitions' },
  { t: 'Arms-control treaties', k: 'Page', h: '/treaties', a: 'NPT START INF nuclear test ban' },
  { t: 'Data sources and licences', k: 'Page', h: '/data-sources' },
  { t: 'Field log — your progress and badges', k: 'Page', h: '/field-log', a: 'badges progress' },
  { t: 'Explore — full-text search and saved items', k: 'Page', h: '/explore', a: 'search saved bookmarks' },
  { t: 'About WARFRONT', k: 'Page', h: '/about' },
  { t: 'Sign in', k: 'Page', h: '/sign-in', a: 'log in login account github' },
  { t: 'Create an account', k: 'Page', h: '/sign-up', a: 'register sign up' },
  { t: 'Your account', k: 'Page', h: '/account', a: 'profile sign out delete export' },
  { t: 'Privacy', k: 'Page', h: '/privacy', a: 'data cookies' },
];

/** Makers, nickname and variant designations, so "Longbow", "2A6" or "Lockheed" find the right entry. */
function techAliases(slug: string, manufacturer?: string) {
  const e = libraryEntry(slug);
  const words = [manufacturer, e?.nickname, ...(e?.variants ?? []).map((v) => v.name)].filter(Boolean);
  return words.join(' ') || undefined;
}

export function GET() {
  const items: SearchItem[] = [
    ...PAGES,
    ...WORLD_COUNTRIES.map<SearchItem>((c) => ({ t: c.name, k: 'Country', h: `/countries/${c.slug}`, d: `${c.region} · ${c.capital[0] ?? ''}`, a: `${c.official} ${c.iso3}` })),
    ...DOMAINS.map<SearchItem>((d) => ({ t: d.title, k: 'Technology', h: `/technology/${d.id}`, d: 'Technology domain' })),
    ...TECH.map<SearchItem>((t) => ({ t: t.name, k: 'Technology', h: `/technology/${t.domain}/${t.slug}`, d: `${t.category} · ${t.country}`, a: techAliases(t.slug, t.manufacturer) })),
    ...ARTICLES.map<SearchItem>((a) => ({ t: a.title, k: 'Article', h: `/articles/${a.slug}`, d: a.category })),
    ...ERAS.flatMap<SearchItem>((e) => [{ t: e.name, k: 'History', h: `/history#${e.id}`, d: e.span }, ...e.events.map<SearchItem>((ev) => ({ t: ev.title, k: 'History', h: `/history#${e.id}`, d: `${ev.date} · ${e.name}` }))]),
    ...GAMES.map<SearchItem>((g) => ({ t: g.title, k: 'Simulation', h: `/challenges?play=${g.id}#simulations`, d: g.teaches })),
    ...GLOSSARY.map<SearchItem>((g) => ({ t: g.term, k: 'Glossary', h: `/glossary#${g.slug}`, d: g.short.slice(0, 90) + (g.short.length > 90 ? '…' : ''), a: g.aliases?.join(' ') })),
  ];
  return Response.json(items, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
