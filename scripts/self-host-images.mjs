// Downloads every Commons image in src/data/images.generated.json once, then writes optimised
// WebP variants to public/plates/{id}-{width}.webp and records the widths back into the manifest.
// Run after build-images.mjs:  node scripts/self-host-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const MANIFEST = path.join(ROOT, 'src/data/images.generated.json');
const CACHE = path.join(ROOT, '.cache/plates-src'); // raw downloads, git-ignored
const OUT = path.join(ROOT, 'public/plates');
const WIDTHS = [640, 1280, 1920];
const UA = 'WarfrontEduBuild/1.0 (educational data pipeline)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));

async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return 'cached';
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(90000) });
    if (res.ok) {
      const type = res.headers.get('content-type') || '';
      if (!type.startsWith('image/')) throw new Error(`Not an image (${type}): ${url}`);
      fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
      return 'downloaded';
    }
    if (res.status === 429 || res.status >= 500) {
      await sleep(2000 * 2 ** attempt);
      continue;
    }
    throw new Error(`${res.status} ${url}`);
  }
  throw new Error(`Gave up after retries: ${url}`);
}

const failures = [];
let bytes = 0;
for (const [id, im] of Object.entries(manifest)) {
  try {
    const raw = path.join(CACHE, `${id}.bin`);
    const urlFile = path.join(CACHE, `${id}.url`);
    // Re-download if the source image for this id has changed.
    if (fs.existsSync(urlFile) && fs.readFileSync(urlFile, 'utf8') !== im.src) fs.rmSync(raw, { force: true });
    // Commons throttles full-size originals hardest; fall back to its 960px thumbnail when they are refused.
    const status = await download(im.src, raw).catch((err) => (im.srcSmall && im.srcSmall !== im.src ? download(im.srcSmall, raw) : Promise.reject(err)));
    fs.writeFileSync(urlFile, im.src);
    // Content hash in the filename: safe to cache forever, never stale after a swap.
    const hash = crypto.createHash('sha1').update(fs.readFileSync(raw)).digest('hex').slice(0, 8);
    const base = `${id}.${hash}`;
    for (const f of fs.readdirSync(OUT)) if (f.startsWith(`${id}.`) && !f.startsWith(base + '-')) fs.rmSync(path.join(OUT, f));
    if (status === 'downloaded') await sleep(400);
    const meta = await sharp(raw).metadata();
    // Bound the long edge (not just width) so portrait images stay light.
    const outs = new Map();
    for (const target of WIDTHS) {
      const scale = Math.min(1, target / Math.max(meta.width, meta.height));
      const w = Math.round(meta.width * scale);
      if (outs.has(w)) continue;
      const file = path.join(OUT, `${base}-${w}.webp`);
      if (!fs.existsSync(file)) {
        await sharp(raw).resize({ width: w }).webp({ quality: 72, effort: 5 }).toFile(file);
      }
      outs.set(w, file);
      bytes += fs.statSync(file).size;
    }
    const widths = [...outs.keys()].sort((a, b) => a - b);
    im.local = { base, widths, w: meta.width, h: meta.height };
    process.stdout.write(`${id} ${status} ${widths.join('/')}\n`);
  } catch (e) {
    failures.push(`${id}: ${e.message}`);
  }
}
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
console.log(`\nplates: ${Object.keys(manifest).length - failures.length}/${Object.keys(manifest).length}, ${(bytes / 1e6).toFixed(1)} MB in public/plates`);
if (failures.length) {
  console.log('FAILED', failures);
  process.exit(1);
}
