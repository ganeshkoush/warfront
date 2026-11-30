// Builds src/data/generated/indicators.json — 1988 to the latest year, every country, six indicators
// from the World Bank World Development Indicators API (CC BY 4.0):
//   military expenditure (US$ and % of GDP, from SIPRI), armed forces personnel (from IISS, estimates),
//   arms imports and exports (SIPRI trend-indicator values) and population.
//
// Run:  npm run data:indicators
// The output is committed, so the site never calls an API at runtime. Re-run to refresh.
import fs from 'node:fs';
import { INDICATORS, toSeries, indicatorMeta, isRealCountry, byCountry } from './lib/wb.mjs';

const FROM = 1988; // first year of SIPRI's consistent post-Cold War series on the World Bank
const UA = 'WarfrontEduBuild/1.0 (educational data pipeline)';
const WB = 'https://api.worldbank.org/v2';

async function get(url, tries = 3) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.ok) return r.json();
    if (i >= tries - 1 || r.status < 500) throw new Error(`${r.status} ${url}`);
    await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
  }
}

/** Every page of an indicator for all economies. */
async function allRows(id, to) {
  const url = (page) => `${WB}/country/all/indicator/${id}?format=json&date=${FROM}:${to}&per_page=20000&page=${page}`;
  const [meta, first] = await get(url(1));
  const rows = [...(first ?? [])];
  for (let p = 2; p <= (meta?.pages ?? 1); p++) rows.push(...((await get(url(p)))[1] ?? []));
  return { lastUpdated: meta?.lastupdated ?? null, rows };
}

const to = new Date().getFullYear();
const countries = (await get(`${WB}/country?format=json&per_page=400`))[1];
const realIds = countries.filter(isRealCountry).map((c) => c.id);

const indicators = {};
const series = {};
for (const [key, def] of Object.entries(INDICATORS)) {
  const apiMeta = (await get(`${WB}/indicator/${def.id}?format=json`))[1]?.[0];
  const { lastUpdated, rows } = await allRows(def.id, to);
  series[key] = toSeries(rows, { scale: def.scale, digits: def.digits, from: FROM, to });
  indicators[key] = indicatorMeta(key, def, apiMeta, lastUpdated);
  console.log(`${key.padEnd(12)} ${def.id.padEnd(18)} rows ${String(rows.length).padStart(6)}  countries ${realIds.filter((id) => series[key].has(id)).length}`);
}

const world = Object.fromEntries(Object.entries(series).map(([k, m]) => [k, m.get('WLD') ?? []]));
const lastYear = Math.max(...Object.values(world).flatMap((s) => s.map((p) => p[0])));

const out = {
  generated: new Date().toISOString().slice(0, 10),
  range: [FROM, lastYear],
  indicators,
  world,
  countries: byCountry(series, realIds),
};

fs.mkdirSync(new URL('../src/data/generated/', import.meta.url), { recursive: true });
const file = new URL('../src/data/generated/indicators.json', import.meta.url);
fs.writeFileSync(file, JSON.stringify(out));
console.log(`wrote ${Object.keys(out.countries).length} countries, ${FROM}–${lastYear}, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
