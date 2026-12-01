import { KIND_LABEL, KIND_COLOR, type ViolenceKind, type WorldViolenceYear } from '@/data/violence';

const KINDS: ViolenceKind[] = ['state', 'nonstate', 'onesided'];
const fmt = (n: number) => n.toLocaleString('en-GB');
const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

/**
 * World deaths per year in the three kinds of organised violence (UCDP), as small multiples — each
 * with its own scale, because the one-sided series includes the 1994 genocide in Rwanda, which would
 * flatten everything else on a shared axis. Bars are the best estimate; thin lines show low–high.
 * Server-rendered SVG with a <title> on every bar and a table view.
 */
export function ViolenceTrend({ years }: { years: WorldViolenceYear[] }) {
  const W = 960;
  const H = 120;
  const left = 56;
  const y0 = years[0].year;
  const y1 = years[years.length - 1].year;
  const bw = (W - left) / (y1 - y0 + 1);
  return (
    <div>
      {KINDS.map((k) => {
        const max = Math.max(...years.map((y) => y[k].high), 1);
        const peak = years.reduce((a, b) => (b[k].best > a[k].best ? b : a));
        return (
          <figure key={k} className="mt-8 first:mt-0">
            <figcaption className="mono-sm flex flex-wrap items-baseline justify-between gap-2">
              <span className="flex items-center gap-2" style={{ color: KIND_COLOR[k] }}>
                <span aria-hidden="true" className="inline-block h-[8px] w-[8px] rounded-full" style={{ background: KIND_COLOR[k] }} />
                {KIND_LABEL[k]}
              </span>
              <span className="text-steel">
                highest: {peak.year}, {fmt(peak[k].best)} (range {fmt(peak[k].low)}–{fmt(peak[k].high)})
              </span>
            </figcaption>
            <svg viewBox={`0 0 ${W} ${H + 18}`} className="mt-2 block h-auto w-full" role="img" aria-label={`${KIND_LABEL[k]}: deaths per year, best estimate, ${y0}–${y1}. The table below lists every value.`}>
              {[0, 0.5, 1].map((f) => (
                <g key={f}>
                  <line x1={left} x2={W} y1={H - f * H} y2={H - f * H} stroke="rgba(233,232,224,.08)" />
                  <text x={left - 8} y={H - f * H + 4} fontSize={10} textAnchor="end" fill="#8b8e86" className="font-mono">
                    {short(Math.round(max * f))}
                  </text>
                </g>
              ))}
              {years.map((y) => {
                const v = y[k];
                const x = left + (y.year - y0) * bw;
                const hBest = (v.best / max) * H;
                return (
                  <g key={y.year}>
                    <title>{`${y.year} — best ${fmt(v.best)}, range ${fmt(v.low)}–${fmt(v.high)}`}</title>
                    <rect x={x + 1} y={H - hBest} width={Math.max(1, bw - 2)} height={hBest} rx={2} fill={KIND_COLOR[k]} />
                    {v.high > v.low && <line x1={x + bw / 2} x2={x + bw / 2} y1={H - (v.high / max) * H} y2={H - (v.low / max) * H} stroke="#e9e8e0" strokeOpacity={0.45} strokeWidth={1} />}
                  </g>
                );
              })}
              {[y0, 2000, 2010, 2020, y1].map((yr) => (
                <text key={yr} x={left + (yr - y0) * bw + bw / 2} y={H + 14} fontSize={10} textAnchor="middle" fill="#8b8e86" className="font-mono">
                  {yr}
                </text>
              ))}
            </svg>
          </figure>
        );
      })}
      <details className="mt-6 border-t border-[var(--line)] pt-4">
        <summary className="mono-sm cursor-pointer text-sand hover:text-paper">Show as a table</summary>
        <div className="mt-3 max-h-[24rem] overflow-auto">
          <table className="w-full min-w-[36rem] text-left text-[13px] tabular-nums">
            <thead className="mono-sm sticky top-0 bg-ink-0 text-steel">
              <tr>
                <th scope="col" className="py-2 pr-4 font-normal">Year</th>
                {KINDS.map((k) => (
                  <th key={k} scope="col" className="py-2 pr-4 font-normal">
                    {KIND_LABEL[k]} (best, low–high)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.year} className="border-t border-[var(--line)]">
                  <th scope="row" className="py-1.5 pr-4 font-normal">{y.year}</th>
                  {KINDS.map((k) => (
                    <td key={k} className="py-1.5 pr-4 text-sand">
                      {fmt(y[k].best)} <span className="text-steel">({fmt(y[k].low)}–{fmt(y[k].high)})</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
