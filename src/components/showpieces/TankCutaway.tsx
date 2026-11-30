'use client';

/**
 * Land showpiece: a cutaway of a generic main battle tank (side view, schematic).
 * Pinned (Motion = full, desktop): the outer skin wipes away, then each area of the vehicle is
 * highlighted in turn. Otherwise: Exterior / Cutaway buttons and every area listed.
 * The descriptions are general layout facts, each drawn from entries in the WARFRONT library.
 */
import { useRef, useState, useSyncExternalStore } from 'react';
import type { ShowEntry } from '@/data/showpieces';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';
import { SpecPanel } from './SpecPanel';
import { useIdleEffect } from '@/lib/motion/idle';

const ZONES = [
  {
    id: 'driver',
    name: 'Driver',
    text: 'Sits low at the front of the hull and steers through periscopes when the hatch is closed.',
    d: 'M615 322 L615 242 L790 260 L835 298 L822 322 Z',
    marker: [715, 290],
  },
  {
    id: 'crew',
    name: 'Turret crew',
    text: 'Commander and gunner, plus a loader in four-crew designs. Three-crew tanks replace the loader with an automatic loader — the T-90 is one.',
    d: 'M338 322 L338 244 L610 238 L610 322 Z M348 232 L372 180 L628 176 L686 206 L686 232 Z',
    marker: [500, 270],
  },
  {
    id: 'gun',
    name: 'Main gun',
    text: 'Most current main battle tanks carry a 120 mm or 125 mm smoothbore gun; the British Challenger 2’s 120 mm gun is rifled.',
    d: 'M680 180 L712 180 L712 210 L680 210 Z M712 188 L990 190 L990 199 L712 202 Z',
    marker: [850, 168],
  },
  {
    id: 'engine',
    name: 'Engine & transmission',
    text: 'Usually at the rear. Diesels are most common; the M1 Abrams uses a gas turbine. The Merkava is an exception, with its engine at the front.',
    d: 'M116 322 L108 256 L332 245 L332 322 Z',
    marker: [222, 290],
  },
  {
    id: 'tracks',
    name: 'Tracks & suspension',
    text: 'Tracks spread the weight — about 44 to 65 tonnes for the tanks below — over a large area so the vehicle can cross soft ground.',
    d: 'M155 330 L825 330 Q860 330 860 365 Q860 400 825 400 L155 400 Q120 400 120 365 Q120 330 155 330 Z',
    marker: [480, 418],
  },
] as const;

const WHEELS = [200, 290, 380, 470, 560, 650, 740];

const subWide = (cb: () => void) => {
  const m = window.matchMedia('(min-width: 1024px)');
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

export function TankCutaway({ tanks }: { tanks: ShowEntry[] }) {
  const { motion } = useExperience();
  const wide = useSyncExternalStore(subWide, () => window.matchMedia('(min-width: 1024px)').matches, () => true);
  const pinned = motion === 'full' && wide;
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState(-1);
  const [view, setView] = useState<'exterior' | 'cutaway'>('cutaway');

  useIdleEffect(() => {
    const el = root.current;
    const s = svg.current;
    if (!el || !s || !pinned || motionLevel() !== 'full') return;
    const { gsap } = getGsap();
    const skin = s.querySelector('[data-skin]');
    const n = ZONES.length;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: el,
        start: 'top top',
        end: '+=220%',
        pin: true,
        scrub: 0.6,
        onUpdate: (st) => {
          // First 25%: the skin wipes away. Then each area takes an equal share of the scroll.
          const p = (st.progress - 0.25) / 0.7;
          setActive(p < 0 ? -1 : Math.min(n - 1, Math.floor(p * n)));
        },
      },
    });
    tl.fromTo(skin, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.25 }, 0).to({}, { duration: 0.75 });
    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      gsap.set(skin, { clearProps: 'clipPath' });
    };
  }, [pinned]);

  const showSkin = !pinned && view === 'exterior';

  return (
    <>
      <section ref={root} aria-labelledby="cutaway-h" className={cls('relative overflow-hidden', pinned ? 'h-[100svh]' : 'pt-12')}>
        <div className={cls('wrap grid gap-10 lg:grid-cols-12', pinned && 'h-full items-center pt-[var(--nav-h)]')}>
          <div className="min-w-0 lg:col-span-4">
            <p className="mono-sm text-signal">Showpiece · generic cutaway</p>
            <h3 id="cutaway-h" className="mt-3 font-display text-[clamp(36px,3.6vw,60px)] leading-none">
              Inside a <span className="display-italic text-sand">main battle tank</span>
            </h3>
            <p className="mono-sm mt-3 text-steel">A schematic of the common layout, not a drawing of any real vehicle.</p>
            {!pinned && (
              <div role="group" aria-label="View" className="mt-5 inline-grid grid-cols-2 border border-[var(--line)]">
                {(['exterior', 'cutaway'] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cls('mono-sm px-3 py-1.5', view === v ? 'bg-signal text-ink-0' : 'text-sand hover:text-paper')}>
                    {v === 'exterior' ? 'Exterior' : 'Cutaway'}
                  </button>
                ))}
              </div>
            )}
            <ol className="mt-6 space-y-3">
              {ZONES.map((z, i) => (
                <li
                  key={z.id}
                  className={cls('grid grid-cols-[2rem_1fr] gap-2 transition-opacity duration-500', pinned && active !== i ? 'opacity-35' : 'opacity-100')}
                  onPointerEnter={() => !pinned && setActive(i)}
                  onPointerLeave={() => !pinned && setActive(-1)}
                >
                  <span className="mono-sm pt-0.5 text-signal">{String(i + 1).padStart(2, '0')}</span>
                  <span>
                    <span className="block text-[15px] text-paper">{z.name}</span>
                    <span className="block text-[13px] leading-snug text-sand">{z.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="min-w-0 lg:col-span-8">
            <svg ref={svg} viewBox="80 140 940 300" className="h-auto w-full" role="img" aria-label="Side-view cutaway of a generic main battle tank showing five areas: driver, turret crew, main gun, engine and transmission, tracks and suspension.">
              {/* Interior zones */}
              {ZONES.map((z, i) => (
                <path key={z.id} d={z.d} fill={active === i ? 'rgba(208,86,74,.55)' : 'rgba(200,191,168,.08)'} stroke={active === i ? '#d55d51' : '#c8bfa8'} strokeOpacity={active === i ? 1 : 0.45} strokeWidth={1.5} style={{ transition: 'fill .4s, stroke .4s' }} />
              ))}
              {WHEELS.map((x) => (
                <circle key={x} cx={x} cy={366} r={24} fill="none" stroke="#c8bfa8" strokeOpacity=".45" strokeWidth={1.5} />
              ))}
              <circle cx={150} cy={350} r={20} fill="none" stroke="#c8bfa8" strokeOpacity=".45" strokeWidth={1.5} />
              <circle cx={815} cy={350} r={18} fill="none" stroke="#c8bfa8" strokeOpacity=".45" strokeWidth={1.5} />
              {/* Hull and turret outlines */}
              <path d="M110 330 L100 250 L620 236 L860 266 L880 300 L842 330 Z M330 236 L362 170 L640 166 L702 200 L702 238" fill="none" stroke="#e9e8e0" strokeOpacity=".75" strokeWidth={2} />
              {/* Markers */}
              {ZONES.map((z, i) => (
                <g key={z.id} transform={`translate(${z.marker[0]},${z.marker[1]})`}>
                  <circle r={13} fill={active === i ? '#d55d51' : '#080b09'} stroke="#d55d51" strokeWidth={1.5} />
                  <text dy="0.35em" textAnchor="middle" fontSize="12" fill={active === i ? '#080b09' : '#e9e8e0'} fontFamily="var(--font-mono)">
                    {i + 1}
                  </text>
                </g>
              ))}
              {/* Exterior skin: wipes away (pinned) or toggles (buttons) */}
              <g data-skin style={{ opacity: pinned || showSkin ? 1 : 0, transition: pinned ? undefined : 'opacity .5s' }}>
                <path d="M155 330 L825 330 Q860 330 860 365 Q860 400 825 400 L155 400 Q120 400 120 365 Q120 330 155 330 Z" fill="#20261c" stroke="#c8bfa8" strokeOpacity=".5" />
                {WHEELS.map((x) => (
                  <circle key={x} cx={x} cy={366} r={24} fill="#2c3427" stroke="#c8bfa8" strokeOpacity=".5" />
                ))}
                <path d="M110 330 L100 250 L620 236 L860 266 L880 300 L842 330 Z" fill="#3a4432" stroke="#c8bfa8" strokeOpacity=".6" />
                <path d="M330 236 L362 170 L640 166 L702 200 L702 238 Z" fill="#434e3a" stroke="#c8bfa8" strokeOpacity=".6" />
                <path d="M680 180 L712 180 L712 210 L680 210 Z M712 188 L990 190 L990 199 L712 202 Z" fill="#434e3a" stroke="#c8bfa8" strokeOpacity=".6" />
              </g>
            </svg>
          </div>
        </div>
      </section>
      <div className="wrap pb-4 pt-12">
        <SpecPanel entries={tanks} labels={['Crew', 'Weight', 'Length', 'Road speed']} title="Real main battle tanks — published figures" />
      </div>
    </>
  );
}
