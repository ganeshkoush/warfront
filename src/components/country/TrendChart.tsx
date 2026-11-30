import { usdShort } from '@/lib/format';

/** Annual expenditure, current US$ (values in US$ millions). Server-rendered SVG with labelled axes. */
export function TrendChart({ data, name }: { data: [number, number][]; name: string }) {
  if (data.length < 2) {
    return <p className="mono-sm text-steel">Not enough annual data points to chart a trend.</p>;
  }
  const W = 720, H = 260, L = 64, R = 16, T = 16, B = 32;
  const xs = data.map((d) => d[0]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const yMax = Math.max(...data.map((d) => d[1])) * 1.12;
  const x = (yr: number) => L + ((yr - x0) / (x1 - x0)) * (W - L - R);
  const y = (v: number) => T + (1 - v / yMax) * (H - T - B);
  const line = data.map(([yr, v], i) => `${i ? 'L' : 'M'}${x(yr).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);
  const first = data[0], last = data[data.length - 1];
  const change = ((last[1] / first[1] - 1) * 100).toFixed(0);

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-labelledby="trend-t trend-d">
        <title id="trend-t">{`${name}: military expenditure ${first[0]}–${last[0]}`}</title>
        <desc id="trend-d">{`From ${usdShort(first[1] * 1e6)} in ${first[0]} to ${usdShort(last[1] * 1e6)} in ${last[0]}, a nominal change of ${change}%.`}</desc>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgba(234,233,225,.09)" />
            <text x={L - 8} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#8b8e86" fontFamily="var(--font-mono)">
              {usdShort(t * 1e6).replace('.0 ', ' ')}
            </text>
          </g>
        ))}
        {data.map(([yr]) => (
          <text key={yr} x={x(yr)} y={H - 10} textAnchor="middle" fontSize="10" fill="#8b8e86" fontFamily="var(--font-mono)">
            {String(yr).slice(2)}
          </text>
        ))}
        <path d={`${line}L${x(last[0])},${y(0)}L${x(first[0])},${y(0)}Z`} fill="rgba(105,118,90,.18)" />
        <path d={line} fill="none" stroke="var(--sand)" strokeWidth="1.6" />
        {data.map(([yr, v]) => (
          <circle key={yr} cx={x(yr)} cy={y(v)} r={yr === last[0] ? 4 : 2.2} fill={yr === last[0] ? 'var(--signal)' : 'var(--sand)'}>
            <title>{`${yr}: ${usdShort(v * 1e6)}`}</title>
          </circle>
        ))}
      </svg>
      <figcaption className="mono-sm mt-2 flex flex-wrap justify-between gap-2 text-steel">
        <span>Current US$, not adjusted for inflation · SIPRI via World Bank</span>
        <span>
          {first[0]}–{last[0]}: <span className="text-paper">{Number(change) >= 0 ? '+' : ''}{change}%</span> nominal
        </span>
      </figcaption>
    </figure>
  );
}
