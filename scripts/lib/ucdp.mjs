// Pure helpers for the UCDP/PRIO Armed Conflict Dataset (one row per conflict per active year).
// Unit-tested in ucdp.test.mjs; the network/file side lives in scripts/build-conflicts.mjs.

/** UCDP type_of_conflict codes. */
export const TYPES = { 1: 'extrasystemic', 2: 'interstate', 3: 'intrastate', 4: 'internationalized' };

/**
 * UCDP location names that differ from present-day country names. UCDP's own convention attributes
 * e.g. "Russia (Soviet Union)" to Russia; we follow it. Historical states with no single present-day
 * successor map to null and are reported, never guessed.
 */
export const LOCATION_ALIASES = {
  'bosnia-herzegovina': 'BIH',
  congo: 'COG',
  'dr congo': 'COD',
  'ivory coast': 'CIV',
  russia: 'RUS',
  serbia: 'SRB',
  turkey: 'TUR',
  'united states of america': 'USA',
  vietnam: 'VNM',
  yemen: 'YEM',
  'north korea': 'PRK',
  'south korea': 'KOR',
  laos: 'LAO',
  syria: 'SYR',
  iran: 'IRN',
  taiwan: 'TWN',
  tanzania: 'TZA',
  gambia: 'GMB',
  brunei: 'BRN',
  moldova: 'MDA',
  'north macedonia': 'MKD',
  hyderabad: null,
  'south vietnam': null,
  'south yemen': null,
};

/** "Myanmar (Burma)" → "myanmar"; lower-case, former names and punctuation removed. */
export const normalizeName = (s) =>
  String(s)
    .replace(/\(.*?\)/g, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Name → ISO3 index from our country list (common and official names). */
export function buildNameIndex(countries) {
  const idx = new Map();
  for (const c of countries) for (const n of [c.name, c.official]) if (n) idx.set(normalizeName(n), c.iso3);
  return idx;
}

/** Resolve one UCDP location name: alias first, then our names. Returns ISO3, null (historical) or undefined (unknown). */
export function resolveLocation(name, idx) {
  const key = normalizeName(name);
  if (key in LOCATION_ALIASES) return LOCATION_ALIASES[key];
  return idx.get(key);
}

/** Turn CSV rows (with header) into objects with the fields we use. */
export function toRecords(rows) {
  const h = rows[0];
  const ix = (k) => {
    const i = h.indexOf(k);
    if (i < 0) throw new Error(`UCDP column missing: ${k}`);
    return i;
  };
  const c = { id: ix('conflict_id'), loc: ix('location'), a: ix('side_a'), b: ix('side_b'), inc: ix('incompatibility'), terr: ix('territory_name'), year: ix('year'), int: ix('intensity_level'), type: ix('type_of_conflict') };
  return rows.slice(1).map((r) => ({
    id: Number(r[c.id]),
    locations: r[c.loc].split(',').map((s) => s.trim()).filter(Boolean),
    sideA: r[c.a],
    sideB: r[c.b],
    incompatibility: Number(r[c.inc]), // 1 territory, 2 government, 3 both
    territory: r[c.terr] || null,
    year: Number(r[c.year]),
    intensity: Number(r[c.int]), // 1: 25–999 battle-related deaths in the year, 2: 1,000 or more
    type: TYPES[Number(r[c.type])] ?? 'unknown',
  }));
}

/** Active conflicts per year, by type, plus how many reached war intensity. */
export function worldSeries(records) {
  const by = new Map();
  for (const r of records) {
    if (!by.has(r.year)) by.set(r.year, { year: r.year, total: 0, wars: 0, extrasystemic: 0, interstate: 0, intrastate: 0, internationalized: 0 });
    const y = by.get(r.year);
    y.total++;
    if (r.intensity === 2) y.wars++;
    if (r.type in y) y[r.type]++;
  }
  return [...by.values()].sort((a, b) => a.year - b.year);
}

/**
 * Per-country record of conflicts located on its territory: active years, and each conflict with
 * its sides, type, first/last active year and whether it ever reached war intensity.
 */
export function byCountry(records, idx) {
  const out = {};
  const unknown = new Set();
  const historical = new Set();
  for (const r of records) {
    for (const loc of r.locations) {
      const iso = resolveLocation(loc, idx);
      if (iso === null) {
        historical.add(loc);
        continue;
      }
      if (!iso) {
        unknown.add(loc);
        continue;
      }
      const c = (out[iso] ??= { years: new Set(), conflicts: new Map() });
      c.years.add(r.year);
      const k = c.conflicts.get(r.id) ?? { id: r.id, sideA: r.sideA, sideB: r.sideB, typeCounts: {}, incompatibility: r.incompatibility, territory: r.territory, from: r.year, to: r.year, years: 0, war: false };
      // A conflict's type can change between years (e.g. intrastate → internationalized), so count them.
      k.typeCounts[r.type] = (k.typeCounts[r.type] ?? 0) + 1;
      k.from = Math.min(k.from, r.year);
      k.to = Math.max(k.to, r.year);
      k.years++;
      k.war ||= r.intensity === 2;
      c.conflicts.set(r.id, k);
    }
  }
  const countries = Object.fromEntries(
    Object.entries(out).map(([iso, c]) => {
      const years = [...c.years].sort((a, b) => a - b);
      const conflicts = [...c.conflicts.values()]
        .map(({ typeCounts, ...k }) => {
          // Most frequent type first; `types` lists every type the conflict had.
          const types = Object.entries(typeCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([t]) => t);
          return { ...k, type: types[0], types };
        })
        .sort((a, b) => b.to - a.to || b.years - a.years);
      return [iso, { activeYears: years.length, firstYear: years[0], lastYear: years[years.length - 1], conflicts }];
    }),
  );
  return { countries, unknown: [...unknown].sort(), historical: [...historical].sort() };
}
