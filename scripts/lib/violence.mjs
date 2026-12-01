// Pure helpers for three UCDP datasets on organised violence (all CC BY 4.0), unit-tested in
// violence.test.mjs. The network side lives in scripts/build-violence.mjs.
//
// - Battle-Related Deaths (conflict level): deaths in state-based armed conflicts, per conflict-year.
// - Non-State Conflict: fighting between organised groups, none of them a government.
// - One-Sided Violence: a government or organised group deliberately killing civilians.
// Each gives low / best / high fatality estimates. Data start in 1989.
import { resolveLocation } from './ucdp.mjs';

const col = (h, k) => {
  const i = h.indexOf(k);
  if (i < 0) throw new Error(`UCDP column missing: ${k}`);
  return i;
};
const n = (v) => (v === '' || v == null ? 0 : Number(v));
const splitLoc = (s) =>
  String(s)
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

/** Normalise rows from any of the three datasets to {kind, id, year, locs, best, low, high, actor?}. */
export function rowsOf(kind, rows) {
  const h = rows[0];
  if (kind === 'state') {
    const c = { id: col(h, 'conflict_id'), y: col(h, 'year'), loc: col(h, 'location_inc'), b: col(h, 'bd_best'), l: col(h, 'bd_low'), hi: col(h, 'bd_high') };
    return rows.slice(1).map((r) => ({ kind, id: n(r[c.id]), year: n(r[c.y]), locs: splitLoc(r[c.loc]), best: n(r[c.b]), low: n(r[c.l]), high: n(r[c.hi]) }));
  }
  const c = { id: col(h, 'conflict_id'), y: col(h, 'year'), loc: col(h, 'location'), b: col(h, 'best_fatality_estimate'), l: col(h, 'low_fatality_estimate'), hi: col(h, 'high_fatality_estimate') };
  const actor = kind === 'onesided' ? col(h, 'actor_name') : null;
  return rows.slice(1).map((r) => ({ kind, id: n(r[c.id]), year: n(r[c.y]), locs: splitLoc(r[c.loc]), best: n(r[c.b]), low: n(r[c.l]), high: n(r[c.hi]), ...(actor != null ? { actor: r[actor] } : {}) }));
}

/** World totals per year: deaths (low/best/high) and number of conflicts/actors, per kind. */
export function worldByYear(all) {
  const by = new Map();
  for (const r of all) {
    if (!by.has(r.year)) by.set(r.year, { year: r.year, state: z(), nonstate: z(), onesided: z() });
    const y = by.get(r.year)[r.kind];
    y.n++;
    y.best += r.best;
    y.low += r.low;
    y.high += r.high;
  }
  return [...by.values()].sort((a, b) => a.year - b.year);
}
const z = () => ({ n: 0, best: 0, low: 0, high: 0 });

/**
 * Per-country records. Rows located in a single country are attributed to it. Rows spanning several
 * countries are not split (UCDP does not say how many deaths fell where): they are counted in
 * `shared` for each listed country, and left out of its death totals.
 */
export function countryRecords(all, idx) {
  const out = {};
  const unknown = new Set();
  for (const r of all) {
    const isos = [];
    for (const loc of r.locs) {
      const iso = resolveLocation(loc, idx);
      if (iso === undefined) unknown.add(loc);
      else if (iso) isos.push(iso);
    }
    for (const iso of new Set(isos)) {
      const c = (out[iso] ??= { state: rec(), nonstate: rec(), onesided: rec() });
      const k = c[r.kind];
      if (r.locs.length > 1) {
        k.shared++;
        k.sharedBest += r.best;
        k.sharedLow += r.low;
        k.sharedHigh += r.high;
        continue;
      }
      k.ids.add(r.id);
      k.years.add(r.year);
      k.best += r.best;
      k.low += r.low;
      k.high += r.high;
      k.series[r.year] = (k.series[r.year] ?? 0) + r.best;
      if (r.actor) k.actors.add(r.actor);
    }
  }
  const countries = Object.fromEntries(
    Object.entries(out).map(([iso, c]) => [
      iso,
      Object.fromEntries(
        Object.entries(c).map(([kind, k]) => {
          const ys = [...k.years].sort((a, b) => a - b);
          const peak = Object.entries(k.series).sort((a, b) => b[1] - a[1])[0];
          return [
            kind,
            {
              count: k.ids.size,
              years: ys.length,
              first: ys[0] ?? null,
              last: ys.at(-1) ?? null,
              best: k.best,
              low: k.low,
              high: k.high,
              peak: peak ? { year: Number(peak[0]), best: peak[1] } : null,
              shared: k.shared,
              sharedDeaths: { best: k.sharedBest, low: k.sharedLow, high: k.sharedHigh },
              ...(kind === 'onesided' ? { actors: [...k.actors].sort().slice(0, 12), actorCount: k.actors.size } : {}),
              series: Object.entries(k.series)
                .map(([y, v]) => [Number(y), v])
                .sort((a, b) => a[0] - b[0]),
            },
          ];
        }),
      ),
    ]),
  );
  return { countries, unknown: [...unknown].sort() };
}
const rec = () => ({ ids: new Set(), years: new Set(), best: 0, low: 0, high: 0, series: {}, shared: 0, sharedBest: 0, sharedLow: 0, sharedHigh: 0, actors: new Set() });
