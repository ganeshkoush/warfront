// One command to publish library data after editing backend/data/:
//
//   npm run data:library
//
// 1. validate_data.py  — stops here if the JSON breaks an editorial rule (errors only)
// 2. seed.py           — migrates the local database and loads the JSON
// 3. export.py         — writes src/data/generated/library.json + library-index.json, which the site builds from
//
// It uses the project-local Python in backend/.venv (see backend/README.md to create it).
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const backend = path.resolve('backend');
const venvPy = process.platform === 'win32' ? path.join(backend, '.venv', 'Scripts', 'python.exe') : path.join(backend, '.venv', 'bin', 'python');
const python = existsSync(venvPy) ? venvPy : 'python';

for (const step of ['validate_data.py', 'seed.py', 'export.py']) {
  console.log(`\n▶ ${step}`);
  const r = spawnSync(python, [step], { cwd: backend, stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`✕ ${step} failed — nothing after it was run.`);
    process.exit(r.status ?? 1);
  }
}
console.log('\n✓ Library data published to src/data/generated/.');
