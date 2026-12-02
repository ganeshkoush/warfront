// Export the TypeScript reference data (src/data/*.ts) into backend/data/. Run from the project ROOT:
//
//   npm run data:to-backend
//
// Since Phase A, LIBRARY ENTRIES ARE NOT EXPORTED: backend/data/equipment/**.json is their single source of truth
// (edit those files, then `npm run data:library`). This tool still exports the data that is maintained in TypeScript
// for now — countries, country profiles, history eras, glossary and treaties — keeping any fields added in JSON.
//
// HOW IT WORKS (for learning): esbuild bundles a tiny entry file that imports the TypeScript modules (resolving the
// "@/" alias to ./src) into one temporary JavaScript file; Node then runs it.
import { build } from 'esbuild';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'backend', 'data');
const TMP = path.join(ROOT, 'backend', 'tools', '.export-bundle.mjs');

await build({
  stdin: {
    contents: `
export { PROFILES } from '@/data/profiles';
export { ERAS } from '@/data/history';
export { GLOSSARY } from '@/data/glossary';
export { TREATIES } from '@/data/treaties';
export { WORLD_COUNTRIES } from '@/data/world';
`,
    resolveDir: ROOT,
    loader: 'ts',
  },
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

write('countries.json', m.WORLD_COUNTRIES.map((c) => ({ iso3: c.iso3, iso2: c.iso2, slug: c.slug, name: c.name, region: c.region })));
let p = 0;
for (const [iso3, prof] of Object.entries(m.PROFILES)) {
  const rel = `profiles/${iso3}.json`;
  write(rel, { ...readIfExists(rel), ...prof });
  p++;
}
write('history/eras.json', m.ERAS);
write('glossary.json', m.GLOSSARY);
write('treaties.json', m.TREATIES);

console.log(`Exported ${m.WORLD_COUNTRIES.length} countries, ${p} profiles, ${m.ERAS.length} eras, ${m.GLOSSARY.length} glossary terms, ${m.TREATIES.length} treaties → backend/data/ (library entries are edited in backend/data/equipment/ directly)`);
