/**
 * Game feel: particles, screen shake, floating text and flashes. Everything is plain data stepped by
 * the game's update() and painted by draw(). `calm` (reduced motion) turns shake and big bursts off
 * but keeps the information (the text popups) so nothing is lost.
 */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  drag?: number;
  gravity?: number;
}
export interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export class Juice {
  parts: Particle[] = [];
  pops: Popup[] = [];
  shakeT = 0;
  shakeMag = 0;
  flashT = 0;
  flashColor = '#fff';
  constructor(public calm = false) {}

  burst(x: number, y: number, n: number, color: string, speed = 80, life = 0.7, size = 2.4, gravity = 0) {
    if (this.calm) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, size: size * (0.6 + Math.random() * 0.8), color, drag: 2.2, gravity });
    }
  }
  /** a single drifting particle, e.g. smoke or a fuel droplet */
  puff(x: number, y: number, vx: number, vy: number, color: string, life = 1, size = 3) {
    this.parts.push({ x, y, vx, vy, life, max: life, size, color, drag: 1 });
  }
  pop(x: number, y: number, text: string, color = '#e9e8e0') {
    this.pops.push({ x, y, text, color, life: 1.2 });
  }
  shake(mag: number, t = 0.3) {
    if (this.calm) return;
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeT = Math.max(this.shakeT, t);
  }
  flash(color: string, t = 0.25) {
    this.flashColor = color;
    this.flashT = this.calm ? Math.min(t, 0.1) : t;
  }
  update(dt: number) {
    for (const p of this.parts) {
      p.life -= dt;
      const d = Math.exp(-(p.drag ?? 0) * dt);
      p.vx *= d;
      p.vy = p.vy * d + (p.gravity ?? 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const q of this.pops) {
      q.life -= dt;
      q.y -= 22 * dt;
    }
    this.pops = this.pops.filter((q) => q.life > 0);
    this.shakeT = Math.max(0, this.shakeT - dt);
    if (this.shakeT === 0) this.shakeMag = 0;
    this.flashT = Math.max(0, this.flashT - dt);
  }
  /** call at the start of draw(); returns the translation applied */
  applyShake(ctx: CanvasRenderingContext2D) {
    if (!this.shakeT) return;
    const m = this.shakeMag * (this.shakeT / 0.3);
    ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
  }
  drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  drawOverlay(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.textAlign = 'center';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    for (const q of this.pops) {
      ctx.globalAlpha = Math.min(1, q.life * 1.5);
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, Math.min(w - 90, Math.max(90, q.x)), Math.max(16, q.y));
    }
    ctx.globalAlpha = 1;
    if (this.flashT > 0) {
      ctx.globalAlpha = Math.min(0.35, this.flashT * 1.4);
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
  }
}

export const ease = {
  outCubic: (t: number) => 1 - (1 - t) ** 3,
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

/** Site palette for canvases (mirrors globals.css tokens). */
export const C = {
  ink0: '#080b09',
  ink1: '#111612',
  ink2: '#171d18',
  line: 'rgba(233,232,224,.14)',
  paper: '#e9e8e0',
  sand: '#c9c0a9',
  steel: '#8b8e86',
  signal: '#d55d51',
  olive: '#56674a',
  good: '#8fbf7a',
  amber: '#e0a73a',
  blue: '#3987e5',
};
