// Re-export the TypeScript equipment library to backend/data/equipment.json
// Run from the project ROOT (the folder that contains package.json):
//   npx esbuild backend/tools/export-tech.mjs --bundle --platform=node --format=esm --alias:@=./src --outfile=backend/tools/.export.mjs && node backend/tools/.export.mjs
import { TECH } from '../../src/data/tech.ts';
import { writeFileSync } from 'node:fs';

writeFileSync('backend/data/equipment.json', JSON.stringify(TECH, null, 2));
console.log(`Exported ${TECH.length} entries to backend/data/equipment.json`);
