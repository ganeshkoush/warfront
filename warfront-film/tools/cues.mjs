// Subtitle cues for every spoken line (typed lines included: they are on screen, so they are only in the .srt).
import fs from 'node:fs'; import path from 'node:path';
const D = process.argv[2];
const L = JSON.parse(fs.readFileSync(path.join(D, 'lines.json'))), V = JSON.parse(fs.readFileSync(path.join(D, 'voices/dur.json')));
const cues = L.map((l, i) => ({ t0: l.t, t1: +Math.min(Math.max(l.t + V[l.id] + 0.6, l.t + 1.8), L[i + 1]?.t ?? 1e9).toFixed(3), text: l.text }));
process.stdout.write(JSON.stringify(cues));
