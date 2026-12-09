import 'server-only';
import { geoCentroid, geoEqualEarth, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import topo from 'world-atlas/countries-110m.json';
import { NUM_TO_A3 } from '@/data/countries';

type F = Feature<Geometry, { name: string }>;

const world = topo as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const FEATURES: (F & { iso3: string })[] = (
  feature(world, world.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>
).features
  .filter((f) => f.properties?.name !== 'Antarctica')
  .map((f) => Object.assign(f, { iso3: NUM_TO_A3[String(f.id).padStart(3, '0')] ?? `X${f.id}` }));

export interface Locator {
  /** false when the country is too small to appear in the 1:110m atlas */
  found: boolean;
  inset: { w: number; h: number; land: { iso3: string; d: string }[]; target: string; graticule: string };
  /** the world land itself is the shared file /maps/world-locator.svg (same on every page); only the marker is inline */
  globe: { w: number; h: number; target: string; dot: [number, number] | null };
}

/** Pre-computes SVG paths for a zoomed regional inset and a small world locator. Runs at build time. */
export function locator(iso3: string): Locator {
  const target = FEATURES.find((f) => f.iso3 === iso3);

  // Small world map with the country marked.
  const { gW, gH, gProj, gPath } = worldProjection();
  const globe = {
    w: gW,
    h: gH,
    target: target ? gPath(target) ?? '' : '',
    dot: target ? (gProj(geoCentroid(target)) as [number, number] | null) : null,
  };

  // Regional inset centred on the country (rotation avoids antimeridian splits).
  const iW = 640, iH = 460;
  let inset: Locator['inset'] = { w: iW, h: iH, land: [], target: '', graticule: '' };
  if (target) {
    const [lon] = geoCentroid(target);
    const proj = geoEqualEarth().rotate([-lon, 0]);
    proj.fitExtent([[iW * 0.2, iH * 0.18], [iW * 0.8, iH * 0.82]], target);
    // Clip to the visible frame and round to 0.1 px: the rest of the world is never drawn, and the page stays small.
    proj.clipExtent([[-2, -2], [iW + 2, iH + 2]]);
    const p = geoPath(proj).digits(1);
    inset = {
      w: iW,
      h: iH,
      land: FEATURES.filter((f) => f.iso3 !== iso3).map((f) => ({ iso3: f.iso3, d: p(f) ?? '' })).filter((x) => x.d),
      target: p(target) ?? '',
      graticule: p(geoGraticule10()) ?? '',
    };
  }
  return { found: !!target, inset, globe };
}

/** The small world map's projection, shared by the locator marker and the /maps/world-locator.svg file. */
function worldProjection() {
  const gW = 360, gH = 180;
  const gProj = geoEqualEarth().fitExtent([[2, 2], [gW - 2, gH - 2]], { type: 'FeatureCollection', features: FEATURES } as FeatureCollection);
  return { gW, gH, gProj, gPath: geoPath(gProj).digits(1) };
}

/** All land on the small world map, as one SVG document (served once and cached, instead of inline on 197 pages). */
export function worldLocatorSvg() {
  const { gW, gH, gPath } = worldProjection();
  const land = FEATURES.map((f) => gPath(f) ?? '').join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${gW} ${gH}" width="${gW}" height="${gH}"><path d="${land}" fill="#2d3627"/></svg>`;
}
