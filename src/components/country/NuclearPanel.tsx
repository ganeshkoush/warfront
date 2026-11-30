import { NUCLEAR_SOURCE, NUCLEAR_WORLD, type NuclearRow } from '@/data/nuclear';
import { num, cls } from '@/lib/format';

const COLS: { k: keyof Pick<NuclearRow, 'deployedStrategic' | 'deployedNonstrategic' | 'reserve' | 'stockpile' | 'totalInventory'>; label: string }[] = [
  { k: 'deployedStrategic', label: 'Deployed strategic' },
  { k: 'deployedNonstrategic', label: 'Deployed nonstrategic' },
  { k: 'reserve', label: 'Reserve / nondeployed' },
  { k: 'stockpile', label: 'Military stockpile' },
  { k: 'totalInventory', label: 'Total inventory' },
];

function SourceLine() {
  return (
    <p className="mono-sm mt-4 text-steel">
      Estimates · {NUCLEAR_SOURCE.authors}, {NUCLEAR_SOURCE.publisher},{' '}
      <a href={NUCLEAR_SOURCE.url} target="_blank" rel="noopener noreferrer" className="link-u">
        {NUCLEAR_SOURCE.title}
      </a>{' '}
      · as of the {NUCLEAR_SOURCE.asOf} · accessed {NUCLEAR_SOURCE.accessed}
    </p>
  );
}

/** One country's FAS estimate (country pages). Only the nine nuclear-armed states have one. */
export function NuclearPanel({ row }: { row: NuclearRow }) {
  return (
    <section className="border-t border-[var(--line)] bg-ink-1 py-[clamp(48px,7vw,96px)]" aria-labelledby="nuclear-h">
      <div className="wrap grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="mono text-steel">Nuclear forces</p>
          <h2 id="nuclear-h" className="display mt-3 text-[clamp(40px,4.4vw,76px)]">
            Estimated warheads
          </h2>
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-sand">{NUCLEAR_SOURCE.caveat}</p>
        </div>
        <div className="md:col-span-8">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-5 border-y border-[var(--line)] py-5 sm:grid-cols-5">
            {COLS.map((c) => (
              <div key={c.k}>
                <dt className="mono-sm text-steel">{c.label}</dt>
                <dd className={cls('mt-1 font-display leading-none', c.k === 'totalInventory' ? 'text-[44px] text-paper' : 'text-[34px] text-sand')}>{row[c.k] == null ? <span className="mono-sm text-steel">n.a.</span> : num(row[c.k] as number)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-[14px] text-sand">
            <span className="tag-est">Estimate</span>
            {row.highlyUncertain && <span className="tag-est">Highly uncertain</span>}
            {row.note}
          </p>
          <SourceLine />
        </div>
      </div>
    </section>
  );
}

/** All nine states (global defence page), with both world totals FAS publishes. */
export function NuclearTable({ rows }: { rows: NuclearRow[] }) {
  const sorted = [...rows].sort((a, b) => b.totalInventory - a.totalInventory);
  return (
    <div>
      <div className="overflow-x-auto" data-lenis-prevent>
        <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
          <caption className="sr-only">Estimated nuclear warhead inventories by country, {NUCLEAR_SOURCE.asOf}</caption>
          <thead>
            <tr className="mono-sm text-steel">
              <th scope="col" className="py-2 pr-4 font-normal">
                Country
              </th>
              {COLS.map((c) => (
                <th key={c.k} scope="col" className="py-2 pr-4 text-right font-normal">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.iso3} className="border-t border-[var(--line)]">
                <th scope="row" className="py-2.5 pr-4 font-normal text-paper">
                  {r.name}
                  {r.highlyUncertain && <span className="tag-est ml-2">Highly uncertain</span>}
                </th>
                {COLS.map((c) => (
                  <td key={c.k} className={cls('py-2.5 pr-4 text-right font-mono tabular-nums', c.k === 'totalInventory' ? 'text-paper' : 'text-sand')}>
                    {r[c.k] == null ? <span className="text-steel">n.a.</span> : num(r[c.k] as number)}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t-2 border-[var(--line)]">
              <th scope="row" className="py-2.5 pr-4 font-normal text-paper">
                World (table total)
              </th>
              {COLS.map((c) => (
                <td key={c.k} className="py-2.5 pr-4 text-right font-mono tabular-nums text-paper">
                  ~{num(NUCLEAR_WORLD.table[c.k])}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-3xl border-l-2 border-[var(--alert)] pl-3 text-[14px] leading-relaxed text-sand">
        <span className="text-paper">Two published totals.</span> {NUCLEAR_WORLD.note} For comparison, FAS estimates the world inventory peaked at about {num(NUCLEAR_WORLD.peak.total)} in {NUCLEAR_WORLD.peak.year}.
      </p>
      <SourceLine />
    </div>
  );
}
