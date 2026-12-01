import { Fragment } from 'react';
import { GLOSSARY, type Term } from '@/data/glossary';
import { GlossTerm } from './Gloss';

/**
 * Wraps the first occurrence of each glossary term in a string with a hover card. Pass the same
 * `seen` set to several calls (e.g. every paragraph of an article) so a term is marked only once per
 * page. Server component: the matching runs at build time; only the small GlossTerm button hydrates.
 */
interface Pattern {
  re: RegExp;
  t: Term;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const PATTERNS: Pattern[] = GLOSSARY.flatMap((t) =>
  [t.term, ...(t.aliases ?? [])].map((w) => {
    // all-caps acronyms match case-sensitively; words case-insensitively
    const acronym = /^[A-Z]{2,}$/.test(w);
    return { re: new RegExp(`(?<![\\w-])${esc(w)}(?![\\w-])`, acronym ? '' : 'i'), t };
  }),
)
  // longer phrases first, so "probe and drogue" wins over "drogue"
  .sort((a, b) => b.re.source.length - a.re.source.length);

export function Glossed({ text, seen }: { text: string; seen?: Set<string> }) {
  const used = seen ?? new Set<string>();
  // find the earliest non-overlapping matches
  const hits: { start: number; end: number; t: Term }[] = [];
  for (const p of PATTERNS) {
    if (used.has(p.t.slug)) continue;
    const m = p.re.exec(text);
    if (!m) continue;
    const start = m.index;
    const end = start + m[0].length;
    if (hits.some((h) => start < h.end && end > h.start)) continue;
    hits.push({ start, end, t: p.t });
    used.add(p.t.slug);
  }
  if (!hits.length) return <>{text}</>;
  hits.sort((a, b) => a.start - b.start);
  const out: React.ReactNode[] = [];
  let i = 0;
  hits.forEach((h, k) => {
    if (h.start > i) out.push(<Fragment key={`t${k}`}>{text.slice(i, h.start)}</Fragment>);
    out.push(<GlossTerm key={`g${k}`} text={text.slice(h.start, h.end)} term={h.t.term} short={h.t.short} slug={h.t.slug} />);
    i = h.end;
  });
  if (i < text.length) out.push(<Fragment key="end">{text.slice(i)}</Fragment>);
  return <>{out}</>;
}
