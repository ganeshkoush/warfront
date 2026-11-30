/**
 * Spec values in the technology library are written for people ("2,495 km/h", "Mach 1.8",
 * "c. 21.2 m", "58.5 t (Mk 1)"). To animate them we need the number and its unit separately.
 * parseSpec pulls those out; anything it cannot read confidently returns null and the UI shows
 * the original text instead — it never guesses.
 */
export interface ParsedSpec {
  /** the number to animate */
  n: number;
  /** decimal places to show (as written) */
  d: number;
  /** text before the number, e.g. "Mach " or "c. " */
  prefix: string;
  /** unit and anything after, e.g. " m", " km/h", " t (Mk 1)" */
  suffix: string;
  /** numeric value converted to a base unit when one is known (metres, km/h, tonnes) */
  base: number | null;
  unit: 'm' | 'km/h' | 'mach' | 't' | 'kn' | 'count' | null;
}

const NUM = /(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?/;

export function parseSpec(raw: string): ParsedSpec | null {
  const s = raw.trim();
  // Ranges ("142–144 m") and alternatives ("1 or 2", "1 (C) / 2 (D)") are not a single number.
  // A spaced slash means "or"; the slash inside a unit like km/h does not.
  if (/\d\s*[–-]\s*\d|\bor\b|\s\/\s/.test(s)) return null;
  const m = NUM.exec(s);
  if (!m) return null;
  const prefix = s.slice(0, m.index);
  // Allow only short, known prefixes: "Mach ", "c. ", "Above ".
  if (prefix && !/^(mach|c\.|above)\s*$/i.test(prefix)) return null;
  const n = Number(m[1].replace(/,/g, '') + (m[2] ? `.${m[2]}` : ''));
  const suffix = s.slice(m.index + m[0].length);
  const after = suffix.trim().toLowerCase();
  let unit: ParsedSpec['unit'] = null;
  if (/^mach/i.test(prefix)) unit = 'mach';
  else if (/^m\b/.test(after)) unit = 'm';
  else if (/^km\/h/.test(after)) unit = 'km/h';
  else if (/^t\b/.test(after)) unit = 't';
  else if (/^(kn|knots)\b/.test(after)) unit = 'kn';
  else if (after === '' || /^\(/.test(after)) unit = 'count';
  return { n, d: m[2]?.length ?? 0, prefix, suffix, base: unit && unit !== 'count' ? n : unit === 'count' ? n : null, unit };
}

/** First spec whose label starts with `label` (case-insensitive), e.g. "Length" matches "Length (F-35A)". */
export function findSpec<T extends { label: string; value: string }>(specs: T[], label: string): T | undefined {
  const l = label.toLowerCase();
  return specs.find((s) => s.label.toLowerCase().startsWith(l));
}
