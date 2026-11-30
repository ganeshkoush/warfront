/**
 * Small, seedable random numbers. The daily challenge uses the date as the seed, so everyone gets
 * the same puzzle on the same day without any server.
 */

/** mulberry32: a tiny, fast 32-bit generator. Same seed → same sequence. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rand = () => number;

/** A seed from a string (e.g. "2026-11-30"), using the FNV-1a hash. */
export function seedOf(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const between = (r: Rand, lo: number, hi: number) => lo + r() * (hi - lo);
export const pickOne = <T>(r: Rand, a: readonly T[]) => a[Math.floor(r() * a.length)];
export function shuffle<T>(r: Rand, a: readonly T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Local calendar date as YYYY-MM-DD. */
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
