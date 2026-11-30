// Checks that every wp('Title') reference in the data files resolves to an existing Wikipedia article.
// Run: node scripts/check-sources.mjs
import fs from 'node:fs';

const files = fs.readdirSync('src/data').filter((f) => f.endsWith('.ts')).map((f) => `src/data/${f}`);
const txt = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const titles = [...new Set([...txt.matchAll(/wp\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1].replace(/\\'/g, "'")))];
const UA = 'WarfrontEduBuild/1.0 (educational data pipeline)';
const missing = [];
for (let i = 0; i < titles.length; i += 40) {
  const batch = titles.slice(i, i + 40);
  const u = `https://en.wikipedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(batch.join('|'))}`;
  let j;
  for (let t = 0; t < 6 && !j; t++) {
    const text = await (await fetch(u, { headers: { 'User-Agent': UA } })).text();
    if (text.startsWith('{')) j = JSON.parse(text);
    else await new Promise((r) => setTimeout(r, 4000 * (t + 1)));
  }
  if (!j) throw new Error('Wikipedia API unavailable');
  for (const p of Object.values(j.query.pages)) if (p.missing !== undefined) missing.push(p.title);
  await new Promise((r) => setTimeout(r, 1500));
}
console.log(`${titles.length} titles checked; missing:`, missing);
if (missing.length) process.exitCode = 1;
