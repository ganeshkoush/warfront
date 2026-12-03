import type { MetadataRoute } from 'next';

/** Lets the site be added to a phone's home screen and open full-screen, in the site's own colours. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'WARFRONT — understanding modern warfare',
    short_name: 'WARFRONT',
    description: '197 countries, a technology library, a history of warfare and thirteen simulations, built from public sources.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#080b09',
    theme_color: '#080b09',
    categories: ['education', 'reference'],
    icons: [
      { src: '/icon/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon/maskable', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'World', url: '/countries' },
      { name: 'Technology library', url: '/technology' },
      { name: 'History', url: '/history' },
      { name: 'Challenges', url: '/challenges' },
    ],
  };
}
