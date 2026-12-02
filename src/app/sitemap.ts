import type { MetadataRoute } from 'next';
import { TECH } from '@/data/tech';
import { WORLD_COUNTRIES, countryPath } from '@/data/world';
import { ARTICLES } from '@/data/articles';
import { DOMAINS } from '@/data/domains';
import { SITE_URL } from '@/lib/site';

/** Every public page: static sections, domains, library entries, countries and articles. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    '',
    '/explore',
    '/technology',
    '/global-defence',
    '/countries',
    '/history',
    '/articles',
    '/glossary',
    '/treaties',
    '/compare',
    '/challenges',
    '/data-sources',
    '/about',
    '/privacy',
  ];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.8 })),
    ...DOMAINS.map((d) => ({ url: `${SITE_URL}/technology/${d.id}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...TECH.map((t) => ({ url: `${SITE_URL}/technology/${t.domain}/${t.slug}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...WORLD_COUNTRIES.map((c) => ({ url: `${SITE_URL}${countryPath(c.iso3)}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...ARTICLES.map((a) => ({ url: `${SITE_URL}/articles/${a.slug}`, changeFrequency: 'monthly' as const, priority: 0.5 })),
  ];
}
