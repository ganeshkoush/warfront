// Generates two-tone silhouettes of aircraft plates for the "Identify the silhouette" challenge.
// Each image gets its own Otsu threshold; the class that dominates the image border is treated as background (sky).
// Output: public/silhouettes/{imageId}.webp and src/data/silhouettes.generated.json (ids with a usable result).
// Run after self-host-images: node scripts/build-silhouettes.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const manifest = JSON.parse(fs.readFileSync('src/data/images.generated.json', 'utf8'));
// Air entries of the library (backend/data → export.py → library-index.json)
const index = JSON.parse(fs.readFileSync('src/data/generated/library-index.json', 'utf8'));
const ids = index.items.filter((t) => t.domain === 'air').map((t) => t.image);
const outDir = path.join('public', 'silhouettes');
fs.mkdirSync(outDir, { recursive: true });

const W = 640;
// Excluded after visual review of the contact sheet: busy backgrounds fragment the outline.
const REVIEWED_UNCLEAR = new Set([
  'j20', 'tejas', 'tb2', 'jf17', 'c2', 'mq9', 'gripen',
  // reviewed 2 Dec 2026 (Phase B entries): outlines broken up by background or camouflage
  'ilyushin-il-76', 'f-15-eagle', 'a-10-thunderbolt-ii', 'mikoyan-mig-29', 'sukhoi-su-35', 'shenyang-j-16', 'boeing-p-8-poseidon', 'tai-anka',
]);
const ok = [];
for (const id of [...new Set(ids)]) {
  const im = manifest[id];
  if (!im?.local) continue;
  const src = path.join('public', 'plates', `${im.local.base}-${im.local.widths[0]}.webp`);
  const { data, info } = await sharp(src).resize({ width: W }).greyscale().blur(1.2).raw().toBuffer({ resolveWithObject: true });
  const hist = new Array(256).fill(0);
  for (const v of data) hist[v]++;
  const total = data.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, best = 0, thr = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB, mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) (best = between), (thr = t);
  }
  // Which side touches the border more? That side is background.
  const { width: w, height: h } = info;
  let borderDark = 0, border = 0;
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) (border++, data[y * w + x] <= thr && borderDark++);
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) (border++, data[y * w + x] <= thr && borderDark++);
  const bgIsDark = borderDark / border > 0.5;
  let subject = 0;
  const out = Buffer.alloc(w * h * 3);
  for (let i = 0; i < data.length; i++) {
    const isSubject = bgIsDark ? data[i] > thr : data[i] <= thr;
    if (isSubject) subject++;
    const c = isSubject ? [17, 22, 18] : [220, 218, 208];
    out[i * 3] = c[0];
    out[i * 3 + 1] = c[1];
    out[i * 3 + 2] = c[2];
  }
  const share = subject / data.length;
  const borderClean = bgIsDark ? borderDark / border : 1 - borderDark / border;
  await sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 80 }).toFile(path.join(outDir, `${id}.webp`));
  // Usable when the subject is a sensible share of the frame and the border is mostly background.
  const usable = share > 0.03 && share < 0.55 && borderClean > 0.85 && !REVIEWED_UNCLEAR.has(id);
  console.log(`${id.padEnd(14)} thr ${thr} subject ${(share * 100).toFixed(1)}% border ${(borderClean * 100).toFixed(0)}% ${usable ? 'OK' : 'skip'}`);
  if (usable) ok.push(id);
  else fs.rmSync(path.join(outDir, `${id}.webp`));
}
fs.writeFileSync('src/data/silhouettes.generated.json', JSON.stringify(ok));
console.log(`${ok.length} usable silhouettes`);
