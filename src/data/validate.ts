/**
 * Data validator — checks the library against WARFRONT's editorial rules.
 *
 * HOW IT WORKS (for learning): every check is a small function that looks at the data and pushes an
 * `Issue` into a list. Nothing is changed. "error" issues break the build of `npm run data:validate`;
 * "warn" issues are reported (they mark work still to do, e.g. entries with only one source).
 *
 * Example of one issue it can report:
 *   { level: 'warn', rule: 'two-sources', where: 'naval/nimitz-class', message: 'numeric specs need ≥ 2 sources (has 1)' }
 *
 * Run it with:  npm run data:validate
 */
import { TECH } from './tech';
import { DOSSIERS, TRIO } from './fighters';
import { GLOSSARY } from './glossary';
import { TREATIES } from './treaties';
import { BY_ISO3 } from './world';
import images from './images.generated.json';
import type { TechEntry } from '@/lib/types';

export interface Issue {
  level: 'error' | 'warn';
  rule: string;
  where: string;
  message: string;
}

const DOMAINS = ['air', 'naval', 'land', 'systems'];
/** "2 Feb 1974", "Feb 1974", "1974" or "1970s" — the site's date style */
export const DATE_RE = /^(\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}|(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}|\d{4}(s)?)$/;
/** labels whose values are lengths and must be metric first, e.g. "15.06 m (49 ft 5 in)" or "c. 21.2 m" */
const LENGTH_LABELS = new Set(['Length', 'Wingspan', 'Height', 'Beam', 'Draught', 'Width']);
const LENGTH_RE = /^(c\. )?\d[\d,.]*( m| metres)\b/;
const HAS_NUMBER = /\d/;

export function validate(): Issue[] {
  const out: Issue[] = [];
  const add = (level: Issue['level'], rule: string, where: string, message: string) => out.push({ level, rule, where, message });
  const img = images as Record<string, { license?: string; credit?: string; page?: string }>;

  // ── technology entries ──
  const seen = new Map<string, TechEntry>();
  for (const t of TECH) {
    const where = `${t.domain}/${t.slug}`;
    if (seen.has(t.slug)) add('error', 'unique-slug', where, 'slug used twice');
    seen.set(t.slug, t);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug)) add('error', 'slug-format', where, 'slug must be lower-case words joined by hyphens');
    if (!DOMAINS.includes(t.domain)) add('error', 'domain', where, `unknown domain "${t.domain}"`);
    for (const k of ['name', 'category', 'country', 'milestone', 'summary', 'significance'] as const) if (!t[k]?.trim()) add('error', 'required', where, `missing ${k}`);
    if (!(t.year >= 1500 && t.year <= new Date().getFullYear())) add('error', 'year', where, `year ${t.year} out of range`);

    // image must exist in the manifest and carry a licence and credit
    const im = img[t.image];
    if (!im) add('error', 'image', where, `image "${t.image}" not in images.generated.json`);
    else if (!im.license || !im.credit || !im.page) add('error', 'image-licence', where, 'image missing licence, credit or source page');

    // references
    if (!t.sources.length) add('error', 'references', where, 'no references');
    for (const s of t.sources) if (!/^https:\/\//.test(s.url)) add('error', 'reference-url', where, `reference is not https: ${s.url}`);
    const urls = t.sources.map((s) => s.url);
    if (new Set(urls).size !== urls.length) add('error', 'reference-dupe', where, 'same reference listed twice');
    const numeric = t.specs.filter((s) => HAS_NUMBER.test(s.value));
    if (numeric.length && t.sources.length < 2) add('warn', 'two-sources', where, `numeric specs need ≥ 2 sources (has ${t.sources.length})`);

    // specs
    const labels = t.specs.map((s) => s.label);
    if (new Set(labels).size !== labels.length) add('error', 'spec-dupe', where, 'a spec label appears twice');
    for (const s of t.specs) {
      if (!s.value.trim()) add('error', 'spec-empty', where, `empty value for ${s.label}`);
      if (LENGTH_LABELS.has(s.label) && HAS_NUMBER.test(s.value) && !LENGTH_RE.test(s.value)) add('warn', 'units', where, `${s.label} "${s.value}" should be metric first (e.g. "15.06 m (49 ft 5 in)")`);
    }
    if (t.domain !== 'systems' && t.specs.length < 4) add('warn', 'thin-entry', where, `only ${t.specs.length} specs`);
  }

  // ── dossiers (flagship pages) ──
  for (const [slug, d] of Object.entries(DOSSIERS)) {
    const where = `dossier/${slug}`;
    if (!seen.has(slug)) add('error', 'related-target', where, 'dossier for a slug that is not in the library');
    const isos = d.operators.map((o) => o.iso3);
    if (new Set(isos).size !== isos.length) add('error', 'operator-dupe', where, 'operator listed twice');
    for (const iso of isos) if (!BY_ISO3[iso]) add('error', 'operator-country', where, `unknown country ${iso}`);
    for (const m of d.timeline) if (!DATE_RE.test(m.date) && !/^\d{4}[–-]\d{4}$/.test(m.date)) add('warn', 'date-format', where, `milestone date "${m.date}"`);
    for (const g of d.gallery) if (!img[g.image]) add('error', 'image', where, `gallery image "${g.image}" missing`);
  }
  for (const j of TRIO) if (!seen.has(j.slug)) add('error', 'related-target', `trio/${j.slug}`, 'comparison entry not in library');

  // ── glossary and treaties ──
  const gs = GLOSSARY.map((g) => g.slug);
  if (new Set(gs).size !== gs.length) add('error', 'unique-slug', 'glossary', 'duplicate glossary slug');
  for (const tr of TREATIES) if (tr.endYear != null && tr.endYear < tr.signedYear) add('error', 'chronology', `treaty/${tr.slug}`, 'ends before it was signed');

  return out;
}

/** Group issues as "rule: count" lines for a short report. */
export function summarise(issues: Issue[]) {
  const by = new Map<string, number>();
  for (const i of issues) by.set(`${i.level} · ${i.rule}`, (by.get(`${i.level} · ${i.rule}`) ?? 0) + 1);
  return [...by.entries()].sort().map(([k, n]) => `${k}: ${n}`);
}
