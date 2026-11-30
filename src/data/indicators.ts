import 'server-only'; // ~400 KB of data: read it on the server and pass only what a component needs
import raw from './generated/indicators.json';

/** A yearly series: [year, value] pairs, ascending. Missing years are simply absent — never filled in. */
export type Series = [number, number][];

export type IndicatorKey = 'spendUsd' | 'spendGdp' | 'personnel' | 'armsImports' | 'armsExports' | 'population';

export interface IndicatorMeta {
  key: IndicatorKey;
  /** World Bank indicator code, e.g. MS.MIL.XPND.CD */
  id: string;
  name: string;
  /** Unit of the stored values (after the pipeline's scaling) */
  unit: string;
  /** Original compiler of the data, e.g. SIPRI or IISS */
  organization: string;
  note: string;
  /** Whole series is an estimate (IISS personnel) */
  estimate: boolean;
  publisher: string;
  url: string;
  licence: { name: string; url: string };
  /** When the World Bank last updated this indicator */
  lastUpdated: string | null;
}

interface IndicatorsFile {
  generated: string;
  range: [number, number];
  indicators: Record<IndicatorKey, IndicatorMeta>;
  world: Record<IndicatorKey, Series>;
  countries: Record<string, Partial<Record<IndicatorKey, Series>>>;
}

const data = raw as unknown as IndicatorsFile;

export const INDICATOR_META = data.indicators;
export const INDICATORS_GENERATED = data.generated;
export const INDICATOR_RANGE = data.range;

export const worldSeries = (k: IndicatorKey): Series => data.world[k] ?? [];
export const countrySeries = (iso3: string, k: IndicatorKey): Series => data.countries[iso3]?.[k] ?? [];
export const latestPoint = (s: Series): [number, number] | null => (s.length ? s[s.length - 1] : null);
export const indicatorCountries = () => Object.keys(data.countries);

/** How many countries report an indicator, and the years covered (for /data-sources). */
export function coverage(k: IndicatorKey): { countries: number; from: number | null; to: number | null } {
  let n = 0;
  let from = Infinity;
  let to = -Infinity;
  for (const c of Object.values(data.countries)) {
    const s = c[k];
    if (!s?.length) continue;
    n++;
    from = Math.min(from, s[0][0]);
    to = Math.max(to, s[s.length - 1][0]);
  }
  return { countries: n, from: n ? from : null, to: n ? to : null };
}

/** Value for an exact year, or null — never interpolated. */
export const valueAt = (iso3: string, k: IndicatorKey, year: number): number | null => countrySeries(iso3, k).find((p) => p[0] === year)?.[1] ?? null;
