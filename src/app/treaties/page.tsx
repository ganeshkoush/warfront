import type { Metadata } from 'next';
import Link from 'next/link';
import { TREATIES, TREATIES_READ, NUCLEAR_STATES_TREATIES, TREATY_GROUP_COLOR, type TreatyGroup } from '@/data/treaties';
import { BY_ISO3 } from '@/data/world';
import { Glossed } from '@/components/ui/Glossed';
import { cls } from '@/lib/format';

export const metadata: Metadata = {
  alternates: { canonical: '/treaties' },
  title: 'Arms Control Treaties: List, Dates & Status',
  description: 'The major arms-control treaties from the 1963 test ban to the 2017 nuclear-weapons ban: what each does, when it was signed, who joined and whether it is still in force.',
};

const Y0 = 1960;
const Y1 = 2032;
const GROUPS = Object.keys(TREATY_GROUP_COLOR) as TreatyGroup[];

export default function TreatiesPage() {
  const W = 1000;
  const row = 30;
  const top = 34;
  const H = top + TREATIES.length * row + 10;
  const x = (y: number) => 170 + ((y - Y0) / (Y1 - Y0)) * (W - 190);
  const seen = new Set<string>();
  return (
    <div className="min-h-screen bg-ink-0 pb-24">
      <header className="wrap pb-10 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-signal">Arms control</p>
        <h1 className="display mt-4 text-[clamp(56px,9vw,160px)]">Treaties</h1>
        <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-sand">
          Fourteen agreements that set limits on how weapons are tested, built, spread and used — from the 1963 ban on tests in the atmosphere to the 2017 treaty banning nuclear weapons outright. Several have ended; one has never entered into force.
        </p>
      </header>

      <section className="wrap" aria-labelledby="tl-h">
        <h2 id="tl-h" className="mono text-steel">
          Timeline · signed → ended (or still running)
        </h2>
        <ul className="mono-sm mt-4 flex flex-wrap gap-x-6 gap-y-2" aria-label="Legend">
          {GROUPS.map((g) => (
            <li key={g} className="flex items-center gap-2 text-sand">
              <span aria-hidden="true" className="inline-block h-[10px] w-[10px] rounded-full" style={{ background: TREATY_GROUP_COLOR[g] }} />
              {g}
            </li>
          ))}
          <li className="flex items-center gap-2 text-sand">
            <span aria-hidden="true" className="inline-block h-[2px] w-5 border-t-2 border-dashed border-steel" />
            Signed, not in force
          </li>
        </ul>
        <div className="mt-6 overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[720px]" role="img" aria-label="Timeline of arms-control treaties from 1963 to 2026; the table below lists the same dates.">
            {[1960, 1970, 1980, 1990, 2000, 2010, 2020].map((y) => (
              <g key={y}>
                <line x1={x(y)} x2={x(y)} y1={top - 12} y2={H} stroke="rgba(233,232,224,.08)" />
                <text x={x(y)} y={top - 18} fill="#8b8e86" fontSize={11} textAnchor="middle" className="font-mono">
                  {y}
                </text>
              </g>
            ))}
            {TREATIES.map((t, i) => {
              const y = top + i * row + row / 2;
              const c = TREATY_GROUP_COLOR[t.group];
              const end = t.endYear ?? 2026.9;
              return (
                <g key={t.slug}>
                  <text x={160} y={y + 4} fill="#e9e8e0" fontSize={12} textAnchor="end">
                    {t.short}
                  </text>
                  {t.status === 'Not in force' ? (
                    <line x1={x(t.signedYear)} x2={x(end)} y1={y} y2={y} stroke={c} strokeWidth={2} strokeDasharray="5 4" />
                  ) : (
                    <rect x={x(t.signedYear)} y={y - 5} width={Math.max(4, x(end) - x(t.signedYear))} height={10} rx={2} fill={c} opacity={t.status === 'Ended' ? 0.55 : 1} />
                  )}
                  <circle cx={x(t.signedYear)} cy={y} r={4} fill={c} stroke="#080b09" strokeWidth={2} />
                  {t.endYear && (
                    <text x={x(t.endYear) + 6} y={y + 4} fill="#8b8e86" fontSize={10} className="font-mono">
                      ended {t.endYear}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <section className="wrap mt-20" aria-labelledby="list-h">
        <h2 id="list-h" className="mono border-b border-[var(--line)] pb-3 text-steel">
          The treaties
        </h2>
        <ol className="grid gap-x-12 md:grid-cols-2">
          {TREATIES.map((t) => (
            <li key={t.slug} id={t.slug} className="scroll-mt-[calc(var(--nav-h)+24px)] border-b border-[var(--line)] py-7">
              <p className="mono-sm flex flex-wrap items-center gap-2" style={{ color: TREATY_GROUP_COLOR[t.group] }}>
                <span aria-hidden="true" className="inline-block h-[8px] w-[8px] rounded-full" style={{ background: TREATY_GROUP_COLOR[t.group] }} />
                {t.group}
              </p>
              <h3 className="mt-2 font-display text-[clamp(26px,2.4vw,36px)] leading-none">{t.name}</h3>
              <p className="mt-3 text-[16px] leading-relaxed text-sand">
                <Glossed text={t.what} seen={seen} />
              </p>
              <dl className="mono-sm mt-4 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-1.5 text-steel">
                <dt>Signed</dt>
                <dd className="text-paper">{t.signed}</dd>
                <dt>In force</dt>
                <dd className="text-paper">{t.inForce ?? 'Never'}</dd>
                <dt>Status</dt>
                <dd className={cls(t.status === 'In force' ? 'text-[#8fbf7a]' : t.status === 'Ended' ? 'text-signal' : 'text-amber-300')}>{t.statusNote}</dd>
                <dt>Membership</dt>
                <dd className="text-paper">{t.parties}</dd>
              </dl>
              <a href={t.source.url} target="_blank" rel="noopener noreferrer" className="mono-sm link-u mt-3 inline-block text-steel hover:text-paper">
                {t.source.label} ↗
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap mt-20" aria-labelledby="ns-h">
        <h2 id="ns-h" className="mono text-steel">
          The nine nuclear-armed states and the two test and spread treaties
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-[15px]">
            <thead className="mono-sm text-steel">
              <tr className="border-b border-[var(--line)]">
                <th scope="col" className="py-3 pr-6 font-normal">State</th>
                <th scope="col" className="py-3 pr-6 font-normal">NPT</th>
                <th scope="col" className="py-3 font-normal">CTBT</th>
              </tr>
            </thead>
            <tbody>
              {NUCLEAR_STATES_TREATIES.map((s) => {
                const c = BY_ISO3[s.iso3];
                return (
                  <tr key={s.iso3} className="border-b border-[var(--line)]">
                    <th scope="row" className="py-3 pr-6 font-normal">
                      {c ? (
                        <Link href={`/countries/${c.slug}`} className="link-u">
                          {c.name}
                        </Link>
                      ) : (
                        s.iso3
                      )}
                    </th>
                    <td className="py-3 pr-6 text-sand">{s.npt}</td>
                    <td className="py-3 text-sand">{s.ctbt}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mono-sm mt-4 max-w-3xl leading-relaxed text-steel">
          Dates, membership and status from each treaty’s Wikipedia article (which cites the UN and treaty depositaries), read {TREATIES_READ}. Membership counts change as states join or leave. Warhead estimates are on the{' '}
          <Link href="/global-defence" className="link-u">
            global defence page
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
