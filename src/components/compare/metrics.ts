/**
 * The metrics the compare tool shows. Pure data + formatters: imported by the server page
 * (to rank every country) and by the client (to draw bars and the radar).
 */
import { usdShort, compact } from '@/lib/format';

export interface Fig {
  v: number;
  y: number;
}

export type MetricId = 'spend' | 'gdp' | 'perHead' | 'personnel' | 'per1000' | 'imports' | 'exports';

export interface MetricDef {
  id: MetricId;
  title: string;
  /** Short label for the radar axes */
  short: string;
  unit: string;
  source: string;
  estimate?: boolean;
  /** derived from two datasets by WARFRONT */
  derived?: boolean;
  fmt: (v: number) => string;
}

export const METRICS: MetricDef[] = [
  { id: 'spend', title: 'Military expenditure', short: 'Spending', unit: 'Current US$', source: 'SIPRI via World Bank', fmt: usdShort },
  { id: 'gdp', title: 'Expenditure as share of GDP', short: 'Share of GDP', unit: '% of GDP', source: 'SIPRI via World Bank', fmt: (v) => `${v.toFixed(1)}%` },
  { id: 'perHead', title: 'Expenditure per person', short: 'Per person', unit: 'US$ per inhabitant, same year', source: 'WARFRONT calculation: SIPRI ÷ UN population', derived: true, fmt: (v) => `$${Math.round(v).toLocaleString('en-GB')}` },
  { id: 'personnel', title: 'Armed forces personnel', short: 'Personnel', unit: 'People, incl. paramilitary', source: 'IISS via World Bank', estimate: true, fmt: compact },
  { id: 'per1000', title: 'Personnel per 1,000 people', short: 'Per 1,000', unit: 'Armed forces per 1,000 inhabitants, same year', source: 'WARFRONT calculation: IISS ÷ UN population', estimate: true, derived: true, fmt: (v) => v.toFixed(1) },
  { id: 'imports', title: 'Arms imports', short: 'Imports', unit: 'SIPRI TIV, millions (volume, not price)', source: 'SIPRI via World Bank', fmt: (v) => `${v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('en-GB')} TIV m` },
  { id: 'exports', title: 'Arms exports', short: 'Exports', unit: 'SIPRI TIV, millions (volume, not price)', source: 'SIPRI via World Bank', fmt: (v) => `${v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('en-GB')} TIV m` },
];

/**
 * Percentile rank among all countries that report a metric: the share of them with a lower
 * value, 0–100. Used only for the radar's common scale — never added up into a score.
 */
export function percentiles(values: Map<string, number>): Map<string, number> {
  const sorted = [...values.values()].sort((a, b) => a - b);
  const n = sorted.length;
  const out = new Map<string, number>();
  for (const [k, v] of values) {
    // count strictly lower values (binary search)
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    out.set(k, n > 1 ? Math.round((lo / (n - 1)) * 100) : 100);
  }
  return out;
}
