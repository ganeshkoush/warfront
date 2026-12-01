/**
 * Code Room — pure cipher helpers, unit-tested in games.test.ts.
 * Four rooms, each a real technique from the history of codebreaking (sources: Wikipedia articles
 * "Caesar cipher", "Frequency analysis", "Vigenère cipher", "Cryptanalysis of the Enigma").
 */
import { mulberry32, pickOne, shuffle, type Rand } from './rng';

export const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const code = (c: string) => c.charCodeAt(0) - 65;
const chr = (n: number) => String.fromCharCode(65 + (((n % 26) + 26) % 26));
const isL = (c: string) => c >= 'A' && c <= 'Z';

export const caesar = (text: string, shift: number) => [...text].map((c) => (isL(c) ? chr(code(c) + shift) : c)).join('');

export function vigenere(text: string, key: string, dir: 1 | -1 = 1) {
  let i = 0;
  return [...text]
    .map((c) => {
      if (!isL(c)) return c;
      const k = code(key[i++ % key.length]);
      return chr(code(c) + dir * k);
    })
    .join('');
}

/** substitution: plain letter → cipher letter */
export function makeSub(r: Rand): Record<string, string> {
  let perm = shuffle(r, [...A]);
  // avoid letters mapping to themselves, so nothing is "free"
  for (let tries = 0; tries < 20 && perm.some((c, i) => c === A[i]); tries++) perm = shuffle(r, [...A]);
  return Object.fromEntries([...A].map((c, i) => [c, perm[i]]));
}
export const applySub = (text: string, sub: Record<string, string>) => [...text].map((c) => (isL(c) ? sub[c] : c)).join('');

export function frequencies(text: string) {
  const f: Record<string, number> = {};
  for (const c of text) if (isL(c)) f[c] = (f[c] ?? 0) + 1;
  return f;
}

/** English letter order by frequency (most common first) — the analyst's starting guess. */
export const ENGLISH_ORDER = 'ETAOINSHRDLCUMWFGYPBVKJXQZ';

const CAESAR_TEXTS = ['MEET AT THE OLD BRIDGE AT DAWN', 'THE SUPPLY TRAIN LEAVES AT NOON', 'HOLD THE LINE UNTIL RELIEVED', 'SIGNAL RECEIVED AND UNDERSTOOD'];
const SUB_TEXTS = [
  'THE FIRST KNOWN DESCRIPTION OF FREQUENCY ANALYSIS WAS WRITTEN IN THE NINTH CENTURY BY AL KINDI WHO SAW THAT IN ANY LANGUAGE SOME LETTERS APPEAR FAR MORE OFTEN THAN OTHERS',
  'IN A SIMPLE SUBSTITUTION EVERY LETTER IS ALWAYS REPLACED BY THE SAME OTHER LETTER SO THE PATTERN OF THE LANGUAGE SHOWS THROUGH AND THE MOST COMMON SYMBOL IS PROBABLY THE LETTER E',
];
const VIG_TEXTS = ['THE INDECIPHERABLE CIPHER WAS FIRST DESCRIBED BY BELLASO IN FIFTEEN FIFTY THREE', 'A KEYWORD SHIFTS EACH LETTER BY A DIFFERENT AMOUNT SO ONE PLAIN LETTER HAS MANY DISGUISES'];
const VIG_KEYS = ['SEA', 'FOG', 'MAP', 'TIDE', 'WIND', 'RADAR'];
const CRIBS = ['WEATHER', 'NOTHING', 'REPORT', 'CONVOY'];

export interface Puzzles {
  caesar: { plain: string; shift: number; cipher: string };
  sub: { plain: string; sub: Record<string, string>; cipher: string; given: string[] };
  vig: { plain: string; key: string; cipher: string };
  crib: { crib: string; cipher: string; answer: number };
}

export function makePuzzles(seed: number): Puzzles {
  const r = mulberry32(seed ^ 0xc0de);
  const cp = pickOne(r, CAESAR_TEXTS);
  const shift = 3 + Math.floor(r() * 20);
  const sp = pickOne(r, SUB_TEXTS);
  const sub = makeSub(r);
  // give away the three rarest-useful letters' mappings as a start (not E or T)
  const given = shuffle(r, ['A', 'O', 'N', 'S', 'H', 'R']).slice(0, 3);
  const vp = pickOne(r, VIG_TEXTS);
  const key = pickOne(r, VIG_KEYS);
  return {
    caesar: { plain: cp, shift, cipher: caesar(cp, shift) },
    sub: { plain: sp, sub, cipher: applySub(sp, sub), given },
    vig: { plain: vp, key, cipher: vigenere(vp, key) },
    crib: makeCrib(r, pickOne(r, CRIBS)),
  };
}

/**
 * Enigma crib-dragging. Because Enigma never enciphered a letter as itself, a crib cannot sit where
 * any of its letters lines up with the same ciphertext letter. Build a 26-letter ciphertext in which
 * exactly one position is clash-free.
 */
export function makeCrib(r: Rand, crib: string) {
  const len = 26;
  const positions = len - crib.length + 1;
  for (let attempt = 0; attempt < 400; attempt++) {
    const answer = Math.floor(r() * positions);
    const cipher = Array.from({ length: len }, () => A[Math.floor(r() * 26)]);
    // the true position: no clashes there
    for (let i = 0; i < crib.length; i++) while (cipher[answer + i] === crib[i]) cipher[answer + i] = A[Math.floor(r() * 26)];
    // every other position: force a clash on a cell outside the true window, and lock that cell so a
    // later position can't overwrite it
    const locked = new Set<number>();
    for (let p = 0; p < positions; p++) {
      if (p === answer) continue;
      if ([...crib].some((ch, i) => cipher[p + i] === ch && (locked.has(p + i) || (p + i >= answer && p + i < answer + crib.length)))) continue;
      const free = [...crib].map((_, i) => p + i).filter((k) => (k < answer || k >= answer + crib.length) && !locked.has(k));
      if (!free.length) break;
      const k = pickOne(r, free);
      cipher[k] = crib[k - p];
      locked.add(k);
    }
    const text = cipher.join('');
    const ok = Array.from({ length: positions }, (_, p) => clashes(text, crib, p).length === 0);
    if (ok.filter(Boolean).length === 1 && ok[answer]) return { crib, cipher: text, answer };
  }
  // extremely unlikely fallback: a handmade example
  return { crib: 'WEATHER', cipher: 'WQEZTHXBCWEATKERMNOPQRSTUV', answer: 11 };
}

/** indices (within the crib) where it clashes with the ciphertext at position p */
export function clashes(cipher: string, crib: string, p: number) {
  const out: number[] = [];
  for (let i = 0; i < crib.length; i++) if (cipher[p + i] === crib[i]) out.push(i);
  return out;
}
