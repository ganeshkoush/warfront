// Builds src/data/generated/conflicts.json from the UCDP/PRIO Armed Conflict Dataset (CC BY 4.0):
// active state-based armed conflicts per year since 1946, and each country's record of conflicts
// located on its territory. UCDP counts a conflict in a year when fighting between two organised
// parties, at least one a government, causes at least 25 battle-related deaths.
//
// Run:  npm run data:conflicts      (downloads a ~45 KB ZIP; the output is committed)
// The UCDP API needs an access token, so the public CSV download is used instead.
import fs from 'node:fs';
import { unzip, parseCsv } from './lib/unzip.mjs';
import { toRecords, worldSeries, byCountry, buildNameIndex } from './lib/ucdp.mjs';

const VERSION = '26.1';
const SLUG = VERSION.replace('.', '');
const URL_ZIP = `https://ucdp.uu.se/downloads/ucdpprio/ucdp-prio-acd-${SLUG}-csv.zip`;
const UA = 'WarfrontEduBuild/1.0 (educational data pipeline)';

const res = await fetch(URL_ZIP, { headers: { 'User-Agent': UA } });
if (!res.ok) throw new Error(`${res.status} ${URL_ZIP}`);
const zip = Buffer.from(await res.arrayBuffer());
const csvFile = unzip(zip).find((f) => f.name.toLowerCase().endsWith('.csv'));
if (!csvFile) throw new Error('No CSV in the UCDP archive');
const records = toRecords(parseCsv(csvFile.data.toString('utf8')));

const world = JSON.parse(fs.readFileSync(new URL('../src/data/world.generated.json', import.meta.url), 'utf8')).countries;
const { countries, unknown, historical } = byCountry(records, buildNameIndex(world));
if (unknown.length) {
  // Fail loudly: an unmatched name would silently drop a country's record.
  throw new Error(`Unmatched UCDP locations — add them to LOCATION_ALIASES in scripts/lib/ucdp.mjs: ${unknown.join(', ')}`);
}

const years = records.map((r) => r.year);
const out = {
  generated: new Date().toISOString().slice(0, 10),
  source: {
    name: 'UCDP/PRIO Armed Conflict Dataset',
    version: VERSION,
    publisher: 'Uppsala Conflict Data Program (UCDP), Uppsala University; Peace Research Institute Oslo (PRIO)',
    url: 'https://ucdp.uu.se/downloads/',
    file: URL_ZIP,
    fileUpdated: res.headers.get('last-modified'),
    licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
    citation: 'Gleditsch, Nils Petter; Peter Wallensteen, Mikael Eriksson, Margareta Sollenberg & Håvard Strand (2002) Armed Conflict 1946–2001: A New Dataset. Journal of Peace Research 39(5); UCDP/PRIO Armed Conflict Dataset version ' + VERSION + '.',
    definition: 'A contested incompatibility over government and/or territory where armed force between two parties, of which at least one is a government, results in at least 25 battle-related deaths in a calendar year.',
  },
  range: [Math.min(...years), Math.max(...years)],
  /** locations in the data with no single present-day successor — not attributed to any country */
  historicalLocations: historical,
  world: worldSeries(records),
  countries,
};
fs.mkdirSync(new URL('../src/data/generated/', import.meta.url), { recursive: true });
const file = new URL('../src/data/generated/conflicts.json', import.meta.url);
fs.writeFileSync(file, JSON.stringify(out));
console.log(`UCDP/PRIO ${VERSION}: ${records.length} conflict-years, ${out.range.join('–')}, ${Object.keys(countries).length} countries; historical: ${historical.join(', ')}; ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
