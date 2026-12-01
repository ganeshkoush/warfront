import { VIOLENCE_SOURCE, VIOLENCE_RANGE, KIND_LABEL, KIND_COLOR, type CountryViolence, type ViolenceKind, type KindRecord } from '@/data/violence';

const fmt = (n: number) => n.toLocaleString('en-GB');
const KINDS: ViolenceKind[] = ['state', 'nonstate', 'onesided'];
const WHAT: Record<ViolenceKind, string> = {
  state: 'Battle-related deaths in armed conflicts involving the government (its primary claim), including civilians killed in the fighting.',
  nonstate: 'Fighting between organised groups, none of them a government, located in the country.',
  onesided: 'Deliberate killing of civilians by a government or organised group, located in the country.',
};

/**
 * UCDP's three kinds of organised violence for one country since 1989, as sober numbers with ranges.
 * Deaths in rows that UCDP lists under several countries are shown separately, never split or guessed.
 */
export function ViolenceRecord({ name, v }: { name: string; v: CountryViolence | null }) {
  const [y0, y1] = VIOLENCE_RANGE;
  return (
    <section className="border-t border-[var(--line)] bg-ink-1 py-[clamp(56px,8vw,112px)]" aria-labelledby="violence-h">
      <div className="wrap">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="mono-sm text-steel">Organised violence · UCDP</p>
            <h2 id="violence-h" className="display mt-3 text-[clamp(36px,4vw,64px)]">
              Deaths recorded, {y0}–{y1}
            </h2>
          </div>
          <p className="max-w-[58ch] text-[15px] leading-relaxed text-sand md:col-span-6 md:col-start-7 md:self-end">
            UCDP counts deaths in three separate kinds of organised violence. Each figure is a best estimate, with UCDP’s low and high estimates beside it. These are counts of people killed; they are shown plainly and without imagery.
          </p>
        </div>
        <div className="mt-10 grid gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-3">
          {KINDS.map((k) => (
            <KindCell key={k} kind={k} r={v?.[k] ?? null} name={name} y0={y0} y1={y1} />
          ))}
        </div>
        <p className="mono-sm mt-5 leading-relaxed text-steel">
          {VIOLENCE_SOURCE.name} v{VIOLENCE_SOURCE.version} ·{' '}
          <a href={VIOLENCE_SOURCE.url} target="_blank" rel="noopener noreferrer" className="link-u">
            UCDP
          </a>{' '}
          ·{' '}
          <a href={VIOLENCE_SOURCE.licence.url} target="_blank" rel="noopener noreferrer" className="link-u">
            {VIOLENCE_SOURCE.licence.name}
          </a>{' '}
          · a year is counted from 25 deaths
        </p>
      </div>
    </section>
  );
}

function KindCell({ kind, r, name, y0, y1 }: { kind: ViolenceKind; r: KindRecord | null; name: string; y0: number; y1: number }) {
  const has = r && (r.best > 0 || r.shared > 0);
  return (
    <div className="bg-ink-1 p-6">
      <p className="mono-sm flex items-center gap-2" style={{ color: KIND_COLOR[kind] }}>
        <span aria-hidden="true" className="inline-block h-[8px] w-[8px] rounded-full" style={{ background: KIND_COLOR[kind] }} />
        {KIND_LABEL[kind]}
      </p>
      <p className="mt-2 text-[13px] leading-relaxed text-steel">{WHAT[kind]}</p>
      {!has ? (
        <p className="mt-5 text-[15px] text-sand">
          UCDP records none for {name}, {y0}–{y1}.
        </p>
      ) : (
        <>
          {r!.best > 0 ? (
            <>
              <p className="mt-5 font-display text-[44px] leading-none tabular-nums">{fmt(r!.best)}</p>
              <p className="mono-sm mt-1 text-steel">
                range {fmt(r!.low)} – {fmt(r!.high)} · {r!.first === r!.last ? `in ${r!.first}` : `${r!.years} years, ${r!.first}–${r!.last}`}
              </p>
              {r!.peak && (
                <p className="mono-sm mt-1 text-steel">
                  highest year: {r!.peak.year} ({fmt(r!.peak.best)})
                </p>
              )}
              <Spark series={r!.series} color={KIND_COLOR[kind]} y0={y0} y1={y1} label={`${KIND_LABEL[kind]} in ${name}, best estimate per year`} />
              {kind === 'onesided' && r!.actorCount ? (
                <p className="mt-3 text-[13px] leading-relaxed text-steel">
                  {r!.actorCount} perpetrator{r!.actorCount === 1 ? '' : 's'} recorded{r!.actors && r!.actors.length ? `, including ${r!.actors.slice(0, 3).join('; ')}` : ''}.
                </p>
              ) : null}
            </>
          ) : (
            <p className="mt-5 text-[15px] text-sand">None attributed to {name} alone.</p>
          )}
          {r!.shared > 0 && (
            <p className="mt-4 border-t border-[var(--line)] pt-3 text-[13px] leading-relaxed text-sand">
              Plus {fmt(r!.sharedDeaths.best)} (range {fmt(r!.sharedDeaths.low)} – {fmt(r!.sharedDeaths.high)}) in {r!.shared} conflict-year{r!.shared === 1 ? '' : 's'} UCDP lists under several countries — not split between them here.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Spark({ series, color, y0, y1, label }: { series: [number, number][]; color: string; y0: number; y1: number; label: string }) {
  const W = 260;
  const H = 44;
  const max = Math.max(...series.map((p) => p[1]), 1);
  const bw = W / (y1 - y0 + 1);
  return (
    <svg viewBox={`0 0 ${W} ${H + 12}`} className="mt-4 block h-auto w-full" role="img" aria-label={`${label}: ${series.map(([y, v]) => `${y} ${v}`).join(', ')}`}>
      <line x1={0} x2={W} y1={H} y2={H} stroke="rgba(233,232,224,.18)" />
      {series.map(([y, v]) => (
        <rect key={y} x={(y - y0) * bw + 0.5} y={H - (v / max) * H} width={Math.max(1, bw - 1)} height={(v / max) * H} fill={color} rx={1}>
          <title>{`${y}: ${v.toLocaleString('en-GB')}`}</title>
        </rect>
      ))}
      <text x={0} y={H + 11} fontSize={9} fill="#8b8e86" className="font-mono">
        {y0}
      </text>
      <text x={W} y={H + 11} fontSize={9} fill="#8b8e86" textAnchor="end" className="font-mono">
        {y1}
      </text>
    </svg>
  );
}
