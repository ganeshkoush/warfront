// Builds src/data/countries.generated.json from public World Bank WDI indicators.
// Expenditure: SIPRI Military Expenditure Database (via World Bank). Personnel: IISS Military Balance (via World Bank).
import fs from 'node:fs';
const UA = 'WarfrontEduBuild/1.0 (educational data pipeline)';
const get = async (u) => { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); };
const WB = 'https://api.worldbank.org/v2';
const meta = (await get(`${WB}/country?format=json&per_page=400`))[1];
const real = new Map(meta.filter((c) => c.region.value !== 'Aggregates').map((c) => [c.id, c]));
const latest = async (ind) => { const [m, rows] = await get(`${WB}/country/all/indicator/${ind}?format=json&mrnev=1&per_page=400`); return { updated: m.lastupdated, rows: new Map(rows.map((r) => [r.countryiso3code, { v: r.value, y: +r.date }])) }; };
const spend = await latest('MS.MIL.XPND.CD');
const gdp = await latest('MS.MIL.XPND.GD.ZS');
const pers = await latest('MS.MIL.TOTL.P1');
const [, series] = await get(`${WB}/country/all/indicator/MS.MIL.XPND.CD?format=json&date=2015:2025&per_page=4000`);
const trend = new Map();
for (const r of series) { if (r.value == null) continue; const a = trend.get(r.countryiso3code) || []; a.push([+r.date, Math.round(r.value / 1e6)]); trend.set(r.countryiso3code, a); }
const iso = await get('https://raw.githubusercontent.com/lukes/ISO-3166-Countries-with-Regional-Codes/master/all/all.json');
const numToA3 = Object.fromEntries(iso.map((c) => [c['country-code'], c['alpha-3']]));
const countries = {};
for (const [id, c] of real) {
  const s = spend.rows.get(id), g = gdp.rows.get(id), p = pers.rows.get(id);
  if (!s?.v && !g?.v && !p?.v) continue;
  countries[id] = {
    iso3: id, name: c.name, region: c.region.value, income: c.incomeLevel.value,
    spendUsd: s?.v ? { value: Math.round(s.v), year: s.y } : null,
    spendGdp: g?.v ? { value: +g.v.toFixed(2), year: g.y } : null,
    personnel: p?.v ? { value: p.v, year: p.y } : null,
    trend: (trend.get(id) || []).sort((a, b) => a[0] - b[0]),
  };
}
const world = { spendUsd: spend.rows.get('WLD'), spendGdp: gdp.rows.get('WLD'), personnel: pers.rows.get('WLD'), trend: (trend.get('WLD') || []).sort((a, b) => a[0] - b[0]) };
const out = { generated: new Date().toISOString().slice(0, 10), wbLastUpdated: spend.updated, world, numToA3, countries };
fs.writeFileSync(new URL('../src/data/countries.generated.json', import.meta.url), JSON.stringify(out));
console.log('countries', Object.keys(countries).length, 'world', world);
