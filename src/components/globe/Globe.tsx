'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { geoOrthographic, geoPath, geoGraticule10, geoContains, geoDistance, geoBounds, geoCentroid, geoInterpolate } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import Link from 'next/link';
import { useExperience } from '@/lib/experience/Experience';
import { usdShort, compact, cls } from '@/lib/format';

export interface GlobeCountry {
  iso3: string;
  iso2: string;
  ccn3: string | null;
  slug: string;
  name: string;
  capital: string;
  region: string;
  latlng: [number, number];
  area: number;
  availability: 'profile' | 'statistics' | 'limited';
  status: string | null;
  spend: { v: number; y: number; est: boolean } | null;
  gdp: { v: number; y: number } | null;
  personnel: { v: number; y: number } | null;
}

const REGION_VIEW: Record<string, { lon: number; lat: number; k: number }> = {
  Asia: { lon: 100, lat: 28, k: 1.25 },
  Europe: { lon: 18, lat: 52, k: 1.9 },
  'Middle East': { lon: 47, lat: 27, k: 2.6 },
  Africa: { lon: 18, lat: 2, k: 1.35 },
  'North America': { lon: -96, lat: 34, k: 1.3 },
  'South America': { lon: -60, lat: -18, k: 1.5 },
  Oceania: { lon: 150, lat: -18, k: 1.4 },
};
const REGIONS = Object.keys(REGION_VIEW);

type F = Feature<Geometry, { name: string }> & { iso3: string | null; bounds: [[number, number], [number, number]] };

const C = {
  land: '#2a3324',
  landDim: '#171c16',
  landRegion: '#56674a',
  hover: '#8a956f',
  selected: '#d55d51',
  border: '#0a0d0a',
  avail: { profile: '#76866a', statistics: '#3d4833', limited: '#1d231b' } as Record<string, string>,
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const zoomFor = (area: number) => Math.max(1.1, Math.min(6, Math.pow(2.5e7 / Math.max(area, 1), 0.22)));

export function Globe({ countries, initial }: { countries: GlobeCountry[]; initial?: string }) {
  const { startLaunch, reducedMotion, play } = useExperience();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [features, setFeatures] = useState<F[]>([]);
  const [selected, setSelected] = useState<string | null>(initial ?? null);
  const [hover, setHover] = useState<{ iso3: string; x: number; y: number } | null>(null);
  const [region, setRegion] = useState<string | null>(null);
  const [shade, setShade] = useState<'uniform' | 'availability'>('uniform');
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const uid = useId();

  const byIso = useMemo(() => Object.fromEntries(countries.map((c) => [c.iso3, c])), [countries]);
  const sel = selected ? byIso[selected] : null;

  // Mutable view state, read by the render loop.
  const view = useRef({ rot: [-20, -18] as [number, number], k: 1, w: 0, h: 0, dpr: 1, dirty: true, lastInput: 0, visible: true });
  const anim = useRef<{ from: [number, number]; to: [number, number]; k0: number; k1: number; t0: number; dur: number } | null>(null);
  const stateRef = useRef({ selected, hover: hover?.iso3 ?? null, region, shade, features, byIso });
  useEffect(() => {
    stateRef.current = { selected, hover: hover?.iso3 ?? null, region, shade, features, byIso };
    view.current.dirty = true;
  }, [selected, hover, region, shade, features, byIso]);

  // Load the atlas.
  useEffect(() => {
    let alive = true;
    const byCcn = Object.fromEntries(countries.filter((c) => c.ccn3).map((c) => [c.ccn3!, c.iso3]));
    const byName = Object.fromEntries(countries.map((c) => [c.name.toLowerCase(), c.iso3]));
    import('world-atlas/countries-110m.json').then((mod) => {
      const topo = (mod.default ?? mod) as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
      const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>;
      const out = fc.features
        .filter((f) => f.properties?.name !== 'Antarctica')
        .map((f) => {
          const id = f.id != null ? String(f.id).padStart(3, '0') : '';
          const iso3 = byCcn[id] ?? byName[f.properties.name.toLowerCase()] ?? null;
          return Object.assign(f, { iso3, bounds: geoBounds(f) as [[number, number], [number, number]] });
        });
      if (alive) setFeatures(out);
    });
    return () => {
      alive = false;
    };
  }, [countries]);

  const flyTo = useCallback(
    (lon: number, lat: number, k: number) => {
      const v = view.current;
      const to: [number, number] = [-lon, -Math.max(-70, Math.min(70, lat))];
      if (reducedMotion) {
        v.rot = to;
        v.k = k;
        v.dirty = true;
        return;
      }
      anim.current = { from: [...v.rot] as [number, number], to, k0: v.k, k1: k, t0: performance.now(), dur: 1100 };
    },
    [reducedMotion],
  );

  const select = useCallback(
    (iso3: string | null, fly = true) => {
      setSelected(iso3);
      view.current.lastInput = performance.now();
      if (!iso3) return;
      play('tick');
      const c = byIso[iso3];
      if (!c || !fly) return;
      const f = stateRef.current.features.find((x) => x.iso3 === iso3);
      const [lon, lat] = f ? geoCentroid(f) : [c.latlng[1], c.latlng[0]];
      flyTo(lon, lat, zoomFor(c.area));
    },
    [byIso, flyTo, play],
  );

  // Render loop.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const proj = geoOrthographic().clipAngle(90).precision(0.6);
    const path = geoPath(proj, ctx);
    const grat = geoGraticule10();
    const sphere = { type: 'Sphere' } as const;
    let raf = 0;
    let last = performance.now();

    const wrap = wrapRef.current!;
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      if (!r.width) return;
      const v = view.current;
      v.dpr = Math.min(window.devicePixelRatio || 1, 2);
      v.w = r.width;
      v.h = r.height;
      canvas.width = r.width * v.dpr;
      canvas.height = r.height * v.dpr;
      v.dirty = true;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => (view.current.visible = e.isIntersecting));
    io.observe(canvas);

    const frame = (now: number) => {
      const v = view.current;
      const dt = Math.min(64, now - last);
      last = now;
      const st = stateRef.current;
      const a = anim.current;
      if (a) {
        const t = Math.min(1, (now - a.t0) / a.dur);
        const e = ease(t);
        // Interpolate along a great circle so the globe turns the short way round.
        const p = geoInterpolate([-a.from[0], -a.from[1]], [-a.to[0], -a.to[1]])(e);
        v.rot = [-p[0], -p[1]];
        v.k = a.k0 + (a.k1 - a.k0) * e;
        v.dirty = true;
        if (t >= 1) anim.current = null;
      } else if (!reducedMotion && v.visible && !st.selected && now - v.lastInput > 3500) {
        v.rot = [v.rot[0] + dt * 0.006, v.rot[1]];
        v.dirty = true;
      }

      if (v.dirty && v.visible && v.w > 0) {
        v.dirty = false;
        const R = Math.min(v.w, v.h) * 0.44;
        proj.scale(R * v.k).translate([v.w / 2, v.h / 2]).rotate([v.rot[0], v.rot[1], 0]);
        ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
        ctx.clearRect(0, 0, v.w, v.h);

        // Atmosphere
        const cx = v.w / 2, cy = v.h / 2, sr = R * v.k;
        const glow = ctx.createRadialGradient(cx, cy, sr * 0.96, cx, cy, sr * 1.18);
        glow.addColorStop(0, 'rgba(201,192,169,0.16)');
        glow.addColorStop(1, 'rgba(201,192,169,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, v.w, v.h);

        const ocean = ctx.createRadialGradient(cx - sr * 0.3, cy - sr * 0.35, sr * 0.1, cx, cy, sr);
        ocean.addColorStop(0, '#18201a');
        ocean.addColorStop(1, '#090c0a');
        ctx.beginPath();
        path(sphere);
        ctx.fillStyle = ocean;
        ctx.fill();

        ctx.beginPath();
        path(grat);
        ctx.strokeStyle = 'rgba(201,192,169,0.07)';
        ctx.lineWidth = 0.6;
        ctx.stroke();

        for (const f of st.features) {
          const c = f.iso3 ? st.byIso[f.iso3] : null;
          let fill = C.land;
          if (st.shade === 'availability') fill = c ? C.avail[c.availability] : C.landDim;
          if (st.region) fill = c && c.region === st.region ? (st.shade === 'availability' ? C.avail[c.availability] : C.landRegion) : C.landDim;
          if (!c) fill = C.landDim;
          if (f.iso3 && f.iso3 === st.hover) fill = C.hover;
          if (f.iso3 && f.iso3 === st.selected) fill = C.selected;
          ctx.beginPath();
          path(f);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = C.border;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }

        // Small states that the 1:110m atlas does not draw get a marker.
        const selC = st.selected ? st.byIso[st.selected] : null;
        if (selC && !st.features.some((f) => f.iso3 === selC.iso3)) {
          const ll: [number, number] = [selC.latlng[1], selC.latlng[0]];
          if (geoDistance(ll, [-v.rot[0], -v.rot[1]]) < Math.PI / 2) {
            const [x, y] = proj(ll)!;
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fillStyle = C.selected;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x, y, 11, 0, Math.PI * 2);
            ctx.strokeStyle = C.selected;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        path(sphere);
        ctx.strokeStyle = 'rgba(201,192,169,0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Hit testing
    const hit = (x: number, y: number): string | null => {
      const v = view.current;
      const R = Math.min(v.w, v.h) * 0.44;
      proj.scale(R * v.k).translate([v.w / 2, v.h / 2]).rotate([v.rot[0], v.rot[1], 0]);
      const ll = proj.invert?.([x, y]);
      if (!ll || geoDistance(ll, [-v.rot[0], -v.rot[1]]) > Math.PI / 2) return null;
      for (const f of stateRef.current.features) {
        if (!f.iso3) continue;
        const [[w, s], [e, n]] = f.bounds;
        if (ll[1] < s - 0.5 || ll[1] > n + 0.5) continue;
        if (w <= e && (ll[0] < w - 0.5 || ll[0] > e + 0.5)) continue;
        if (geoContains(f, ll)) return f.iso3;
      }
      return null;
    };

    let drag: { x: number; y: number; moved: number; id: number } | null = null;
    let pendingHover: { x: number; y: number } | null = null;
    let hoverRaf = 0;
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      const p = local(e);
      drag = { ...p, moved: 0, id: e.pointerId };
      anim.current = null;
      view.current.lastInput = performance.now();
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      const v = view.current;
      if (drag && drag.id === e.pointerId) {
        const dx = p.x - drag.x, dy = p.y - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        if (drag.moved > 3) canvas.setPointerCapture(e.pointerId);
        const s = 0.28 / v.k;
        v.rot = [v.rot[0] + dx * s, Math.max(-80, Math.min(80, v.rot[1] - dy * s))];
        drag.x = p.x;
        drag.y = p.y;
        v.dirty = true;
        v.lastInput = performance.now();
        return;
      }
      if (e.pointerType !== 'mouse') return;
      pendingHover = p;
      if (!hoverRaf)
        hoverRaf = requestAnimationFrame(() => {
          hoverRaf = 0;
          if (!pendingHover) return;
          const iso = hit(pendingHover.x, pendingHover.y);
          setHover(iso ? { iso3: iso, x: pendingHover.x, y: pendingHover.y } : null);
        });
    };
    const onUp = (e: PointerEvent) => {
      if (!drag) return;
      const p = local(e);
      if (drag.moved < 6) {
        const iso = hit(p.x, p.y);
        if (iso) select(iso);
      }
      drag = null;
    };
    const onLeave = () => setHover(null);
    const onWheel = (e: WheelEvent) => {
      // Only pinch gestures (ctrl+wheel) zoom; ordinary wheel scrolling keeps scrolling the page.
      if (!e.ctrlKey) return;
      e.preventDefault();
      const v = view.current;
      v.k = Math.max(1, Math.min(8, v.k * Math.exp(-e.deltaY * 0.01)));
      v.dirty = true;
      v.lastInput = performance.now();
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', () => (drag = null));
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(hoverRaf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [reducedMotion, select]);

  // Deep link fly-in once the atlas is ready.
  const didInitial = useRef(false);
  useEffect(() => {
    if (!features.length || didInitial.current || !initial) return;
    didInitial.current = true;
    select(initial);
  }, [features, initial, select]);

  const zoom = (f: number) => {
    const v = view.current;
    anim.current = null;
    v.k = Math.max(1, Math.min(8, v.k * f));
    v.dirty = true;
    v.lastInput = performance.now();
  };
  const onKey = (e: React.KeyboardEvent) => {
    const v = view.current;
    const step = 8 / v.k;
    const map: Record<string, () => void> = {
      ArrowLeft: () => (v.rot = [v.rot[0] + step, v.rot[1]]),
      ArrowRight: () => (v.rot = [v.rot[0] - step, v.rot[1]]),
      ArrowUp: () => (v.rot = [v.rot[0], Math.max(-80, v.rot[1] - step)]),
      ArrowDown: () => (v.rot = [v.rot[0], Math.min(80, v.rot[1] + step)]),
      '+': () => zoom(1.25),
      '=': () => zoom(1.25),
      '-': () => zoom(0.8),
    };
    if (map[e.key]) {
      e.preventDefault();
      anim.current = null;
      map[e.key]();
      v.dirty = true;
      v.lastInput = performance.now();
    }
  };

  const chooseRegion = (r: string | null) => {
    setRegion(r);
    play('tick');
    if (r) {
      const rv = REGION_VIEW[r];
      setSelected(null);
      flyTo(rv.lon, rv.lat, rv.k);
    } else flyTo(20, 15, 1);
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return countries
      .filter((c) => c.name.toLowerCase().includes(q) || c.capital.toLowerCase().includes(q) || c.iso3.toLowerCase() === q)
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)))
      .slice(0, 8);
  }, [query, countries]);

  const pick = (iso3: string) => {
    setQuery('');
    setRegion(null);
    select(iso3);
  };

  const openProfile = () => {
    if (!sel) return;
    startLaunch({ href: `/countries/${sel.slug}`, variant: 'map', title: sel.name, kicker: `${sel.region} · Country profile` });
  };

  const hoverC = hover ? byIso[hover.iso3] : null;
  const searchId = `globe-search-${uid}`;
  const listId = `globe-results-${uid}`;
  const regionCount = region ? countries.filter((c) => c.region === region).length : countries.length;

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        {/* Controls */}
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div className="relative min-w-[240px] flex-1">
            <label htmlFor={searchId} className="mono-sm text-steel">Find a country or capital</label>
            <input
              id={searchId}
              className="field"
              value={query}
              placeholder={`Search ${countries.length} countries…`}
              autoComplete="off"
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls={results.length > 0 ? listId : undefined}
              aria-activedescendant={results[active] ? `${listId}-${results[active].iso3}` : undefined}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActive((a) => Math.min(results.length - 1, a + 1));
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActive((a) => Math.max(0, a - 1));
                }
                if (e.key === 'Enter' && results[active]) pick(results[active].iso3);
                if (e.key === 'Escape') setQuery('');
              }}
            />
            {results.length > 0 && (
              <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-auto border border-[var(--line)] bg-ink-1 shadow-2xl">
                {results.map((c, i) => (
                  <li
                    key={c.iso3}
                    id={`${listId}-${c.iso3}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(c.iso3)}
                    className={cls('flex cursor-pointer items-center gap-3 px-4 py-2.5', i === active && 'bg-olive/60')}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/flags/${c.iso2}.svg`} alt="" width={24} height={18} loading="lazy" className="h-[14px] w-[19px] object-cover" />
                    <span className="text-[15px]">{c.name}</span>
                    <span className="mono-sm ml-auto text-steel">{c.region}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label className="mono-sm text-steel" htmlFor={`${uid}-shade`}>Shade</label>
            <select id={`${uid}-shade`} className="field !w-auto !py-1.5 !text-[14px]" value={shade} onChange={(e) => setShade(e.target.value as typeof shade)}>
              <option value="uniform">Uniform</option>
              <option value="availability">Data availability</option>
            </select>
          </div>
        </div>
        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by region">
          <button type="button" className="chip" aria-pressed={region === null} onClick={() => chooseRegion(null)}>All regions</button>
          {REGIONS.map((r) => (
            <button key={r} type="button" className="chip" aria-pressed={region === r} onClick={() => chooseRegion(r)}>{r}</button>
          ))}
        </div>

        {/* Globe */}
        <div ref={wrapRef} className="relative mt-4 aspect-square w-full touch-pan-y select-none sm:aspect-[4/3.2]">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full outline-none focus-visible:outline-1 focus-visible:outline-signal"
            tabIndex={0}
            role="application"
            aria-roledescription="interactive globe"
            aria-label="Interactive globe. Drag or use arrow keys to rotate, plus and minus to zoom. Use the search box or the country directory to select a country."
            onKeyDown={onKey}
            data-cursor="drag"
          />
          {hoverC && hover && (
            <div className="pointer-events-none absolute z-10 flex items-center gap-2 border border-[var(--line)] bg-ink-0/90 px-2.5 py-1.5" style={{ left: hover.x + 14, top: hover.y + 14 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/flags/${hoverC.iso2}.svg`} alt="" width={20} height={15} className="h-3 w-4 object-cover" />
              <span className="mono-sm text-paper">{hoverC.name}</span>
            </div>
          )}
          <div className="absolute bottom-3 right-3 flex flex-col border border-[var(--line)] bg-ink-0/70">
            <button type="button" onClick={() => zoom(1.3)} className="h-9 w-9 text-sand hover:text-paper" aria-label="Zoom in">+</button>
            <button type="button" onClick={() => zoom(0.77)} className="h-9 w-9 border-t border-[var(--line)] text-sand hover:text-paper" aria-label="Zoom out">−</button>
            <button type="button" onClick={() => { setSelected(null); setRegion(null); flyTo(20, 15, 1); }} className="mono-sm h-9 w-9 border-t border-[var(--line)] text-[9px] text-sand hover:text-paper" aria-label="Reset view">
              ⟲
            </button>
          </div>
          <p className="mono-sm pointer-events-none absolute bottom-3 left-0 text-steel">
            {region ? `${region} · ${regionCount} countries` : `${countries.length} countries`} · drag to rotate
          </p>
          {shade === 'availability' && (
            <ul className="mono-sm absolute left-0 top-2 space-y-1.5 text-sand">
              {(['profile', 'statistics', 'limited'] as const).map((a) => (
                <li key={a} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5" style={{ background: C.avail[a] }} />
                  {a === 'profile' ? 'Statistics + profile' : a === 'statistics' ? 'Statistics only' : 'Limited public data'}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Preview */}
      <aside className="min-w-0 lg:col-span-4" aria-live="polite">
        <div className="lg:sticky lg:top-[calc(var(--nav-h)+24px)]">
          {sel ? (
            <div key={sel.iso3} className="animate-[fadein_.5s_ease]">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/flags/${sel.iso2}.svg`} alt={`Flag of ${sel.name}`} width={64} height={48} className="h-12 w-16 border border-[var(--line)] object-cover" />
                <div>
                  <p className="mono-sm text-signal">{sel.region}</p>
                  <h2 className="font-display text-[clamp(36px,3vw,52px)] leading-[0.95]">{sel.name}</h2>
                </div>
              </div>
              <dl className="mt-6 grid grid-cols-2 border-t border-[var(--line)]">
                <div className="border-b border-r border-[var(--line)] py-3 pr-3">
                  <dt className="mono-sm text-steel">Capital</dt>
                  <dd className="mt-1 text-[15px]">{sel.capital || '—'}</dd>
                </div>
                <div className="border-b border-[var(--line)] py-3 pl-3">
                  <dt className="mono-sm text-steel">Data</dt>
                  <dd className="mt-1 text-[15px]">{sel.availability === 'profile' ? 'Statistics + profile' : sel.availability === 'statistics' ? 'Statistics only' : 'Limited public data'}</dd>
                </div>
                <div className="border-b border-r border-[var(--line)] py-3 pr-3">
                  <dt className="mono-sm flex items-center gap-1.5 text-steel">Expenditure {sel.spend?.est && <span className="tag-est">Est.</span>}</dt>
                  <dd className="mt-1 font-display text-[28px] leading-none">{sel.spend ? usdShort(sel.spend.v) : '—'}</dd>
                  <dd className="mono-sm mt-1 text-steel">{sel.spend ? `${sel.spend.y} · SIPRI` : 'Not published'}</dd>
                </div>
                <div className="border-b border-[var(--line)] py-3 pl-3">
                  <dt className="mono-sm text-steel">Personnel</dt>
                  <dd className="mt-1 font-display text-[28px] leading-none">{sel.personnel ? compact(sel.personnel.v) : '—'}</dd>
                  <dd className="mono-sm mt-1 text-steel">{sel.personnel ? `${sel.personnel.y} · IISS est.` : 'Not published'}</dd>
                </div>
              </dl>
              {sel.status && <p className="mono-sm mt-3 text-sand">{sel.status}</p>}
              <button type="button" onClick={openProfile} className="btn mt-6 w-full justify-between" data-cursor="launch" data-cursor-label="Open">
                Open country profile <span aria-hidden="true">→</span>
              </button>
              <div className="mt-3 flex justify-between">
                <Link href={`/countries/${sel.slug}`} className="mono-sm link-u text-steel hover:text-paper">Direct link</Link>
                <Link href={`/compare?c=${sel.iso3}`} className="mono-sm link-u text-sand hover:text-paper">Compare with… →</Link>
              </div>
            </div>
          ) : (
            <div>
              <p className="mono-sm text-signal">World explorer</p>
              <h2 className="mt-2 font-display text-[clamp(32px,2.6vw,44px)] leading-[1]">Select any country</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-sand">
                Every UN member state is here, plus the two UN observer states, Kosovo and Taiwan. Click a country on the globe, search above, or choose a
                region. Countries are shown with equal weight; shading by data availability shows where public figures exist.
              </p>
              <p className="mono-sm mt-6 text-steel">Annual figures · SIPRI &amp; IISS via the World Bank · not real-time</p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
