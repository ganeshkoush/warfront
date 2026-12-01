// Export the TypeScript data (src/data/*.ts) into the backend's JSON data files — the source of truth that
// seed.py loads into the database. Run from the project ROOT:
//
//   node backend/tools/export-from-ts.mjs
//
// HOW IT WORKS (for learning): esbuild bundles a tiny entry file that imports the TypeScript data modules,
// resolving the "@/" alias to ./src, into one temporary JavaScript file; Node then runs it. Example output file:
//   backend/data/equipment/air/f-16-fighting-falcon.json  →  { "slug": "f-16-fighting-falcon", "name": "F-16 Fighting Falcon", … }
//
// It never deletes data: existing per-entry files are overwritten only for fields that come from TypeScript, and any
// extra fields already added in JSON (operators, images, …) are kept. Phase A will edit the JSON files directly.
import { build } from 'esbuild';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'backend', 'data');
const TMP = path.join(ROOT, 'backend', 'tools', '.export-bundle.mjs');

const entry = `
export { TECH } from '@/data/tech';
export { PROFILES } from '@/data/profiles';
export { ERAS } from '@/data/history';
export { GLOSSARY } from '@/data/glossary';
export { TREATIES } from '@/data/treaties';
export { DOSSIERS, DOSSIER_READ } from '@/data/fighters';
export { WORLD_COUNTRIES } from '@/data/world';
`;
await build({
  stdin: { contents: entry, resolveDir: ROOT, loader: 'ts' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  alias: { '@': './src' },
  outfile: TMP,
  logLevel: 'error',
});
const m = await import(pathToFileURL(TMP).href + `?t=${Date.now()}`);
rmSync(TMP);

const write = (rel, data) => {
  const file = path.join(OUT, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
};
const readIfExists = (rel) => {
  const file = path.join(OUT, rel);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
};

// Country text → ISO3, exact name match only ("Pakistan / China" → ["PAK", "CHN"]). Anything that doesn't match
// exactly (e.g. "Multinational (Europe)", "Soviet Union") is left for a person to fill — never guessed.
const byName = new Map(m.WORLD_COUNTRIES.map((c) => [c.name, c.iso3]));
const isoList = (text) => text.split(/\s*\/\s*/).map((n) => byName.get(n)).filter(Boolean);

// ── equipment: one file per entry; dossier extras (operators, variants, milestones, gallery) folded in ──
let n = 0;
for (const t of m.TECH) {
  const rel = `equipment/${t.domain}/${t.slug}.json`;
  const prev = readIfExists(rel);
  const d = m.DOSSIERS[t.slug];
  const origin = isoList(t.country);
  const extra = {
    ...(origin.length && !prev.origin ? { origin } : {}),
    ...(d
      ? {
          status: prev.status ?? (/in service/i.test(d.status) ? 'in-service' : undefined),
          operators: prev.operators ?? d.operators.map((o, i) => ({ iso3: o.iso3, role: i === 0 ? 'primary' : 'operator', ...(o.note ? { notes: o.note } : {}) })),
          variants: prev.variants ?? d.variants.map((v) => ({ name: v.name, note: v.note })),
          milestones: prev.milestones ?? d.timeline.map((x) => ({ date: x.date, text: x.text })),
          // gallery photos (the primary photo is `image`); the dossier caption is a plain description, used as alt text
          images: prev.images ?? d.gallery.map((g) => ({ key: g.image, alt: g.caption })),
        }
      : {}),
  };
  delete prev.gallery; // older export name, replaced by `images`
  write(rel, { ...prev, ...t, ...extra });
  n++;
}

// ── countries (197) ──
write(
  'countries.json',
  m.WORLD_COUNTRIES.map((c) => ({ iso3: c.iso3, iso2: c.iso2, slug: c.slug, name: c.name, region: c.region })),
);

// ── country profiles (editorial) ──
let p = 0;
for (const [iso3, prof] of Object.entries(m.PROFILES)) {
  const rel = `profiles/${iso3}.json`;
  write(rel, { ...readIfExists(rel), ...prof });
  p++;
}

// ── history, glossary, treaties ──
write('history/eras.json', m.ERAS);
write('glossary.json', m.GLOSSARY);
write('treaties.json', m.TREATIES);

console.log(`Exported ${n} equipment entries, ${m.WORLD_COUNTRIES.length} countries, ${p} profiles, ${m.ERAS.length} eras, ${m.GLOSSARY.length} glossary terms, ${m.TREATIES.length} treaties → backend/data/`);
