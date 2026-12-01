// Builds src/data/generated/violence.json from three UCDP datasets (CC BY 4.0, version 26.1):
// Battle-Related Deaths (state-based conflicts), Non-State Conflict and One-Sided Violence.
// World totals per year and each country's record, with UCDP's low / best / high estimates.
//
// Run:  npm run data:violence      (downloads three small ZIPs; the output is committed)
import fs from 'node:fs';
import { unzip, parseCsv } from './lib/unzip.mjs';
import { buildNameIndex } from './lib/ucdp.mjs';
import { rowsOf, worldByYear, countryRecords } from './lib/violence.mjs';

const VERSION = '26.1';
const SLUG = VERSION.replace('.', '');
const UA = 'WarfrontEduBuild/1.0 (educational data pipeline)';
const FILES = {
  state: `https://ucdp.uu.se/downloads/brd/ucdp-brd-conf-${SLUG}-csv.zip`,
  nonstate: `https://ucdp.uu.se/downloads/nsos/ucdp-nonstate-${SLUG}-csv.zip`,
  onesided: `https://ucdp.uu.se/downloads/nsos/ucdp-onesided-${SLUG}-csv.zip`,
};

const all = [];
const fetched = {};
for (const [kind, url] of Object.entries(FILES)) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const csv = unzip(Buffer.from(await res.arrayBuffer())).find((f) => f.name.toLowerCase().endsWith('.csv'));
  if (!csv) throw new Error(`No CSV in ${url}`);
  const rows = rowsOf(kind, parseCsv(csv.data.toString('utf8')));
  all.push(...rows);
  fetched[kind] = { url, rows: rows.length, updated: res.headers.get('last-modified') };
}

const world = JSON.parse(fs.readFileSync(new URL('../src/data/world.generated.json', import.meta.url), 'utf8')).countries;
const { countries, unknown } = countryRecords(all, buildNameIndex(world));
if (unknown.length) throw new Error(`Unmatched UCDP locations — add them to LOCATION_ALIASES in scripts/lib/ucdp.mjs: ${unknown.join(', ')}`);

const years = all.map((r) => r.year);
const out = {
  generated: new Date().toISOString().slice(0, 10),
  source: {
    name: 'UCDP Battle-Related Deaths, Non-State Conflict and One-Sided Violence datasets',
    version: VERSION,
    publisher: 'Uppsala Conflict Data Program (UCDP), Uppsala University',
    url: 'https://ucdp.uu.se/downloads/',
    files: fetched,
    licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
    citation: 'UCDP Battle-Related Deaths Dataset, UCDP Non-State Conflict Dataset and UCDP One-Sided Violence Dataset, version ' + VERSION + ', Uppsala Conflict Data Program, Uppsala University.',
    definitions: {
      state: 'Battle-related deaths in state-based armed conflicts (at least one side a government), including civilians killed in the fighting.',
      nonstate: 'Armed fighting between organised groups, none of which is a government, causing at least 25 battle-related deaths in a year.',
      onesided: 'Deliberate use of armed force by a government or formally organised group against civilians, causing at least 25 deaths in a year.',
    },
  },
  range: [Math.min(...years), Math.max(...years)],
  world: worldByYear(all),
  countries,
};
const file = new URL('../src/data/generated/violence.json', import.meta.url);
fs.writeFileSync(file, JSON.stringify(out));
console.log(`UCDP ${VERSION}: ${all.length} rows (${Object.entries(fetched).map(([k, v]) => `${k} ${v.rows}`).join(', ')}), ${out.range.join('–')}, ${Object.keys(countries).length} countries, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
