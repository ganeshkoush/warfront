import { worldLocatorSvg } from '@/lib/geo';

/** The world land used behind every country page's small locator map: built once, cached by browsers and the CDN. */
export function GET() {
  return new Response(worldLocatorSvg(), {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  });
}
