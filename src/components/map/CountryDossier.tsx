'use client';

import { AnimatePresence, motion } from 'motion/react';
import type { CountryData } from '@/lib/types';
import { PROFILES } from '@/data/profiles';
import Link from 'next/link';
import { DATA_META, SIPRI_ESTIMATE, countryHref } from '@/data/countries';
import { SRC } from '@/data/sources';
import { usdShort, num } from '@/lib/format';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { Sources } from '@/components/ui/Sources';

function Sparkline({ data }: { data: [number, number][] }) {
  if (data.length < 2) return null;
  const xs = data.map((d) => d[0]);
  const ys = data.map((d) => d[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = 0, y1 = Math.max(...ys) * 1.1;
  const w = 280, h = 64;
  const pts = data.map(([x, y]) => [((x - x0) / (x1 - x0 || 1)) * w, h - ((y - y0) / (y1 - y0 || 1)) * h]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const last = pts[pts.length - 1];
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h + 2}`} className="h-16 w-full overflow-visible" role="img" aria-label={`Military expenditure trend ${x0}–${x1}`}>
        <path d={`${d}L${w},${h}L0,${h}Z`} fill="rgba(105,118,90,.22)" />
        <path d={d} fill="none" stroke="var(--sand)" strokeWidth="1.4" />
        <circle cx={last[0]} cy={last[1]} r="3" fill="var(--signal)" />
      </svg>
      <figcaption className="mono-sm mt-1 flex justify-between text-steel">
        <span>{x0}</span>
        <span>Current US$</span>
        <span>{x1}</span>
      </figcaption>
    </figure>
  );
}

function Row({ label, value, meta, estimate }: { label: string; value: string; meta: string; estimate?: boolean }) {
  return (
    <div className="border-b border-[var(--line)] py-3.5">
      <dt className="mono-sm flex items-center gap-2 text-steel">
        {label} {estimate && <span className="tag-est">Estimate</span>}
      </dt>
      <dd className="mt-1 font-display text-[32px] leading-none">{value}</dd>
      <dd className="mono-sm mt-1.5 text-steel">{meta}</dd>
    </div>
  );
}

export function CountryDossier({ country: c, rank, total, compactMode }: { country: CountryData; rank: number; total: number; compactMode?: boolean }) {
  const p = PROFILES[c.iso3];
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={c.iso3}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -12 }}
        transition={{ duration: 0.5, ease: [0.2, 0.7, 0.1, 1] }}
        className="lg:sticky lg:top-[calc(var(--nav-h)+24px)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mono-sm text-signal">Country dossier · {c.region}</p>
            <h3 className="mt-2 font-display text-[clamp(40px,3.4vw,60px)] leading-[0.95]">{c.name}</h3>
          </div>
          <BookmarkButton id={`country:${c.iso3}`} label={c.name} className="mt-2 shrink-0" />
        </div>

        <Link href={countryHref(c.iso3)} className="btn mt-5 w-full justify-between">
          Full country page <span aria-hidden="true">→</span>
        </Link>

        <dl className="mt-5 border-t border-[var(--line)]">
          {c.spendUsd && (
            <Row
              label="Military expenditure"
              value={usdShort(c.spendUsd.value)}
              meta={`${c.spendUsd.year} · SIPRI via World Bank${rank > 0 ? ` · Rank ${rank} of ${total}` : ''}`}
              estimate={SIPRI_ESTIMATE.has(c.iso3)}
            />
          )}
          {c.spendGdp && <Row label="Share of GDP" value={`${c.spendGdp.value.toFixed(1)}%`} meta={`${c.spendGdp.year} · SIPRI via World Bank`} estimate={SIPRI_ESTIMATE.has(c.iso3)} />}
          {c.personnel && (
            <Row label="Armed forces personnel" value={num(c.personnel.value)} meta={`${c.personnel.year} · IISS via World Bank · incl. paramilitary`} estimate />
          )}
        </dl>

        {c.trend.length > 2 && (
          <div className="mt-5">
            <p className="mono-sm mb-2 text-steel">Expenditure trend</p>
            <Sparkline data={c.trend} />
          </div>
        )}

        {p ? (
          <div className="mt-7 space-y-4 text-[15px] leading-relaxed">
            <p className="text-paper/90">{p.overview}</p>
            {!compactMode && (
              <>
                <div>
                  <p className="mono-sm text-steel">Air force overview</p>
                  <p className="mt-1 text-sand">{p.air}</p>
                </div>
                <div>
                  <p className="mono-sm text-steel">Naval overview</p>
                  <p className="mt-1 text-sand">{p.naval}</p>
                </div>
                <div>
                  <p className="mono-sm text-steel">Inventory categories</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {p.inventory.map((i) => (
                      <li key={i} className="mono-sm border border-[var(--line)] px-2 py-1 text-sand">{i}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mono-sm text-steel">History</p>
                  <p className="mt-1 text-sand">{p.history}</p>
                </div>
              </>
            )}
            <p className="mono-sm text-steel">Editorial overview — qualitative, compiled from public references. Not an inventory.</p>
          </div>
        ) : (
          <p className="mt-7 text-[14px] text-steel">No editorial profile has been written for this country yet; statistical figures only.</p>
        )}

        {!compactMode && (
          <Sources
            idPrefix="dossier-ref"
            className="mt-6 text-paper"
            title="Sources"
            sources={[...(c.spendUsd ? [SRC.wbSpend] : []), ...(c.personnel ? [SRC.wbPers] : []), ...(p?.sources ?? [])]}
          />
        )}
        <p className="mono-sm mt-4 text-steel">Dataset last updated {DATA_META.wbLastUpdated}. Annual figures — not real-time.</p>
      </motion.div>
    </AnimatePresence>
  );
}
