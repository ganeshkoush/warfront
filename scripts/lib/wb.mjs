// Pure helpers for turning World Bank API responses into WARFRONT's data files.
// No network or file access here, so every function can be unit-tested (scripts/lib/wb.test.mjs).

/** World Bank WDI is published under CC BY 4.0 (https://datacatalog.worldbank.org/public-licenses). */
export const WB_LICENCE = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };

/**
 * The indicators WARFRONT uses. `scale` converts the API value to the stored unit, `digits` rounds it.
 * Keys are the names used throughout the site (spendUsd, spendGdp, …).
 */
export const INDICATORS = {
  spendUsd: { id: 'MS.MIL.XPND.CD', unit: 'US$ million, current prices', scale: 1e-6, digits: 1 },
  spendGdp: { id: 'MS.MIL.XPND.GD.ZS', unit: '% of GDP', scale: 1, digits: 2 },
  personnel: { id: 'MS.MIL.TOTL.P1', unit: 'people', scale: 1, digits: 0, estimate: true },
  armsImports: { id: 'MS.MIL.MPRT.KD', unit: 'SIPRI TIV, million', scale: 1e-6, digits: 1 },
  armsExports: { id: 'MS.MIL.XPRT.KD', unit: 'SIPRI TIV, million', scale: 1e-6, digits: 1 },
  population: { id: 'SP.POP.TOTL', unit: 'people', scale: 1, digits: 0 },
};

/** Round to `digits` decimal places without floating-point noise (0.1 + 0.2 style). */
export function round(v, digits) {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

/** True for real economies; false for the World Bank's regional and income aggregates. */
export const isRealCountry = (c) => c?.region?.value !== 'Aggregates';

/**
 * Group raw API rows into one series per country.
 * rows: [{ countryiso3code, date: '2024', value: 123 | null }, …]
 * →    Map('USA' => [[1988, v], [1989, v], …])   ascending by year, nulls and blanks dropped.
 */
export function toSeries(rows, { scale = 1, digits = 0, from = -Infinity, to = Infinity } = {}) {
  const out = new Map();
  for (const r of rows ?? []) {
    const iso = r?.countryiso3code;
    const year = Number(r?.date);
    if (!iso || r.value == null || !Number.isFinite(year) || year < from || year > to) continue;
    const v = Number(r.value);
    if (!Number.isFinite(v)) continue;
    if (!out.has(iso)) out.set(iso, []);
    out.get(iso).push([year, round(v * scale, digits)]);
  }
  for (const s of out.values()) s.sort((a, b) => a[0] - b[0]);
  return out;
}

/** Latest point of a series, or null. */
export const latest = (series) => (series && series.length ? series[series.length - 1] : null);

/** Value for a given year, or null when that year is missing (never interpolated). */
export const valueIn = (series, year) => series?.find((p) => p[0] === year)?.[1] ?? null;

/** Percentage change between two years of a series; null if either end is missing or the base is 0. */
export function pctChange(series, fromYear, toYear) {
  const a = valueIn(series, fromYear);
  const b = valueIn(series, toYear);
  if (a == null || b == null || a === 0) return null;
  return round(((b - a) / a) * 100, 1);
}

/**
 * The API's sourceOrganization is free text: one or more sources separated by ";" or new lines,
 * each possibly followed by ", uri: …" and ", publisher: …". Keep just the source names.
 *   "Arms Transfers Programme, SIPRI, uri: https://…"  →  ["Arms Transfers Programme, SIPRI"]
 */
export function cleanOrganizations(text) {
  return String(text ?? '')
    .split(/;\s*|\n+/)
    .map((part) => part.replace(/,?\s*(uri|publisher):.*$/is, '').replace(/[,\s]+$/, '').trim())
    .filter(Boolean);
}

/** Source metadata stored with each indicator, shown under every figure and on /data-sources. */
export function indicatorMeta(key, def, apiMeta, lastUpdated) {
  const orgs = cleanOrganizations(apiMeta?.sourceOrganization);
  return {
    key,
    id: def.id,
    name: apiMeta?.name ?? def.id,
    unit: def.unit,
    organization: orgs.length ? orgs.join('; ') : 'World Bank',
    note: apiMeta?.sourceNote ?? '',
    estimate: Boolean(def.estimate),
    publisher: 'World Bank, World Development Indicators',
    url: `https://data.worldbank.org/indicator/${def.id}`,
    licence: WB_LICENCE,
    lastUpdated: lastUpdated ?? null,
  };
}

/** Build the per-country object, keeping only countries with at least one value. */
export function byCountry(seriesByKey, countryIds) {
  const out = {};
  for (const iso of countryIds) {
    const entry = {};
    for (const [key, map] of Object.entries(seriesByKey)) {
      const s = map.get(iso);
      if (s?.length) entry[key] = s;
    }
    if (Object.keys(entry).length) out[iso] = entry;
  }
  return out;
}
