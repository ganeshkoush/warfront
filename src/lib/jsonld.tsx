import { SITE_URL } from '@/lib/site';

/**
 * Structured data (schema.org JSON-LD) that tells search engines what a page is: an article, a glossary, a place in
 * a breadcrumb trail. Rendered as a <script type="application/ld+json"> in the page, as the Next.js guide recommends.
 * `<` is escaped so text in the data can never close the script tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export const abs = (path: string) => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

/** Home → … → current page. Each crumb is [name, path]. */
export function breadcrumbs(...crumbs: [string, string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['WARFRONT', '/'] as [string, string], ...crumbs].map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: abs(path),
    })),
  };
}

/** The site itself, with the search box Google can show under the result. */
export function websiteLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'WARFRONT',
      url: abs('/'),
      description: 'An interactive, educational atlas of the world’s armed forces, military technology and military history.',
      inLanguage: 'en-GB',
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${abs('/explore')}?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'WARFRONT',
      url: abs('/'),
      logo: abs('/logo.svg'),
    },
  ];
}
