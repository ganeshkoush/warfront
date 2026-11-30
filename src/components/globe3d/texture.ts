/**
 * Paints the globe's surface onto a 2:1 canvas (equirectangular: x = longitude, y = latitude),
 * which three.js then wraps around a sphere. Painting in 2D with d3-geo keeps country shapes exact
 * and lets one texture carry everything: land, borders, the spending "glow", hover and selection.
 *
 * Glow = military expenditure, sequential (one warm hue, dim → bright) on a log scale, because the
 * largest budget is ~10,000× the smallest; a linear scale would leave all but a few countries dark.
 */
import { geoEquirectangular, geoPath, geoGraticule10 } from 'd3-geo';
import { scaleLog, scaleLinear } from 'd3-scale';
import type { Feature, Geometry } from 'geojson';

export type CountryFeature = Feature<Geometry> & { iso3: string | null };

export const TEX_W = 4096;
export const TEX_H = 2048;

export const GLOBE_COLORS = {
  ocean: '#070a08',
  graticule: 'rgba(200,191,168,0.06)',
  land: '#1b2119', // no published spending figure
  border: 'rgba(8,11,9,0.95)',
  low: '#262b1f', // smallest budgets
  high: '#e2c58a', // largest budgets
  hover: '#e9e8e0',
  selected: '#d0564a',
};

export function makeGlowScale(values: number[]) {
  const pos = values.filter((v) => v > 0);
  const lo = Math.min(...pos);
  const hi = Math.max(...pos);
  const log = scaleLog().domain([lo, hi]).range([0, 1]).clamp(true);
  // Ease the ramp (t^1.5) so mid-sized budgets stay dim and only the largest really glow.
  const mix = scaleLinear<string>().domain([0, 1]).range([GLOBE_COLORS.low, GLOBE_COLORS.high]);
  const t = (v: number) => Math.pow(log(v), 1.5);
  return { t, color: (v: number) => mix(t(v)), lo, hi };
}

export function paintGlobe(
  ctx: CanvasRenderingContext2D,
  glowCanvas: HTMLCanvasElement,
  features: CountryFeature[],
  spendOf: (iso3: string | null) => number | null,
  glow: ReturnType<typeof makeGlowScale>,
  hovered: string | null,
  selected: string | null,
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const proj = geoEquirectangular()
    .scale(W / (2 * Math.PI))
    .translate([W / 2, H / 2]);
  const path = geoPath(proj, ctx);

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = GLOBE_COLORS.ocean;
  ctx.fillRect(0, 0, W, H);

  ctx.beginPath();
  path(geoGraticule10());
  ctx.strokeStyle = GLOBE_COLORS.graticule;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Halo: the spending fills, blurred, added on top (a cheap bloom). Brighter = larger budget.
  const g = glowCanvas.getContext('2d')!;
  g.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
  g.save();
  g.scale(glowCanvas.width / W, glowCanvas.height / H);
  const gpath = geoPath(proj, g);
  for (const f of features) {
    const v = spendOf(f.iso3);
    if (!v) continue;
    const t = glow.t(v);
    if (t < 0.3) continue; // only the larger budgets bloom
    g.globalAlpha = (t - 0.3) / 0.7;
    g.beginPath();
    gpath(f);
    g.fillStyle = glow.color(v);
    g.fill();
  }
  g.restore();

  for (const f of features) {
    const v = spendOf(f.iso3);
    ctx.beginPath();
    path(f);
    ctx.fillStyle = selected && f.iso3 === selected ? GLOBE_COLORS.selected : v ? glow.color(v) : GLOBE_COLORS.land;
    ctx.fill();
    ctx.strokeStyle = GLOBE_COLORS.border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.32;
  ctx.filter = 'blur(18px)';
  ctx.drawImage(glowCanvas, 0, 0, W, H);
  ctx.restore();

  // Hover outline drawn last so it sits on top of the glow.
  for (const iso of [hovered, selected]) {
    if (!iso) continue;
    const f = features.find((x) => x.iso3 === iso);
    if (!f) continue;
    ctx.beginPath();
    path(f);
    ctx.strokeStyle = iso === selected ? GLOBE_COLORS.selected : GLOBE_COLORS.hover;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
}
