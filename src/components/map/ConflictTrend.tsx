import type { WorldConflictYear } from '@/data/conflicts';
import { TYPE_LABEL, type ConflictType } from '@/data/conflicts';

/**
 * Active state-based armed conflicts per year, stacked by type (UCDP/PRIO). Static SVG rendered on
 * the server: one count axis, a legend, a <title> tooltip per bar and the full table underneath.
 * Colours: the validated dark-mode categorical slots 1–4 (adjacent pairs pass the CVD check).
 */
const ORDER: ConflictType[] = ['intrastate', 'internationalized', 'interstate', 'extrasystemic'];
const COLOR: Record<ConflictType, string> = { intrastate: '#3987e5', internationalized: '#d95926', interstate: '#199e70', extrasystemic: '#c98500' };

export function ConflictTrend({ years }: { years: WorldConflictYear[] }) {
  const W = 960;
  const H = 320;
  const L = 40;
  const R = 12;
  const T = 12;
  const B = 28;
  const max = Math.ceil(Math.max(...years.map((y) => y.total)) / 10) * 10;
  const bw = (W - L - R) / years.length;
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const ticks = Array.from({ length: max / 10 + 1 }, (_, i) => i * 10).filter((t) => t % (max > 40 ? 20 : 10) === 0);
  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1" aria-label="Legend">
        {ORDER.map((k) => (
          <li key={k} className="mono-sm flex items-center gap-2 text-sand">
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: COLOR[k] }} aria-hidden="true" />
            {TYPE_LABEL[k]}
          </li>
        ))}
      </ul>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Bar chart: active state-based armed conflicts per year, ${years[0].year}–${years[years.length - 1].year}, by type. Full figures in the table below.`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgba(233,232,224,.08)" />
            <text x={L - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="#8b8e86" fontFamily="var(--font-mono)">
              {t}
            </text>
          </g>
        ))}
        {years.map((yr, i) => {
          let acc = 0;
          return (
            <g key={yr.year}>
              <title>{`${yr.year}: ${yr.total} active conflicts (${yr.wars} at war intensity) — ${ORDER.map((k) => `${TYPE_LABEL[k].toLowerCase()} ${yr[k]}`).join(', ')}`}</title>
              {ORDER.map((k) => {
                const v = yr[k];
                if (!v) return null;
                const top = y(acc + v);
                const h = y(acc) - top;
                acc += v;
                return <rect key={k} x={L + i * bw + 0.5} y={top} width={Math.max(1, bw - 1.5)} height={Math.max(0, h - 1)} fill={COLOR[k]} />;
              })}
            </g>
          );
        })}
        {years
          .filter((yr) => yr.year % 10 === 0 || yr === years[years.length - 1])
          .map((yr) => (
            <text key={yr.year} x={L + years.indexOf(yr) * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#8b8e86" fontFamily="var(--font-mono)">
              {yr.year}
            </text>
          ))}
      </svg>
      <details className="mt-3">
        <summary className="mono-sm cursor-pointer text-sand hover:text-paper">View as table</summary>
        <div className="mt-2 max-h-[360px] overflow-auto" data-lenis-prevent>
          <table className="w-full border-collapse text-right text-[13px]">
            <caption className="sr-only">Active state-based armed conflicts per year by type</caption>
            <thead className="sticky top-0 bg-ink-1">
              <tr className="mono-sm text-steel">
                <th scope="col" className="py-1.5 pr-3 text-left font-normal">
                  Year
                </th>
                <th scope="col" className="py-1.5 pr-3 font-normal">
                  Total
                </th>
                <th scope="col" className="py-1.5 pr-3 font-normal">
                  At war intensity
                </th>
                {ORDER.map((k) => (
                  <th key={k} scope="col" className="py-1.5 pr-3 font-normal">
                    {TYPE_LABEL[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {[...years].reverse().map((yr) => (
                <tr key={yr.year} className="border-t border-[var(--line)]">
                  <th scope="row" className="py-1 pr-3 text-left font-normal text-paper">
                    {yr.year}
                  </th>
                  <td className="py-1 pr-3 text-paper">{yr.total}</td>
                  <td className="py-1 pr-3 text-sand">{yr.wars}</td>
                  {ORDER.map((k) => (
                    <td key={k} className="py-1 pr-3 text-sand">
                      {yr[k]}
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
