// film.js — WARFRONT · "Every figure sourced" (Dark Tech Keynote)
// One pure function of time: renderFilm(g, t). Everything is seeded; no state carries between frames.
import * as E from './engine.js';
const { W, H, PAL, clamp, lerp, seg, ss, eo, ei, eio, back, mulberry, hash, TAU, rr, font, rgba } = E;

let TL, K, LINES, DUR_V, WORDS, TILES, LAND;
export let DUR = 52;
export function init(data) {
  ({ TL, LINES, DUR_V, WORDS, TILES, LAND } = data);
  K = TL.K; DUR = TL.dur;
  E.setAccent(TL.accent); PAL.red = TL.problem;
  buildStorm(); buildGrid();
}
const BEAT = 0.625;
const ACC = () => PAL.accent;

// ───────────────────────── helpers ─────────────────────────
const wordT = (id, i) => { const l = LINES.find(x => x.id === id); const w = WORDS[id]?.[i]; return l.t + Math.max(0, w ? w[1] : 0); };
const wordIndex = (id, word) => (WORDS[id] || []).findIndex(w => w[0].toLowerCase().replace(/[^a-z]/g, '') === word);
function txt(g, s, x, y, px, wt = 500, fam = 'ui', color = PAL.text, align = 'left', base = 'alphabetic', track = 0) {
  g.font = font(px, wt, fam); g.fillStyle = color; g.textAlign = align; g.textBaseline = base;
  if (g.letterSpacing !== undefined) g.letterSpacing = `${track * px}px`;
  g.fillText(s, x, y);
  if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
}
/** CRT-off squash: 1 → open, 0 → gone (vertical first, then horizontal) */
function crt(g, cx, cy, p, draw) {
  if (p <= 0) return;
  const sy = p > 0.35 ? lerp(0.015, 1, ei(seg(p, 0.35, 1)) ** 0.35) : 0.015;
  const sx = p > 0.35 ? 1 : lerp(0.0, 1, seg(p, 0, 0.35));
  g.save(); g.translate(cx, cy); g.scale(sx, sy); g.translate(-cx, -cy); draw(); g.restore();
  if (p < 0.6) { g.save(); E.glow(g, cx, cy, 140 * sx + 20, '#cfd8ff', 0.18 * (1 - p)); g.restore(); }
}
/** WARFRONT reticle cursor (the product's own cursor: ring + dot + four ticks) */
function reticle(g, x, y, s = 1, o = {}) {
  const { press = 0, spin = 0, alpha = 1, color = ACC() } = o;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y);
  const r = 26 * s * (1 - 0.35 * press);
  E.glow(g, 0, 0, r * 2.4, color, 0.25);
  g.strokeStyle = color; g.lineWidth = 2.2 * s; g.shadowColor = rgba(color, 0.9); g.shadowBlur = 14 * s;
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.rotate(spin);
  for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); g.moveTo(r + 6 * s, 0); g.lineTo(r + 16 * s, 0); g.stroke(); }
  g.fillStyle = color; g.beginPath(); g.arc(0, 0, 4.5 * s * (1 + press), 0, TAU); g.fill();
  g.restore();
}
/** WARFRONT mark: square + W stroke */
function mark(g, x, y, s, o = {}) {
  const { alpha = 1, accent = true } = o;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.scale(s / 18, s / 18);
  g.strokeStyle = PAL.text; g.lineWidth = 1.1; g.strokeRect(-8.5, -8.5, 17, 17);
  g.strokeStyle = accent ? ACC() : PAL.dim; g.lineWidth = 1.5; g.shadowColor = rgba(ACC(), accent ? 0.8 : 0); g.shadowBlur = 6;
  g.beginPath(); g.moveTo(-5, -4); g.lineTo(-2.5, 4); g.lineTo(0, -2); g.lineTo(2.5, 4); g.lineTo(5, -4); g.stroke();
  g.restore();
}

// ───────────────────────── act 1: the ranking storm ─────────────────────────
const TITLES = ['TOP 10 MILITARIES', 'STRONGEST ARMY?', 'POWER INDEX', 'WHO WOULD WIN?', 'FIREPOWER SCORE', 'MIGHT RANKING', 'GLOBAL POWER LIST', 'RANKED: #1–#50'];
const SCORES = ['9.4/10', '#1', '98.7', '#3', '8.9', '+12', '#7', '97.2', '#1?', '9.9'];
let STORM = [], HERO;
function buildStorm() {
  const R = mulberry(4242); STORM = [];
  const perBeat = [2, 2, 2, 2, 4, 4, 4, 4, 8, 8, 8, 8, 16, 16, 16, 16, 16, 16];   // bars 1–4, then 2 beats of bar 5
  perBeat.forEach((n, b) => {
    for (let k = 0; k < n; k++) {
      const t = b * BEAT + (k / n) * BEAT;                    // spawns on subdivisions of the beat
      const type = ['rank', 'score', 'notif', 'chart'][Math.floor(R() * 4)];
      const ang = R() * TAU, rad = Math.sqrt(R()) * 1;
      STORM.push({
        t, type, b,
        x: W / 2 + Math.cos(ang) * rad * 900, y: H / 2 + Math.sin(ang) * rad * 470,
        z: R() * 0.35, rot: (R() - 0.5) * 0.12,
        title: TITLES[Math.floor(R() * TITLES.length)], score: SCORES[Math.floor(R() * SCORES.length)],
        w: type === 'notif' ? 360 : type === 'chart' ? 220 : type === 'rank' ? 260 : 230, seed: Math.floor(R() * 1e6), pan: R() * 2 - 1,
      });
    }
  });
  // the hero card: a big unsourced "score" card near the centre, spawned on the downbeat of bar 4
  HERO = { t: 7.5, type: 'score', x: W / 2 + 60, y: H / 2 - 30, z: 0.12, rot: 0, title: 'MILITARY STRENGTH', score: '9.4/10', w: 300, seed: 7, hero: true };
  STORM.push(HERO);
}
function stormCard(g, c, a = 1) {
  const R = mulberry(c.seed);
  const h = c.type === 'notif' ? 76 : c.type === 'chart' ? 150 : c.type === 'rank' ? 170 : 170;
  const x = -c.w / 2, y = -h / 2;
  E.panel(g, x, y, c.w, h, { r: 14, fill: '#161A22', cheap: !c.hero, shadow: 1, alpha: a });
  g.save(); g.globalAlpha *= a;
  if (c.type === 'notif') {
    g.fillStyle = PAL.red; rr(g, x + 16, y + 20, 36, 36, 10); g.fill();
    txt(g, '!', x + 34, y + 46, 22, 800, 'ui', '#14110a', 'center');
    txt(g, 'BREAKING', x + 66, y + 32, 13, 700, 'mono', PAL.dim);
    txt(g, c.title.slice(0, 22), x + 66, y + 56, 19, 600);
    E.badge(g, x + c.w - 22, y + 18, String(1 + Math.floor(R() * 99)), 1);
  } else if (c.type === 'rank') {
    txt(g, c.title, x + 18, y + 30, 13, 700, 'mono', PAL.dim, 'left', 'alphabetic', 0.08);
    for (let i = 0; i < 4; i++) {
      const yy = y + 54 + i * 28;
      txt(g, `#${i + 1}`, x + 18, yy + 10, 15, 700, 'mono', i === 0 ? PAL.red : PAL.mute);
      g.fillStyle = 'rgba(255,255,255,.10)'; rr(g, x + 56, yy, 120 - i * 14 + R() * 30, 12, 6); g.fill();
      txt(g, (99 - i * 3 - R() * 3).toFixed(1), x + c.w - 18, yy + 11, 14, 600, 'mono', PAL.dim, 'right');
    }
  } else if (c.type === 'chart') {
    txt(g, c.title.slice(0, 18), x + 16, y + 28, 12, 700, 'mono', PAL.dim);
    for (let i = 0; i < 6; i++) { const bh = 20 + R() * 70; g.fillStyle = i === 0 ? PAL.red : 'rgba(255,255,255,.14)'; g.fillRect(x + 18 + i * 32, y + h - 18 - bh, 20, bh); }
  } else {
    txt(g, c.title, x + 18, y + 32, 13, 700, 'mono', PAL.dim, 'left', 'alphabetic', 0.08);
    txt(g, c.score, x + 18, y + 104, c.hero ? 64 : 58, 600, 'disp', PAL.text, 'left', 'alphabetic', -0.03);
    g.fillStyle = PAL.red; rr(g, x + c.w - 74, y + 16, 56, 24, 12); g.fill();
    txt(g, 'HOT', x + c.w - 46, y + 33, 12, 800, 'mono', '#14110a', 'center');
    txt(g, 'source: —', x + 18, y + h - 22, 14, 500, 'mono', PAL.mute);
  }
  g.restore();
}
/** Spawn pose per type (one motion per element type) */
function spawnPose(c, age) {
  const p = clamp(age / 0.26);
  switch (c.type) {
    case 'notif': return { dx: (1 - eo(p)) * 90, dy: 0, s: 1, a: clamp(age / 0.12) };                          // slide in from the right
    case 'chart': return { dx: (1 - eo(p)) * -260, dy: (1 - eo(p)) * 120, s: 1, a: clamp(age / 0.1), r: (1 - eo(p)) * -0.5 }; // fling
    case 'rank': return { dx: 0, dy: -34 * (1 - back(p, 2.2)), s: 1, a: clamp(age / 0.1) };                    // drop + bounce
    default: return { dx: 0, dy: 0, s: lerp(0.94, 1, back(p, 2.4)), a: clamp(age / 0.08) };                    // pop
  }
}
/** frozen time inside the storm: stops at the click */
const stormClock = t => Math.min(t, K.click);
const RETRACT = { chart: 0, notif: 1, rank: 2, score: 2 };     // one group per beat after the freeze
function stormCamera(t) {
  const ts = stormClock(t);
  const push = lerp(1.0, 1.22, eio(seg(ts, 0, K.click)));
  const wob = seg(ts, 3, K.click) ** 1.5;
  let cam = { x: W / 2 + Math.sin(ts * 1.7) * 14 * wob, y: H / 2 + Math.cos(ts * 1.3) * 10 * wob, zoom: push, rot: (0.6 + 1.2 * wob) * Math.PI / 180 * Math.sin(ts * 0.6 + 1) };
  // push-in through the frozen frame onto the hero card
  const pi = eio(seg(t, K.click + 0.05, K.silenceEnd));
  if (pi > 0) cam = { x: lerp(cam.x, HERO.x, pi), y: lerp(cam.y, HERO.y + 20, pi), zoom: lerp(cam.zoom, 2.35, pi), rot: lerp(cam.rot, 0, pi) };
  return cam;
}
function drawStorm(g, t) {
  const ts = stormClock(t);
  const c0 = stormCamera(t), cam = E.camera(c0);
  E.bg(g); const p0 = cam.proj(0, 0); E.grid(g, { ox: p0.x, oy: p0.y, scale: p0.s });
  const tremble = t > K.click - 1 && t < K.click ? seg(t, K.click - 1, K.click) * 2.4 : 0;
  const order = STORM.filter(c => c.t <= ts).sort((a, b) => (a.hero ? 1 : 0) - (b.hero ? 1 : 0) || a.z - b.z || a.t - b.t);
  for (const c of order) {
    // put-away: groups retract one per beat (CRT-off squash), the hero waits for its own collapse
    let open = 1;
    if (!c.hero && t > K.put0) open = 1 - seg(t, K.put0 + RETRACT[c.type] * BEAT, K.put0 + RETRACT[c.type] * BEAT + 0.24);
    if (open <= 0) continue;
    const sp = spawnPose(c, ts - c.t);
    const pr = cam.proj(c.x + sp.dx, c.y + sp.dy, c.z); if (!pr) continue;
    const jx = tremble ? (hash(c.seed + Math.floor(t * 24)) - 0.5) * tremble * 2 : 0;
    g.save(); g.translate(pr.x + jx, pr.y); g.rotate(c.rot + (sp.r || 0) + c0.rot); g.scale(pr.s * sp.s, pr.s * sp.s);
    if (c.z > 0.22) g.filter = `blur(${((c.z - 0.22) * 18 * pr.s).toFixed(1)}px)`;
    if (!c.hero && t > K.click) g.globalAlpha *= lerp(1, 0.45, seg(t, K.click, K.click + 0.3));
    if (c.hero) {
      // the hero card loses its amber with the last group, then collapses into a line for the stat card
      const p = 1 - seg(t, K.flip0, K.flip0 + 0.22);
      crt(g, 0, 0, p, () => stormCard(g, { ...c, type: 'score' }, sp.a));
    } else crt(g, 0, 0, open, () => stormCard(g, c, sp.a));
    g.restore();
  }
  // the cursor (protagonist) flies in on a curve, winds up, clicks
  if (t >= K.cursorIn && t < K.flip0) {
    const target = cam.proj(HERO.x + 40, HERO.y + 34, 0);
    const p = seg(t, K.cursorIn, K.cursorIn + 0.95);
    const from = { x: W * 1.1, y: H * 0.95 };
    const q = back(p, 1.3), bend = Math.sin(Math.PI * Math.min(1, p)) * -160;
    const x = lerp(from.x, target.x, q) + bend * 0.3, y = lerp(from.y, target.y, q) + bend;
    const wind = seg(t, K.click - 0.36, K.click), contact = t >= K.click && t < K.click + 2 / 24;
    const press = contact ? 1 : wind * 0.35 * (t < K.click ? 1 : 0);
    const sp = t < K.click ? (t - K.cursorIn) * 2.2 + wind * 3 : (K.click - K.cursorIn) * 2.2 + 3;
    if (p < 1) { const pts = []; for (let i = 0; i <= 12; i++) { const u = Math.max(0, p - 0.25 + i * 0.25 / 12); const qq = back(u, 1.3), bb = Math.sin(Math.PI * Math.min(1, u)) * -160; pts.push([lerp(from.x, target.x, qq) + bb * 0.3, lerp(from.y, target.y, qq) + bb]); } E.trail(g, pts, { width: 5 }); }
    reticle(g, x, y, 1.1, { press, spin: sp, alpha: 1 - seg(t, K.put0 + 1.2, K.flip0) });
  }
  E.vignette(g, 0.52);
  return cam;
}

// ───────────────────────── act 2: the sourced stat card ─────────────────────────
const STAT = { w: 820, h: 470 };
function statCanvas(t) {
  const [c, g] = E.buf('stat', STAT.w + 80, STAT.h + 80);
  g.clearRect(0, 0, c.width, c.height); g.translate(40, 40);
  const { w, h } = STAT;
  E.panel(g, 0, 0, w, h, { r: 22, fill: PAL.surf2, shadow: 0.9 });
  txt(g, 'INDIA  ·  MILITARY EXPENDITURE', 44, 64, 18, 600, 'mono', PAL.dim, 'left', 'alphabetic', 0.12);
  mark(g, w - 56, 56, 26, { accent: false });
  // the value: the one accent element
  g.save(); g.shadowColor = rgba(ACC(), 0.7); g.shadowBlur = 30; txt(g, '$92.1 bn', 40, 196, 128, 600, 'disp', ACC(), 'left', 'alphabetic', -0.045); g.restore();
  const rows = [['VALUE', '92.1 billion', 'value'], ['UNIT', 'current US$', 'unit'], ['YEAR', '2025', 'year'], ['SOURCE', 'SIPRI via World Bank  ↗', 'source']];
  rows.forEach(([k, v, word], i) => {
    const y = 250 + i * 52;
    const wi = wordIndex('v04', word), on = wi >= 0 ? seg(t, wordT('v04', wi) - 0.08, wordT('v04', wi) + 0.12) : 1;
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(44, y - 2, w - 88, 1);
    txt(g, k, 44, y + 34, 17, 600, 'mono', mix2(PAL.mute, PAL.dim, on), 'left', 'alphabetic', 0.14);
    txt(g, v, 220, y + 34, 26, 500, 'ui', mix2('#3A4050', PAL.text, on));
    // a felt tick mark lands when the word is spoken
    if (on > 0) { g.save(); g.globalAlpha = on; g.strokeStyle = PAL.text; g.lineWidth = 2.4; g.beginPath(); g.moveTo(w - 78, y + 25); g.lineTo(w - 68, y + 34); g.lineTo(w - 50, y + 16); g.stroke(); g.restore(); }
  });
  return c;
}
const mix2 = (a, b, t) => E.mix(a.startsWith('#') ? a : '#5C6272', b.startsWith('#') ? b : '#E8EAF0', clamp(t));
function drawStat(g, t, frame) {
  // expands out of the hero card's collapsed line (UI expand), turns in from 3/4 while light sweeps
  const open = seg(t, K.flip0 + 0.22, K.land);
  const cx = W / 2, cy = H / 2 - 20 - toastLift(t);
  if (open <= 0) return;
  const src = statCanvas(t);
  const rot = lerp(-0.32, 0, eio(seg(t, K.land - 0.2, K.land + 2.4)));
  const sweep = seg(t, K.land - 0.1, K.land + 1.3);
  const [lc, lg] = E.buf('statlit', src.width, src.height); lg.clearRect(0, 0, lc.width, lc.height);
  E.lightReveal(lg, src, 0, 0, src.width, src.height, sweep, { base: 0.12, glint: 0.2, soft: 420 });
  const scale = frame?.scale ?? 1;
  const w = src.width * scale, h = src.height * scale;
  crt(g, cx, cy, back(open, 1.2), () => E.perspective(g, lc, frame?.x ?? cx, frame?.y ?? cy, w, h, rot, { slices: 120 }));
}

// ───────────────────────── act 3: every country (grid) ─────────────────────────
const TILE = 64, GAP = 12, ROW = 120;
let GRID = [], GRID_W = 0, GRID_H = 0, IND;
function buildGrid() {
  GRID = []; let y = 0;
  TILES.forEach((r, ri) => {
    r.tiles.forEach(([iso, a, spend], i) => GRID.push({ iso, a, spend, region: r.region, ri, x: 240 + i * (TILE + GAP) + TILE / 2, y: y + TILE / 2 }));
    y += ROW;
  });
  GRID_W = 240 + Math.max(...TILES.map(r => r.tiles.length)) * (TILE + GAP); GRID_H = y;
  IND = GRID.find(c => c.iso === 'IND');
  // spawn order: ring outward from India, accelerating (each bar adds more)
  const d = c => Math.hypot(c.x - IND.x, (c.y - IND.y) * 1.6);
  const sorted = GRID.filter(c => c !== IND).sort((a, b) => d(a) - d(b));
  const t0 = K.pull0 + 0.9, t1 = K.pull1 - 1.6;
  sorted.forEach((c, i) => { const u = (i + 1) / sorted.length; c.t = t0 + (t1 - t0) * Math.pow(u, 0.55); });
  // quantise to sixteenths so every tile lands on the grid of the score
  sorted.forEach(c => { c.t = Math.round(c.t / (BEAT / 4)) * (BEAT / 4); });
  IND.t = K.pull0 + 0.6;
}
function gridCam(t) {
  // continuous pull-back keyed per bar, interpolated in log space with continuous velocity
  const keys = [[K.pull0, Math.log(5.2)], [K.pull0 + 2.5, Math.log(2.4)], [K.pull0 + 5, Math.log(1.05)], [K.pull0 + 7.5, Math.log(0.5)], [K.pull1, Math.log(0.41)]];
  const z = Math.exp(hermite(keys, t));
  const u = eio(seg(t, K.pull0 + 1.0, K.pull0 + 7.5));
  const cxw = lerp(IND.x, GRID_W / 2 + 40, u), cyw = lerp(IND.y, GRID_H / 2 - 30, u);
  return E.camera({ x: cxw, y: cyw - toastLift(t) / z, zoom: z });
}
function hermite(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[keys.length - 1][0]) return keys[keys.length - 1][1];
  let i = 0; while (t > keys[i + 1][0]) i++;
  const [t0, v0] = keys[i], [t1, v1] = keys[i + 1], h = t1 - t0, s = (t - t0) / h;
  const slope = j => { const a = keys[Math.max(0, j - 1)], b = keys[Math.min(keys.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const m0 = slope(i) * h, m1 = slope(i + 1) * h;
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * m1;
}
function tile(g, c, t, o = {}) {
  const age = t - c.t; if (age < 0) return;
  const s = lerp(0.6, 1, back(clamp(age / 0.22), 2.0)), a = clamp(age / 0.08);
  const self = c === IND;
  const missing = c.a === 'l' && t > wordT('v06', Math.max(0, wordIndex('v06', 'missing'))) - 0.3;
  g.save(); g.translate(c.x, c.y); g.scale(s, s); g.globalAlpha *= a * (o.alpha ?? 1);
  if (c.a === 'l') {
    g.strokeStyle = missing ? 'rgba(232,234,240,.55)' : 'rgba(255,255,255,.18)'; g.setLineDash([5, 5]); g.lineWidth = 1.5;
    rr(g, -TILE / 2 + 1, -TILE / 2 + 1, TILE - 2, TILE - 2, 12); g.stroke(); g.setLineDash([]);
    txt(g, '—', 0, 10, 22, 500, 'ui', missing ? PAL.text : PAL.mute, 'center');
  } else {
    E.panel(g, -TILE / 2, -TILE / 2, TILE, TILE, { r: 12, fill: self ? '#2A1714' : c.a === 'p' ? PAL.surf3 : PAL.surf2, cheap: true, shadow: 0.7 });
    if (self) { g.save(); g.strokeStyle = ACC(); g.lineWidth = 2; g.shadowColor = rgba(ACC(), .9); g.shadowBlur = 16; rr(g, -TILE / 2, -TILE / 2, TILE, TILE, 12); g.stroke(); g.restore(); }
    const bar = c.spend > 0 ? clamp(Math.log10(c.spend * 10) / 4.1, 0.08, 1) : 0;
    g.fillStyle = self ? ACC() : 'rgba(255,255,255,.22)'; rr(g, -TILE / 2 + 10, TILE / 2 - 14, (TILE - 20) * bar, 4, 2); g.fill();
  }
  txt(g, c.iso, 0, -6, 15, 600, 'mono', self ? ACC() : c.a === 'l' ? PAL.mute : PAL.dim, 'center', 'alphabetic', 0.06);
  g.restore();
}
function drawGrid(g, t, collapse = 0) {
  const cam = gridCam(t);
  E.bg(g); const p0 = cam.proj(0, 0); E.grid(g, { ox: p0.x, oy: p0.y, scale: p0.s, alpha: 1 - collapse });
  cam.apply(g);
  if (collapse > 0) { const k = 1 - ei(collapse); g.translate(GRID_W / 2, GRID_H / 2); g.scale(k, k); g.translate(-GRID_W / 2, -GRID_H / 2); }
  TILES.forEach((r, ri) => {
    const first = GRID.find(c => c.ri === ri), shown = t - first.t;
    const lab = clamp((t - (K.pull0 + 3.2)) / 0.4) * clamp(shown / 0.3);
    if (lab > 0) { g.save(); g.globalAlpha = lab; txt(g, r.region.toUpperCase(), 200, ri * ROW + TILE / 2 + 6, 17, 600, 'mono', PAL.dim, 'right', 'alphabetic', 0.12); txt(g, String(r.tiles.length), 200, ri * ROW + TILE / 2 + 30, 15, 500, 'mono', PAL.mute, 'right'); g.restore(); }
  });
  for (const c of GRID) tile(g, c, t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // the stat card collapses into India's tile (UI collapse)
  if (t < K.pull0 + 0.75) {
    const p = eio(seg(t, K.pull0, K.pull0 + 0.7));
    const pr = cam.proj(IND.x, IND.y);
    drawStat(g, t, { x: lerp(W / 2, pr.x, p), y: lerp(H / 2 - 20, pr.y, p), scale: lerp(1, (TILE * pr.s) / (STAT.w + 80), p) });
  }
  E.vignette(g, 0.5);
  return cam;
}

// ───────────────────────── act 4: the number ─────────────────────────
function drawNumber(g, t) {
  E.bg(g, { lift: 0.8 }); E.grid(g, { ox: W / 2, oy: H / 2, alpha: 0.6 });
  const open = seg(t, K.num0, K.num0 + 0.25), close = seg(t, K.num1 - 0.3, K.num1);
  g.save();
  const cy = H / 2 + 150;
  g.translate(W / 2, H / 2); g.scale(lerp(0.2, 1, back(open, 1.3)) * (1 - ei(close)), lerp(0.2, 1, back(open, 1.3)) * lerp(1, 0.02, ei(close))); g.translate(-W / 2, -H / 2);
  E.scramble(g, '197', W / 2, cy, t, K.locks, { px: 520, wt: 600, fam: 'disp', align: 'center', tracking: -0.045, color: PAL.text });
  g.restore();
  E.vignette(g, 0.55);
}

// ───────────────────────── act 5: the globe + library ─────────────────────────
let _d3proj = null;
function globeCanvas(t, R) {
  const [c, g] = E.buf('globe', Math.ceil(R * 2 + 80), Math.ceil(R * 2 + 80));
  g.clearRect(0, 0, c.width, c.height);
  const cx = c.width / 2, cy = c.height / 2;
  const lon = lerp(-42, -24, seg(t, K.globe0, K.lib1));          // stays on the Atlantic hemisphere
  const proj = window.d3.geoOrthographic().scale(R).translate([cx, cy]).rotate([-lon, -14]).clipAngle(90);
  _d3proj = proj;
  const path = window.d3.geoPath(proj, g);
  // sphere: lit dark surface
  const sg = g.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.1, cx, cy, R);
  sg.addColorStop(0, '#1C2130'); sg.addColorStop(1, '#0C0E14');
  g.fillStyle = sg; g.beginPath(); path({ type: 'Sphere' }); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.beginPath(); path(window.d3.geoGraticule10()); g.stroke();
  // land only, no borders
  const lg = g.createLinearGradient(0, cy - R, 0, cy + R); lg.addColorStop(0, '#3A4152'); lg.addColorStop(1, '#262B38');
  g.fillStyle = lg; g.beginPath(); path(LAND); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; g.beginPath(); path(LAND); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); path({ type: 'Sphere' }); g.stroke();
  return [c, proj];
}
const NGA = [8.1, 9.6];   // lon, lat (approximate centre of Nigeria)
function drawGlobe(g, t) {
  E.bg(g); E.grid(g, { ox: W / 2, oy: H / 2 });
  const open = seg(t, K.globe0, K.globe0 + 0.3);
  const libP = eio(seg(t, K.lib0 - 0.2, K.lib0 + 0.6));           // globe slides left and shrinks into a card for the library track
  const R = 400 * lerp(1, 0.55, libP);
  const [src, proj] = globeCanvas(t, 400);
  const cx = lerp(W / 2 - 220, 330, libP), cy = H / 2 - 10 - toastLift(t);
  E.glow(g, cx, cy, R * 1.6, '#3B4CCA', 0.10);
  const [lc, lgc] = E.buf('globelit', src.width, src.height); lgc.clearRect(0, 0, lc.width, lc.height);
  E.lightReveal(lgc, src, 0, 0, src.width, src.height, seg(t, K.sweep0, K.sweep1), { base: 0.06, glint: 0.18, soft: 360, angle: 0.4 });
  const s = (R / 400) * lerp(0.05, 1, back(open, 1.2));
  const gone = seg(t, K.lib0 + 0.5, K.lib0 + 0.74);
  if (gone < 1) crt(g, cx, cy, 1 - gone, () => { g.save(); g.translate(cx, cy); g.scale(s, s * lerp(0.03, 1, eo(open))); g.drawImage(lc, -lc.width / 2, -lc.height / 2); g.restore(); });
  // the product's selection: a marker, then the preview card
  const sel = seg(t, K.sweep1 + 0.3, K.sweep1 + 0.6);
  if (sel > 0 && libP < 1) {
    const p = proj(NGA); const mx = cx + (p[0] - src.width / 2) * s, my = cy + (p[1] - src.height / 2) * s;
    const a = 1 - libP;
    g.save(); g.globalAlpha = a;
    reticle(g, mx, my, 0.8 * back(sel, 1.6), { spin: t * 2, press: t > K.sweep1 + 0.62 && t < K.sweep1 + 0.62 + 2 / 24 ? 1 : 0 });
    const cp = seg(t, K.sweep1 + 0.7, K.sweep1 + 0.95);
    if (cp > 0) {
      const x = W / 2 + 250, y = H / 2 - 190 - toastLift(t);
      g.translate(0, (1 - back(cp, 1.3)) * 30); g.globalAlpha = a * cp;
      E.panel(g, x, y, 520, 300, { r: 20, fill: PAL.surf2 });
      txt(g, 'AFRICA', x + 34, y + 52, 16, 600, 'mono', PAL.dim, 'left', 'alphabetic', 0.14);
      txt(g, 'Nigeria', x + 32, y + 112, 58, 600, 'disp', PAL.text, 'left', 'alphabetic', -0.03);
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 34, y + 140, 452, 1);
      txt(g, 'EXPENDITURE', x + 34, y + 180, 14, 600, 'mono', PAL.mute, 'left', 'alphabetic', 0.12);
      txt(g, '$2.1 bn', x + 34, y + 230, 44, 600, 'disp', PAL.text);
      txt(g, '2025 · SIPRI via World Bank', x + 34, y + 266, 16, 500, 'mono', PAL.dim);
      txt(g, 'OPEN PROFILE →', x + 486, y + 266, 15, 700, 'mono', ACC(), 'right', 'alphabetic', 0.1);
    }
    g.restore();
  }
  if (libP > 0) drawLibrary(g, t, libP);
  E.vignette(g, 0.5);
}
const LIB = [
  ['air', 'Embraer C-390', 'Brazil', '2015'], ['naval', 'Kalvari class', 'India', '2017'], ['land', 'Ratel', 'South Africa', '1976'],
  ['systems', 'Galileo', 'Europe', '2005'], ['air', 'KAI KF-21', 'South Korea', '2022'], ['land', 'Type 10', 'Japan', '2012'],
  ['naval', 'Hobart class', 'Australia', '2017'], ['land', 'Patria AMV', 'Finland', '2004'], ['air', 'HAL Dhruv', 'India', '1992'],
  ['systems', 'GLONASS', 'Soviet Union', '1982'], ['naval', 'Riachuelo class', 'Brazil', '2022'], ['land', 'Leclerc', 'France', '1992'],
];
const TABS = [['air', 'AIR'], ['naval', 'NAVAL'], ['land', 'LAND'], ['systems', 'TECHNOLOGY']];
function glyph(g, kind, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = 'rgba(232,234,240,.55)'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.beginPath();
  if (kind === 'air') { g.moveTo(-40, 6); g.lineTo(40, 0); g.lineTo(-40, -6); g.moveTo(-6, 2); g.lineTo(-22, 26); g.moveTo(-6, -2); g.lineTo(-22, -26); }
  else if (kind === 'naval') { g.moveTo(-44, 0); g.lineTo(44, 0); g.lineTo(34, 14); g.lineTo(-38, 14); g.closePath(); g.moveTo(-8, 0); g.lineTo(-8, -14); g.lineTo(10, -14); g.lineTo(10, 0); }
  else if (kind === 'land') { g.roundRect(-40, -4, 80, 18, 9); g.moveTo(-26, -4); g.lineTo(-18, -18); g.lineTo(18, -18); g.lineTo(26, -4); }
  else { g.arc(0, 0, 10, 0, TAU); g.moveTo(40, 0); g.ellipse(0, 0, 40, 14, -0.3, 0, TAU); }
  g.stroke(); g.restore();
}
function drawLibrary(g, t, p) {
  // slow lateral track across the library plane
  const trackX = lerp(0, -1350, eio(seg(t, K.lib0, K.lib1 + 0.4)));
  const x0 = 640 + trackX, y0 = 340 - toastLift(t);
  g.save(); g.globalAlpha = p;
  // domain tabs light as they are spoken
  TABS.forEach(([id, label], i) => {
    const wi = wordIndex('v08', label.toLowerCase());
    const on = wi >= 0 ? seg(t, wordT('v08', wi) - 0.05, wordT('v08', wi) + 0.1) : 0;
    const tx = 640 + i * 200, ty = 190 - toastLift(t);
    g.fillStyle = on > 0 ? `rgba(232,234,240,${0.08 + 0.1 * on})` : 'rgba(255,255,255,.04)'; rr(g, tx, ty, 170, 44, 22); g.fill();
    g.strokeStyle = `rgba(255,255,255,${0.08 + 0.3 * on})`; g.lineWidth = 1; rr(g, tx + 0.5, ty + 0.5, 169, 43, 22); g.stroke();
    txt(g, label, tx + 85, ty + 28, 15, 700, 'mono', mix2(PAL.dim, '#FFFFFF', on), 'center', 'alphabetic', 0.14);
  });
  LIB.forEach(([kind, name, origin, year], i) => {
    const appear = seg(t, K.lib0 + 0.1 + i * BEAT / 4, K.lib0 + 0.1 + i * BEAT / 4 + 0.24);
    if (appear <= 0) return;
    if (i >= 8) return;
    const x = x0 + i * 380, y = y0 + (1 - eo(appear)) * 40;
    if (x < -380 || x > W + 50) return;
    g.save(); g.globalAlpha *= clamp(appear * 3);
    E.panel(g, x, y, 350, 350, { r: 22, fill: PAL.surf2, shadow: 0.8, cheap: true });
    g.fillStyle = 'rgba(255,255,255,.035)'; rr(g, x + 14, y + 14, 322, 186, 14); g.fill();
    glyph(g, kind, x + 175, y + 107, 1.8);
    txt(g, TABS.find(tb => tb[0] === kind)[1], x + 28, y + 238, 15, 700, 'mono', PAL.mute, 'left', 'alphabetic', 0.14);
    txt(g, name, x + 28, y + 280, 32, 600);
    txt(g, `${origin} · ${year}`, x + 28, y + 318, 19, 500, 'mono', PAL.dim);
    g.restore();
  });
  g.restore();
}

// ───────────────────────── act 6: launch ─────────────────────────
const TITLE = 'The world. The technology. The history.';
function titleCanvas() {
  const [c, g] = E.buf('title', 1800, 200);
  g.clearRect(0, 0, c.width, c.height);
  txt(g, TITLE, 900, 128, 82, 600, 'ui', PAL.text, 'center', 'alphabetic', -0.025);
  return c;
}
function launchButton(g, cx, cy, s, t, o = {}) {
  const { charge = 0, press = 0, alpha = 1 } = o;
  g.save(); g.globalAlpha *= alpha; g.translate(cx, cy); g.scale(s, s);
  g.strokeStyle = 'rgba(232,234,240,.22)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 196, 0, TAU); g.stroke();
  g.save(); g.rotate(t * (0.3 + 2.2 * charge)); g.setLineDash([3, 18]); g.strokeStyle = 'rgba(232,234,240,.5)'; g.beginPath(); g.arc(0, 0, 176, 0, TAU); g.stroke(); g.restore();
  for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * TAU / 4); g.strokeStyle = 'rgba(232,234,240,.6)'; g.beginPath(); g.moveTo(0, -190); g.lineTo(0, -168); g.stroke(); g.restore(); }
  if (charge > 0) { g.strokeStyle = ACC(); g.lineWidth = 4; g.shadowColor = rgba(ACC(), 0.9); g.shadowBlur = 18; g.beginPath(); g.arc(0, 0, 196, -Math.PI / 2, -Math.PI / 2 + TAU * charge); g.stroke(); g.shadowBlur = 0; }
  const k = 1 - 0.1 * press;
  g.scale(k * (1 + 0.15 * (press > 0.95 ? 1 : 0)), k * (press > 0.95 ? 0.82 : 1));
  E.litShape(g, (() => { const p = new Path2D(); p.arc(0, 0, 106, 0, TAU); return p; })(), { accent: true, glowR: 50, bbox: [-106, -106, 212, 212] });
  txt(g, 'LAUNCH', 0, 8, 26, 700, 'mono', '#160806', 'center', 'alphabetic', 0.16);
  g.restore();
}
function drawLaunch(g, t) {
  E.bg(g); E.grid(g, { ox: W / 2, oy: H / 2 });
  const open = seg(t, K.btn0, K.btn0 + 0.3);
  const wind = seg(t, K.press - 0.5, K.press);
  const pressed = t >= K.press && t < K.press + 2 / 24 ? 1 : wind * 0.6;
  const out = eo(seg(t, K.press, K.press + BEAT));                 // whip pull-out in one beat
  const tremble = wind > 0 && t < K.press ? (hash(Math.floor(t * 24)) - 0.5) * 6 * wind : 0;
  const s = lerp(1.9, 0.42, out) * lerp(0.05, 1, back(open, 1.3));
  const cy = lerp(H / 2 + 30, 300, out) - toastLift(t);
  const charge = t < K.press ? 0.06 + 0.94 * ss(wind) : 1;
  const away = seg(t, K.end0 + BEAT, K.end0 + BEAT + 0.24);
  crt(g, W / 2, cy, 1 - away, () => launchButton(g, W / 2 + tremble, cy, s, t, { charge, press: pressed }));
  // the reticle arrives, hovers, winds up, presses
  if (t < K.press + 0.5) {
    const p = seg(t, K.btn0 + 0.65, K.btn0 + 1.45);
    const x = lerp(W + 120, W / 2 + 70, back(p, 1.2)), y = lerp(H + 80, H / 2 + 70, back(p, 1.2)) - toastLift(t);
    reticle(g, x + tremble, y, 1.3, { spin: t * 3 + wind * 8, press: pressed, alpha: 1 - seg(t, K.press + 0.2, K.press + 0.5), color: '#E8EAF0' });
  }
  // light reveal of the title (typed text = its own subtitle)
  const tp = seg(t, K.title0, K.title0 + 1.3);
  if (tp > 0) {
    const src = titleCanvas();
    const close = seg(t, K.end0, K.end0 + 0.24);
    crt(g, W / 2, 640, 1 - close, () => E.lightReveal(g, src, W / 2 - 900, 540, 1800, 200, tp, { base: 0.0, glint: 0.2, soft: 500, angle: 0 }));
  }
  E.vignette(g, 0.5);
}

// ───────────────────────── act 7: one tile left ─────────────────────────
const TAG = 'Every figure sourced.';
function drawEnd(g, t) {
  // return to the plan view of the grid, empty: only the slot outlines remain
  E.bg(g, { lift: lerp(1, 0.5, seg(t, K.crt - 1, K.crt)) });
  E.grid(g, { ox: W / 2, oy: H / 2, alpha: 1 - seg(t, K.crt, K.black) });
  const ghosts = 1 - seg(t, K.mark - 0.2, K.mark + 1.5) * 0.7;
  const cam = E.camera({ x: GRID_W / 2 + 40, y: GRID_H / 2 - 30, zoom: 0.41 });
  cam.apply(g);
  g.strokeStyle = `rgba(255,255,255,${0.06 * ghosts * (1 - seg(t, K.crt - 0.5, K.crt))})`; g.lineWidth = 2;
  for (const c of GRID) { if (t < K.end0 + 0.3 + (c.x / GRID_W) * 0.6) continue; rr(g, c.x - TILE / 2, c.y - TILE / 2, TILE, TILE, 12); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  // the one tile: expands from India's slot into the wordmark card
  const pr = cam.proj(IND.x, IND.y);
  const ex = eio(seg(t, K.mark - 0.35, K.mark + 0.2));
  const off = seg(t, K.crt, K.crt + 0.22);
  const cx = lerp(pr.x, W / 2, ex), cy = lerp(pr.y, H / 2 - 40, ex);
  const w = lerp(TILE * 0.5, 980, ex), h = lerp(TILE * 0.5, 300, ex);
  crt(g, cx, cy, 1 - off, () => {
    E.panel(g, cx - w / 2, cy - h / 2, w, h, { r: lerp(6, 28, ex), fill: PAL.surf2 });
    g.save(); g.strokeStyle = ACC(); g.lineWidth = 2; g.shadowColor = rgba(ACC(), .9); g.shadowBlur = 24; rr(g, cx - w / 2, cy - h / 2, w, h, lerp(6, 28, ex)); g.stroke(); g.restore();
    if (ex > 0.6) {
      const a = seg(ex, 0.6, 1);
      g.save(); g.globalAlpha = a;
      mark(g, cx - 330, cy - 22, 92);
      txt(g, 'WARFRONT', cx - 250, cy + 8, 104, 600, 'disp', PAL.text, 'left', 'alphabetic', 0.02);
      // tagline types in with the voice
      const t0 = wordT('v11', Math.max(0, wordIndex('v11', 'every'))) - 0.1, t1 = t0 + 1.4;
      const n = Math.floor(TAG.length * seg(t, t0, t1));
      txt(g, TAG.slice(0, n).toUpperCase(), cx - 246, cy + 80, 30, 600, 'mono', '#AEB4C2', 'left', 'alphabetic', 0.2);
      if (t > t0 && t < t1 + 1.2 && Math.floor(t * 2) % 2 === 0) { g.font = font(30, 600, 'mono'); const tw = g.measureText(TAG.slice(0, n).toUpperCase()).width + n * 30 * 0.2; E.caret(g, cx - 246 + tw + 8, cy + 70, 36, { wr: 1 / 9 }); }
      g.restore();
    }
  });
  if (off > 0 && t < K.black) E.glow(g, W / 2, H / 2 - 40, 60, '#E8EAF0', 0.25 * (1 - seg(t, K.crt + 0.2, K.black)));
  E.vignette(g, 0.55);
}

// ───────────────────────── captions ─────────────────────────
let CAPS = [];
export function subs() {
  CAPS = LINES.map((l, i) => {
    const end = l.t + (DUR_V[l.id] || 2) + 0.6;
    const next = LINES[i + 1]?.t ?? 1e9;
    return { id: l.id, t0: l.t, t1: Math.min(Math.max(end, l.t + 1.8), next), text: l.text, typed: !!l.typed };
  });
  return CAPS;
}
function toastLift(t) { const c = CAPS.find(c => !c.typed && t >= c.t0 && t < c.t1); return c ? 25 * clamp((t - c.t0) / 0.16) * clamp((c.t1 - t) / 0.16) : 0; }
function drawCaption(g, t) {
  const c = CAPS.find(c => !c.typed && t >= c.t0 && t < c.t1); if (!c) return;
  const a = Math.min(clamp((t - c.t0) / 0.16), clamp((c.t1 - t) / 0.12));
  E.toast(g, c.text, a, { dense: t < K.click ? 1 : 0 });
}

// ───────────────────────── the film ─────────────────────────
export function renderFilm(g, t, o = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
  if (t < K.land) { drawStorm(g, t); drawStat(g, t); }
  else if (t < K.pull0) { E.bg(g); E.grid(g, { ox: W / 2, oy: H / 2 }); drawStat(g, t); E.vignette(g, 0.5); }
  else if (t < K.num0) drawGrid(g, t, seg(t, K.num0 - 0.35, K.num0));
  else if (t < K.num1) drawNumber(g, t);
  else if (t < K.btn0) {
    drawGlobe(g, t);
    if (t > K.btn0 - 0.3) { /* the library collapses into the launch button */ const p = seg(t, K.btn0 - 0.3, K.btn0); g.fillStyle = `rgba(10,11,15,${ei(p)})`; g.fillRect(0, 0, W, H); }
  }
  else if (t < K.end0 + BEAT + 0.3) drawLaunch(g, t);
  else drawEnd(g, t);
  if (!o.nosub) drawCaption(g, t);
}

// ───────────────────────── texts for readcheck ─────────────────────────
export function texts(t) {
  const out = [];
  if (t >= HERO.t && t < K.flip0) out.push({ id: 'storm', text: 'unsourced cards', x0: 0, y0: 0, x1: W, y1: H, pass: true });
  if (t >= K.land && t < K.pull0) out.push({ id: 'stat', text: 'INDIA · MILITARY EXPENDITURE $92.1 bn VALUE 92.1 billion UNIT current US$ YEAR 2025 SOURCE SIPRI via World Bank', x0: W / 2 - 450, y0: 260, x1: W / 2 + 450, y1: 790, pass: true });
  if (t >= K.pull0 + 3.2 && t < K.num0 - 0.35) out.push({ id: 'regions', text: 'region labels', x0: 0, y0: 0, x1: W, y1: H, pass: true });
  if (t >= K.num0 + 0.25 && t < K.num1 - 0.3) out.push({ id: 'num', text: '197', x0: W / 2 - 520, y0: 300, x1: W / 2 + 520, y1: 800 });
  if (t >= K.sweep1 + 0.95 && t < K.lib0) out.push({ id: 'preview', text: 'AFRICA Nigeria EXPENDITURE $2.1 bn 2025 · SIPRI via World Bank', x0: W / 2 + 250, y0: 350, x1: W / 2 + 770, y1: 650, pass: true });
  if (t >= K.lib0 && t < K.btn0) out.push({ id: 'library', text: 'library cards', x0: 0, y0: 0, x1: W, y1: H, pass: true });
  if (t >= K.btn0 + 0.3 && t < K.press) out.push({ id: 'btn', text: 'LAUNCH', x0: W / 2 - 200, y0: 300, x1: W / 2 + 200, y1: 800 });
  if (t >= K.title0 && t < K.end0) out.push({ id: 'title', text: TITLE, x0: 60, y0: 540, x1: W - 60, y1: 740 });
  if (t >= K.mark + 0.2 && t < K.crt) out.push({ id: 'mark', text: 'WARFRONT ' + TAG, x0: W / 2 - 490, y0: H / 2 - 190, x1: W / 2 + 490, y1: H / 2 + 110 });
  return out;
}

// ───────────────────────── sound events ─────────────────────────
export function buildEvents() {
  const ev = [];
  for (const c of STORM) ev.push({ t: c.t, type: 'spawn', kind: c.type, pan: c.pan ?? 0, seed: c.seed });
  ev.push({ t: K.cursorIn, type: 'cursorFly' }, { t: K.click - 0.36, type: 'windup' }, { t: K.click, type: 'click' });
  [0, 1, 2].forEach(i => ev.push({ t: K.put0 + i * BEAT, type: 'retract', n: i }));
  ev.push({ t: K.flip0, type: 'collapse' }, { t: K.land, type: 'land' });
  ['value', 'unit', 'year', 'source'].forEach((w, i) => { const wi = wordIndex('v04', w); if (wi >= 0) ev.push({ t: wordT('v04', wi), type: 'tick', n: i }); });
  ev.push({ t: K.pull0, type: 'collapseToTile' });
  for (const c of GRID) ev.push({ t: c.t, type: 'tile', a: c.a, pan: clamp((c.x / GRID_W) * 2 - 1, -0.8, 0.8), row: c.ri });
  ev.push({ t: K.num0 - 0.35, type: 'gridCollapse' }, { t: K.num0, type: 'numOpen' });
  K.locks.forEach((l, i) => ev.push({ t: l, type: 'digit', n: i }));
  ev.push({ t: K.num1 - 0.3, type: 'numClose' }, { t: K.globe0, type: 'globeOpen' }, { t: K.sweep0 - 0.4, type: 'shimmer' });
  ev.push({ t: K.sweep1 + 0.62, type: 'select' }, { t: K.sweep1 + 0.7, type: 'card' }, { t: K.lib0 - 0.2, type: 'slide' });
  LIB.slice(0, 8).forEach((_, i) => ev.push({ t: K.lib0 + 0.1 + i * BEAT / 4, type: 'libcard', n: i }));
  ev.push({ t: K.btn0, type: 'btnOpen' }, { t: K.btn0 + 0.65, type: 'cursorFly' }, { t: K.press - 0.5, type: 'windup' }, { t: K.press, type: 'press' });
  ev.push({ t: K.title0 - 0.4, type: 'shimmer' });
  ev.push({ t: K.end0, type: 'retract', n: 3 }, { t: K.end0 + BEAT, type: 'retract', n: 4 }, { t: K.mark - 0.35, type: 'markOpen' });
  const t0 = wordT('v11', Math.max(0, wordIndex('v11', 'every'))) - 0.1;
  for (let i = 0; i < TAG.length; i++) if (TAG[i] !== ' ') ev.push({ t: t0 + 1.4 * i / TAG.length, type: 'key' });
  ev.push({ t: K.crt, type: 'crtoff' });
  return ev.sort((a, b) => a.t - b.t);
}
