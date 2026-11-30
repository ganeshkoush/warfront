import { CONFLICTS_SOURCE, CONFLICTS_RANGE, TYPE_LABEL, INCOMPATIBILITY, type CountryConflicts } from '@/data/conflicts';
import { cls } from '@/lib/format';

/**
 * A country's record in the UCDP/PRIO Armed Conflict Dataset. "Location" in UCDP means the country
 * whose government has a primary claim to the issue in dispute — not necessarily where the fighting
 * took place — so the wording below says "involving the government of".
 */
export function ConflictRecord({ name, record }: { name: string; record: CountryConflicts | null }) {
  const [y0, y1] = CONFLICTS_RANGE;
  return (
    <section className="border-t border-[var(--line)] bg-ink-0 py-[clamp(56px,8vw,112px)]" aria-labelledby="conflict-h">
      <div className="wrap grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="mono text-steel">Armed conflict record</p>
          <h2 id="conflict-h" className="display mt-3 text-[clamp(40px,4.4vw,76px)]">
            {y0}–{y1}
          </h2>
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-sand">
            State-based armed conflicts that UCDP lists for {name}: conflicts in which its government has a primary claim to the issue in dispute, wherever the fighting took place.
          </p>
        </div>
        <div className="md:col-span-8">
          {record ? (
            <>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-5 border-y border-[var(--line)] py-5 sm:grid-cols-4">
                <div>
                  <dt className="mono-sm text-steel">Years with active conflict</dt>
                  <dd className="mt-1 font-display text-[40px] leading-none">{record.activeYears}</dd>
                </div>
                <div>
                  <dt className="mono-sm text-steel">Conflicts recorded</dt>
                  <dd className="mt-1 font-display text-[40px] leading-none">{record.conflicts.length}</dd>
                </div>
                <div>
                  <dt className="mono-sm text-steel">First year</dt>
                  <dd className="mt-1 font-display text-[40px] leading-none">{record.firstYear}</dd>
                </div>
                <div>
                  <dt className="mono-sm text-steel">Most recent</dt>
                  <dd className="mt-1 font-display text-[40px] leading-none">{record.lastYear}</dd>
                </div>
              </dl>
              <ol className="mt-6 divide-y divide-[var(--line)]">
                {record.conflicts.slice(0, 8).map((k) => (
                  <ConflictRow key={k.id} k={k} />
                ))}
              </ol>
              {record.conflicts.length > 8 && (
                <details className="mt-2">
                  <summary className="mono-sm cursor-pointer text-sand hover:text-paper">All {record.conflicts.length} conflicts</summary>
                  <ol className="divide-y divide-[var(--line)]">
                    {record.conflicts.slice(8).map((k) => (
                      <ConflictRow key={k.id} k={k} />
                    ))}
                  </ol>
                </details>
              )}
            </>
          ) : (
            <p className="text-[15px] leading-relaxed text-sand">
              UCDP records no state-based armed conflict involving the government of {name} between {y0} and {y1}. (Other forms of violence — non-state conflict and one-sided violence — are recorded in separate UCDP datasets not shown here.)
            </p>
          )}
          <p className="mono-sm mt-5 text-steel">
            {CONFLICTS_SOURCE.name} v{CONFLICTS_SOURCE.version} ·{' '}
            <a href={CONFLICTS_SOURCE.url} target="_blank" rel="noopener noreferrer" className="link-u">
              UCDP / PRIO
            </a>{' '}
            ·{' '}
            <a href={CONFLICTS_SOURCE.licence.url} target="_blank" rel="noopener noreferrer" className="link-u">
              {CONFLICTS_SOURCE.licence.name}
            </a>{' '}
            · threshold: 25 battle-related deaths in a year · “war” = 1,000 or more in at least one year
          </p>
        </div>
      </div>
    </section>
  );
}

function ConflictRow({ k }: { k: CountryConflicts['conflicts'][number] }) {
  return (
    <li className="grid gap-1 py-3 sm:grid-cols-[7.5rem_1fr]">
      <span className="mono-sm pt-1 text-steel">{k.from === k.to ? k.from : `${k.from}–${k.to}`}</span>
      <span>
        <span className="block text-[15px] text-paper">
          {k.sideA} <span className="text-steel">vs</span> {k.sideB}
        </span>
        <span className="mono-sm mt-1 flex flex-wrap gap-x-3 gap-y-1 text-steel">
          <span>{k.types.map((t) => TYPE_LABEL[t]).join(' / ')}</span>
          <span>{INCOMPATIBILITY[k.incompatibility]}{k.territory ? `: ${k.territory}` : ''}</span>
          <span>
            {k.years} active year{k.years === 1 ? '' : 's'}
          </span>
          <span className={cls(k.war ? 'text-signal' : '')}>{k.war ? 'Reached war intensity' : 'Minor intensity'}</span>
        </span>
      </span>
    </li>
  );
}
