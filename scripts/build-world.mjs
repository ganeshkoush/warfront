// Builds src/data/world.generated.json — every UN member state, the two UN observer states, and Kosovo and Taiwan
// (included with an explicit status note) — from the mledoze/world-countries dataset (ODbL), and copies each
// country's flag SVG from flag-icons (MIT) into public/flags/.
// Run: node scripts/build-world.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const all = require('world-countries');
const wcPkg = require('world-countries/package.json');
const fiPkg = require('flag-icons/package.json');

const OBSERVERS = { VAT: 'UN observer state', PSE: 'UN observer state' };
const OTHER = {
  UNK: 'Not a UN member; recognised by some states',
  TWN: 'Not a UN member; status contested',
};

// WARFRONT regions. "Middle East" is drawn from Western Asia plus Iran; Egypt stays in Africa, Türkiye and Cyprus in
// Europe, and the South Caucasus in Asia (UN M49 "Western Asia").
const MIDDLE_EAST = new Set(['SAU', 'ARE', 'QAT', 'IRN', 'IRQ', 'ISR', 'JOR', 'KWT', 'OMN', 'BHR', 'LBN', 'SYR', 'YEM', 'PSE']);
const EUROPE_EXTRA = new Set(['TUR', 'CYP']);

function regionOf(c) {
  if (MIDDLE_EAST.has(c.cca3)) return 'Middle East';
  if (EUROPE_EXTRA.has(c.cca3)) return 'Europe';
  if (c.region === 'Americas') return c.subregion === 'South America' ? 'South America' : 'North America';
  if (c.region === 'Asia') return 'Asia';
  if (c.region === 'Europe') return 'Europe';
  if (c.region === 'Africa') return 'Africa';
  if (c.region === 'Oceania') return 'Oceania';
  throw new Error(`No region for ${c.cca3}`);
}

const slugify = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// The dataset's common names, adjusted only where the dataset differs from the names WARFRONT uses elsewhere.
const NAME_OVERRIDES = { TUR: 'Türkiye', CIV: 'Côte d’Ivoire', CZE: 'Czechia', UNK: 'Kosovo', PSE: 'Palestine', VAT: 'Holy See (Vatican City)' };

const picked = all.filter((c) => c.unMember || OBSERVERS[c.cca3] || OTHER[c.cca3]);
const flagDir = path.join('public', 'flags');
fs.mkdirSync(flagDir, { recursive: true });

const out = [];
for (const c of picked) {
  const iso3 = c.cca3 === 'UNK' ? 'XKX' : c.cca3; // World Bank code for Kosovo
  const iso2 = c.cca2.toLowerCase();
  const flagSrc = path.join('node_modules', 'flag-icons', 'flags', '4x3', `${iso2}.svg`);
  if (!fs.existsSync(flagSrc)) throw new Error(`Missing flag for ${iso2}`);
  fs.copyFileSync(flagSrc, path.join(flagDir, `${iso2}.svg`));
  const name = NAME_OVERRIDES[c.cca3] ?? c.name.common;
  out.push({
    iso3,
    iso2,
    ccn3: c.ccn3 || null,
    slug: slugify(name.replace(/\(.*\)/, '')),
    name,
    official: c.name.official,
    capital: c.capital ?? [],
    region: regionOf(c),
    subregion: c.subregion,
    latlng: c.latlng,
    area: c.area,
    landlocked: c.landlocked,
    borders: (c.borders ?? []).map((b) => (b === 'UNK' ? 'XKX' : b)),
    status: OBSERVERS[c.cca3] ?? OTHER[c.cca3] ?? null,
  });
}

out.sort((a, b) => a.name.localeCompare(b.name, 'en'));
const slugs = new Set();
for (const c of out) {
  if (slugs.has(c.slug)) throw new Error(`Duplicate slug ${c.slug}`);
  slugs.add(c.slug);
}

const doc = {
  generated: new Date().toISOString().slice(0, 10),
  source: { dataset: `mledoze/world-countries ${wcPkg.version}`, license: 'ODbL 1.0', flags: `flag-icons ${fiPkg.version} (MIT)` },
  countries: out,
};
fs.writeFileSync('src/data/world.generated.json', JSON.stringify(doc));
const byRegion = out.reduce((m, c) => ((m[c.region] = (m[c.region] ?? 0) + 1), m), {});
console.log(`${out.length} countries`, byRegion);
