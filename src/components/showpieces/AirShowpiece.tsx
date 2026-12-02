'use client';

/**
 * Air showpiece: "Anatomy of a jet fighter".
 *  Motion full + Quality high + desktop: pinned; scrolling turns the model and separates it into
 *      seven labelled parts, one after another.
 *  Quality high otherwise: the same model in a box, with an Assemble ↔ Separate slider.
 *  Quality low / no WebGL: a flat exploded diagram (SVG).
 * Beside it, real fighters' published figures (the model itself is generic, and says so).
 */
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ShowEntry } from '@/data/showpieces';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useExperience } from '@/lib/experience/Experience';
import { useMotion } from '@/lib/motion/hooks';
import { cls } from '@/lib/format';
import { SpecPanel } from './SpecPanel';
import { JET_PARTS, type PartId } from './jetParts';
import { useIdleEffect } from '@/lib/motion/idle';

const JetScene = dynamic(() => import('./JetScene'), { ssr: false, loading: () => <Skeleton /> });

function Skeleton() {
  return (
    <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
      <p className="mono-sm animate-pulse text-steel">Loading model…</p>
    </div>
  );
}

const noSub = () => () => {};
const webglOK = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
};
const subWide = (cb: () => void) => {
  const m = window.matchMedia('(min-width: 1024px)');
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

/** Flat fallback: the same seven parts, top view, already separated. */
function FlatDiagram() {
  return (
    <svg viewBox="0 0 640 340" className="h-auto w-full" role="img" aria-label="Exploded top-view diagram of a generic jet fighter with seven labelled parts.">
      <g fill="#2a3125" stroke="#c8bfa8" strokeOpacity=".5" strokeWidth="1.2">
        <path d="M250 160 h150 l10 10 v0 l-10 10 h-150 z" />
        <path d="M455 170 l70 -12 v24 z" />
        <ellipse cx="420" cy="118" rx="36" ry="10" fill="#1d221c" />
        <rect x="335" y="198" width="44" height="12" />
        <rect x="335" y="130" width="44" height="12" />
        <path d="M360 225 l-90 80 h-30 l0 -80 z M360 115 l-90 -80 h-30 l0 80 z" />
        <rect x="290" y="236" width="70" height="8" />
        <path d="M170 150 l-40 -50 h-16 l4 50 z M170 190 l-40 50 h-16 l4 -50 z" />
        <rect x="70" y="162" width="56" height="16" />
      </g>
      {[
        ['01', 'Nose radar', 528, 156],
        ['02', 'Cockpit', 420, 98],
        ['03', 'Intakes', 386, 126],
        ['04', 'Wings', 228, 30],
        ['05', 'Internal bay', 296, 262],
        ['06', 'Tail', 112, 88],
        ['07', 'Engine', 70, 152],
      ].map(([n, t, x, y]) => (
        <text key={n} x={x} y={y} fontSize="12" fill="#e9e8e0" fontFamily="var(--font-mono)">
          <tspan fill="#d55d51">{n}</tspan> {t}
        </text>
      ))}
    </svg>
  );
}

export function AirShowpiece({ fighters }: { fighters: ShowEntry[] }) {
  const { quality } = useExperience();
  const { motion } = useMotion();
  const hasGL = useSyncExternalStore(noSub, webglOK, () => true);
  const wide = useSyncExternalStore(subWide, () => window.matchMedia('(min-width: 1024px)').matches, () => true);
  // Below the fold, the quality setting is applied only once the section is about a screen away,
  // so a switch to low quality never costs a big re-render while the page is loading.
  const [near, setNear] = useState(false);
  const use3D = (near ? quality === 'high' : true) && hasGL;
  const pinned = use3D && wide && motion === 'full';

  const root = useRef<HTMLElement>(null);
  const explode = useRef(0);
  const progress = useRef(0.5);
  const labelEls = useRef<Partial<Record<PartId, HTMLDivElement>>>({});
  const [visible, setVisible] = useState(false);
  const [shownPinned, setShown] = useState(0);
  const [slider, setSlider] = useState(100);
  const shown = pinned ? shownPinned : JET_PARTS.length;

  // Not pinned: the slider owns the separation (fully separated by default).
  useEffect(() => {
    if (!pinned) explode.current = slider / 100;
  }, [pinned, slider]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const a = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '100% 0px' });
    const b = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    a.observe(el);
    b.observe(el);
    return () => {
      a.disconnect();
      b.disconnect();
    };
  }, []);

  // Pinned: scroll drives the turn (whole range) and the separation (from 15% to 80%).
  useIdleEffect(() => {
    const el = root.current;
    if (!el || !pinned || motionLevel() !== 'full') return;
    const ex = explode;
    const pr = progress;
    const { ScrollTrigger } = getGsap();
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: '+=220%',
      pin: true,
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        pr.current = p;
        ex.current = Math.min(1, Math.max(0, (p - 0.15) / 0.65));
        setShown(JET_PARTS.filter((d) => ex.current > d.delay + 0.05).length);
      },
    });
    return () => st.kill();
  }, [pinned]);

  // Labels follow their parts: called by the 3D scene every frame with projected positions.
  const placeLabels = useCallback((pts: { id: PartId; x: number; y: number; t: number }[]) => {
    for (const p of pts) {
      const el = labelEls.current[p.id];
      if (!el) continue;
      el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      el.style.opacity = String(Math.min(1, Math.max(0, (p.t - 0.35) / 0.4)));
    }
  }, []);


  const list = (
    <ol className="space-y-3">
      {JET_PARTS.map((p, i) => (
        <li key={p.id} className={cls('grid grid-cols-[2rem_1fr] gap-2 transition-opacity duration-500', i < shown ? 'opacity-100' : 'opacity-25')}>
          <span className="mono-sm pt-0.5 text-signal">{p.n}</span>
          <span>
            <span className="block text-[15px] text-paper">{p.name}</span>
            <span className="block text-[13px] leading-snug text-sand">{p.text}</span>
          </span>
        </li>
      ))}
    </ol>
  );

  const stage = (
    <div className="relative h-full w-full overflow-hidden">
      {near ? <JetScene explode={explode} progress={progress} onLabels={placeLabels} quality={quality} active={visible} /> : <Skeleton />}
      {/* Labels positioned by placeLabels (no React re-render per frame). */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {JET_PARTS.map((p) => (
          <div
            key={p.id}
            ref={(el) => {
              if (el) labelEls.current[p.id] = el;
            }}
            className="absolute left-0 top-0 opacity-0"
          >
            <span className="mono-sm -translate-x-1/2 -translate-y-[140%] whitespace-nowrap border border-[var(--line)] bg-ink-0/80 px-1.5 py-0.5 text-paper backdrop-blur-sm" style={{ display: 'inline-block' }}>
              <span className="text-signal">{p.n}</span> {p.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <section ref={root} aria-labelledby="anatomy-h" className={cls('relative overflow-hidden bg-ink-0', pinned ? 'h-[100svh]' : 'pt-16')}>
        <div className={cls('wrap grid gap-10 lg:grid-cols-12', pinned && 'h-full items-center pt-[var(--nav-h)]')}>
          <div className="min-w-0 lg:col-span-4">
            <p className="mono-sm text-signal">Showpiece · generic model</p>
            <h3 id="anatomy-h" className="mt-3 font-display text-[clamp(36px,3.6vw,60px)] leading-none">
              Anatomy of a <span className="display-italic text-sand">jet fighter</span>
            </h3>
            <p className="mono-sm mt-3 text-steel">A schematic built for this page — not any real aircraft. Real types’ figures follow below.</p>
            <div className="mt-6">{list}</div>
          </div>
          <div className="min-w-0 lg:col-span-8">
            {use3D ? <div className={cls('relative', pinned ? 'h-[70vh]' : 'aspect-[16/10]')}>{stage}</div> : <FlatDiagram />}
            {use3D && !pinned && (
              <label className="mt-3 flex items-center gap-4">
                <span className="mono-sm text-steel">Assemble</span>
                <input type="range" min={0} max={100} value={slider} onChange={(e) => setSlider(Number(e.target.value))} className="flex-1 accent-[var(--signal)]" aria-label="Separate the model into its parts" />
                <span className="mono-sm text-steel">Separate</span>
              </label>
            )}
          </div>
        </div>
      </section>
      <div className="wrap bg-ink-0 pb-6 pt-12">
        <SpecPanel entries={fighters} labels={['Max speed', 'Length', 'Wingspan', 'Crew']} title="Real fighters — published figures" />
      </div>
    </>
  );
}
