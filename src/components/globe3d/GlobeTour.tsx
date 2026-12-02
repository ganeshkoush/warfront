'use client';

/**
 * "The world, measured" — the home page's globe chapter.
 *
 *  Motion full + Quality high + desktop:  the section pins and scrolling flies the camera between
 *      the largest spender of each region (west → east), with a caption for each stop.
 *  Quality high, otherwise (reduced motion, tablets/phones): the same globe in a box, not pinned;
 *      drag to turn it, tap a stop or any country to fly there.
 *  Quality low or no WebGL: no 3D at all — the stops become a grid of cards.
 *
 * Clicking any country opens its profile card. three.js is only downloaded when this section is
 * within ~1 screen of the viewport (next/dynamic + IntersectionObserver), with a skeleton meanwhile.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { AtlasCountry, AtlasSources } from '@/data/atlas';
import { getGsap, motionLevel } from '@/lib/gsap';
import { useExperience } from '@/lib/experience/Experience';
import { useMotion } from '@/lib/motion/hooks';
import { cls, usdShort } from '@/lib/format';
import { ProfileCard } from './ProfileCard';
import { GLOBE_COLORS } from './texture';
import { FOCUS_DIST, OVERVIEW_DIST, type TourState, type View } from './shared';
import { useIdleEffect } from '@/lib/motion/idle';

const GlobeScene = dynamic(() => import('./GlobeScene'), { ssr: false, loading: () => <GlobeSkeleton /> });

function GlobeSkeleton() {
  return (
    <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
      <div className="aspect-square w-[58%] animate-pulse rounded-full border border-[var(--line)] bg-[radial-gradient(circle_at_40%_35%,#1b2119,#070a08_70%)]" />
      <p className="mono-sm absolute bottom-6 text-steel">Loading globe…</p>
    </div>
  );
}

const webglOK = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
};
const noSub = () => () => {};
const wideQuery = '(min-width: 1024px)';
const subWide = (cb: () => void) => {
  const m = window.matchMedia(wideQuery);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

function Legend({ lo, hi }: { lo: number; hi: number }) {
  return (
    <div className="max-w-[260px]">
      <p className="mono-sm text-steel">Glow = military expenditure, latest year (log scale)</p>
      <div className="mt-2 h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${GLOBE_COLORS.low}, ${GLOBE_COLORS.high})` }} />
      <div className="mono-sm mt-1 flex justify-between text-steel">
        <span>{usdShort(lo)}</span>
        <span>{usdShort(hi)}</span>
      </div>
      <p className="mono-sm mt-1 flex items-center gap-2 text-steel">
        <span className="inline-block h-2 w-3" style={{ background: GLOBE_COLORS.land }} /> No published figure
      </p>
    </div>
  );
}

export function GlobeTour({ countries, leaders, sources }: { countries: AtlasCountry[]; leaders: AtlasCountry[]; sources: AtlasSources }) {
  const { quality, discover, play } = useExperience();
  const { motion } = useMotion();
  const hasGL = useSyncExternalStore(noSub, webglOK, () => true);
  const wide = useSyncExternalStore(subWide, () => window.matchMedia(wideQuery).matches, () => true);
  // Below the fold, the quality setting is applied only once the section is about a screen away,
  // so a switch to low quality never costs a big re-render while the page is loading.
  const [near, setNear] = useState(false);
  const use3D = (near ? quality === 'high' : true) && hasGL;
  const pinned = use3D && wide && motion === 'full';

  const root = useRef<HTMLElement>(null);
  const tour = useRef<TourState>({ progress: null });
  const [visible, setVisible] = useState(false);
  const [stop, setStop] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries]);
  const sceneCountries = useMemo(() => countries.map((c) => ({ iso3: c.iso3, ccn3: c.ccn3, spend: c.spend?.v ?? null })), [countries]);
  const spends = countries.map((c) => c.spend?.v ?? 0).filter((v) => v > 0);
  const range = { lo: Math.min(...spends), hi: Math.max(...spends) };

  // Camera stops: an overview first, then each regional leader.
  const stops: View[] = useMemo(() => [{ lat: 20, lon: -40, dist: OVERVIEW_DIST }, ...leaders.map((c) => ({ lat: c.latlng[0], lon: c.latlng[1], dist: FOCUS_DIST + 0.35 }))], [leaders]);
  const sel = selected ? byIso.get(selected) : null;
  // In the boxed (unpinned) layout stay farther out so the whole planet remains inside the frame.
  const focus = useMemo<View | null>(() => (sel ? { lat: sel.latlng[0], lon: sel.latlng[1], dist: pinned ? FOCUS_DIST : 3.9 } : null), [sel, pinned]);

  // Load three.js when the section is within a screen of the viewport; render frames only while visible.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ioNear = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '100% 0px' });
    const ioVis = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    ioNear.observe(el);
    ioVis.observe(el);
    return () => {
      ioNear.disconnect();
      ioVis.disconnect();
    };
  }, []);

  // The pinned, scroll-driven tour.
  useIdleEffect(() => {
    const el = root.current;
    if (!el || !pinned || motionLevel() !== 'full') return;
    const { ScrollTrigger } = getGsap();
    const n = stops.length;
    const t = tour.current;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: () => `+=${(n - 1) * window.innerHeight * 0.8}`,
      pin: true,
      scrub: true,
      anticipatePin: 1,
      onUpdate: (self) => {
        t.progress = self.progress;
        setStop(Math.round(self.progress * (n - 1)));
      },
      onToggle: (self) => {
        if (!self.isActive) t.progress = null;
      },
    });
    return () => {
      st.kill();
      t.progress = null;
    };
  }, [pinned, stops.length]);

  const select = useCallback(
    (iso: string) => {
      const c = byIso.get(iso);
      if (!c) return;
      setSelected(iso);
      play('tick');
      discover('country', iso, { label: c.name, region: c.region });
    },
    [byIso, discover, play],
  );
  const close = useCallback(() => setSelected(null), []);

  const current = stop > 0 ? leaders[stop - 1] : null;
  // Outline the tour stop's country unless the pointer is over another one.
  const outlined = hovered ?? (pinned ? (current?.iso3 ?? null) : null);

  // ---- No 3D: the tour as a grid of cards -------------------------------------------------
  if (!use3D) {
    return (
      <section ref={root} aria-labelledby="globe-h" className="bg-ink-0 py-[clamp(64px,10vw,120px)]">
        <div className="wrap">
          <Intro cards />
          <p className="mono-sm mt-8 text-steel">{hasGL ? 'Quality is set to low, so the 3D globe is off.' : 'This browser cannot show the 3D globe.'} The largest military budget in each region:</p>
          <ul className="mt-6 grid gap-px bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
            {leaders.map((c) => (
              <li key={c.iso3} className="bg-ink-0 p-5">
                <p className="mono-sm text-steel">{c.region}</p>
                <Link href={`/countries/${c.slug}`} className="link-u mt-1 inline-block font-display text-[28px] leading-none">
                  {c.name}
                </Link>
                <p className="mt-3 font-display text-[34px] leading-none text-sand">{usdShort(c.spend!.v)}</p>
                <p className="mono-sm mt-2 text-steel">
                  {c.spend!.y} · {sources.spend.org} · {sources.spend.licence}
                  {c.spend!.est && <span className="tag-est ml-2">Estimate</span>}
                </p>
              </li>
            ))}
            <li className="flex items-end bg-ink-0 p-5">
              <Link href="/countries" className="btn text-paper">
                Open the world explorer →
              </Link>
            </li>
          </ul>
        </div>
      </section>
    );
  }

  // ---- 3D ------------------------------------------------------------------------------------
  return (
    <section ref={root} aria-labelledby="globe-h" className={cls('relative overflow-hidden bg-ink-0', pinned ? 'h-[100svh]' : 'py-[clamp(64px,10vw,120px)]')}>
      <div className={cls('wrap relative z-10', pinned ? 'pointer-events-none flex h-full flex-col justify-between pb-8 pt-[calc(var(--nav-h)+32px)]' : '')}>
        {pinned ? (
          <div className="pointer-events-auto max-w-md">
            <Intro />
          </div>
        ) : (
          // Not pinned: heading and globe side by side on wide screens, stacked on narrow ones.
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="max-w-md lg:col-span-5">
              <Intro />
            </div>
            <div className="relative mx-auto aspect-square w-full max-w-[640px] lg:col-span-7">
              {near ? <GlobeScene countries={sceneCountries} stops={stops} tour={tour} focus={focus} selected={selected} hovered={hovered} onHover={setHovered} onSelect={select} auto={motion === 'full'} quality={quality} active={visible} /> : <GlobeSkeleton />}
            </div>
          </div>
        )}

        {/* Caption for the current stop (pinned) */}
        {pinned && (
          <div className="max-w-sm" aria-live="polite">
            {current ? (
              <div key={current.iso3} className="animate-[fadein_.6s_ease]">
                <p className="mono-sm text-signal">
                  {String(stop).padStart(2, '0')} / {String(leaders.length).padStart(2, '0')} · Largest budget in {current.region}
                </p>
                <p className="mt-2 font-display text-[clamp(40px,4vw,64px)] leading-none">{current.name}</p>
                <p className="mt-3 font-display text-[clamp(28px,2.6vw,40px)] leading-none text-sand">{usdShort(current.spend!.v)}</p>
                <p className="mono-sm mt-2 text-steel">
                  {current.spend!.y} · current US$ · {sources.spend.org} via World Bank · {sources.spend.licence}
                  {current.spend!.est && <span className="tag-est ml-2">Estimate</span>}
                </p>
                <button type="button" onClick={() => select(current.iso3)} className="pointer-events-auto mono-sm link-u mt-4 text-paper">
                  Open profile →
                </button>
              </div>
            ) : (
              <p className="mono-sm text-sand">Scroll to fly between the largest military budget in each region — or click any country.</p>
            )}
          </div>
        )}

        <div className={cls('flex flex-wrap items-end justify-between gap-6', pinned ? 'pointer-events-auto' : 'mt-8')}>
          <Legend lo={range.lo} hi={range.hi} />
          <div role="group" aria-label="Regional leaders" className="flex max-w-xl flex-wrap justify-end gap-2">
            {leaders.map((c, i) => (
              <button key={c.iso3} type="button" onClick={() => select(c.iso3)} aria-pressed={selected === c.iso3} className={cls('chip', pinned && stop === i + 1 && !selected && 'border-signal text-paper')}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {pinned && <div className="absolute inset-y-0 right-[-6%] w-[78%]">{near ? <GlobeScene countries={sceneCountries} stops={stops} tour={tour} focus={focus} selected={selected} hovered={outlined} onHover={setHovered} onSelect={select} auto={false} quality={quality} active={visible} /> : <GlobeSkeleton />}</div>}

      {/* Hovered country name, for pointer users */}
      {hovered && !selected && (
        <p className="mono-sm pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 border border-[var(--line)] bg-ink-1/85 px-3 py-1.5 text-paper backdrop-blur" aria-hidden="true">
          {byIso.get(hovered)?.name}
        </p>
      )}

      {sel && (
        <div className={cls('z-30 flex justify-end', pinned ? 'pointer-events-none absolute inset-y-0 right-[calc(var(--gutter)+3rem)] items-center' : 'wrap relative mt-6')}>
          <ProfileCard key={sel.iso3} c={sel} sources={sources} onClose={close} />
        </div>
      )}
    </section>
  );
}

function Intro({ cards = false }: { cards?: boolean }) {
  return (
    <>
      <p className="mono text-steel" data-scramble>
        § 07 — Global defence
      </p>
      <h2 id="globe-h" className="display mt-4 text-[clamp(52px,7vw,120px)]">
        The world,
        <br />
        <span className="display-italic text-sand">measured</span>
      </h2>
      <p className="mt-5 text-[16px] leading-relaxed text-sand">
        {cards
          ? 'The largest published military budget in each region, each with its year and source. Annual data, not live.'
          : 'Brightness shows each country’s latest published military expenditure. Click any country for its figures — each with its year and source. Annual data, not live.'}
      </p>
    </>
  );
}
