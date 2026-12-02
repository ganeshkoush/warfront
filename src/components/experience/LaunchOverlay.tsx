'use client';

/**
 * Cinematic chapter transitions. Every shape here is a fictional, decorative UI graphic that follows a fixed,
 * pre-authored animation path across the screen — there is no aiming, targeting, trajectory or impact logic.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useExperience, type Variant } from '@/lib/experience/Experience';
import { getGsap } from '@/lib/gsap';

type Phase = 'idle' | 'in' | 'waiting' | 'out';

// ---------- particles (smoke, dust, sparks) ----------
interface P { x: number; y: number; vx: number; vy: number; r: number; gr: number; life: number; max: number; c: string; a: number }
function particles(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const resize = () => {
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
  };
  resize();
  let list: P[] = [];
  let raf = 0;
  let emitter: (() => P[]) | null = null;
  const loop = () => {
    if (emitter) list.push(...emitter());
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    list = list.filter((p) => (p.life += 1) < p.max);
    for (const p of list) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.r += p.gr;
      ctx.globalAlpha = p.a * (1 - p.life / p.max);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    emit: (fn: (() => P[]) | null) => (emitter = fn),
    stop: () => cancelAnimationFrame(raf),
  };
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// ---------- decorative silhouettes (fictional, generic) ----------
const Rocket = () => (
  <svg viewBox="0 0 40 140" width="40" height="140" aria-hidden="true">
    <path d="M20 2 C30 16 32 30 32 44 L32 104 L8 104 L8 44 C8 30 10 16 20 2Z" fill="#e9e8e0" />
    <path d="M8 84 L0 112 L8 106Z M32 84 L40 112 L32 106Z" fill="#8b8e86" />
    <rect x="8" y="58" width="24" height="3" fill="#b83c32" />
    <rect x="14" y="104" width="12" height="6" fill="#56674a" />
    <g className="lo-flame">
      <path d="M13 110 Q20 160 27 110Z" fill="#f2b36b" />
      <path d="M16 110 Q20 140 24 110Z" fill="#fff4da" />
    </g>
  </svg>
);
const Aircraft = () => (
  <svg viewBox="0 0 220 80" width="220" height="80" aria-hidden="true">
    <path d="M10 40 L120 34 L150 6 L162 6 L148 34 L196 36 L214 40 L196 44 L148 46 L162 74 L150 74 L120 46 Z" fill="#0d110d" />
    <path d="M186 37 L204 40 L186 43Z" fill="#1f261d" />
  </svg>
);
const Vehicle = () => (
  <svg viewBox="0 0 300 120" width="300" height="120" aria-hidden="true">
    <path d="M18 70 L40 52 L262 52 L286 70 L270 92 L34 92 Z" fill="#141813" />
    <path d="M96 52 L112 26 L196 26 L214 52Z" fill="#191e17" />
    <rect x="196" y="34" width="96" height="6" fill="#191e17" />
    <rect x="30" y="88" width="240" height="22" rx="11" fill="#0c0f0b" />
    {[52, 86, 120, 154, 188, 222, 250].map((x) => (
      <circle key={x} cx={x} cy={99} r={8} fill="#232a20" />
    ))}
  </svg>
);
const Satellite = () => (
  <svg viewBox="0 0 120 50" width="120" height="50" aria-hidden="true">
    <rect x="0" y="16" width="42" height="18" fill="#56674a" stroke="#c9c0a9" strokeWidth="1" />
    <rect x="78" y="16" width="42" height="18" fill="#56674a" stroke="#c9c0a9" strokeWidth="1" />
    <path d="M14 16v18M28 16v18M92 16v18M106 16v18" stroke="#c9c0a9" strokeWidth=".6" />
    <rect x="46" y="12" width="28" height="26" fill="#e9e8e0" />
    <path d="M42 25h4M74 25h4" stroke="#c9c0a9" />
    <circle cx="60" cy="6" r="4" fill="none" stroke="#e9e8e0" />
  </svg>
);

function Scene({ variant }: { variant: Variant }) {
  switch (variant) {
    case 'rocket':
      return (
        <>
          <div className="lo-trail absolute bottom-0 left-1/2 w-[3px] -translate-x-1/2 bg-gradient-to-t from-transparent via-[#f2b36b] to-[#fff4da]" style={{ height: 0 }} />
          <div className="lo-actor absolute left-0 top-0"><Rocket /></div>
        </>
      );
    case 'flyby':
      return (
        <>
          <div className="lo-contrail absolute left-0 top-[42%] h-[2px] w-full origin-left bg-gradient-to-r from-transparent to-[#e9e8e0]/80" />
          <div className="lo-contrail absolute left-0 top-[calc(42%+10px)] h-px w-full origin-left bg-gradient-to-r from-transparent to-[#e9e8e0]/50" />
          <div className="lo-actor absolute left-0 top-0"><Aircraft /></div>
        </>
      );
    case 'wave':
      return (
        <>
          {['#1c2620', '#243026', '#111612'].map((c, i) => (
            <div key={c} className="lo-wave absolute inset-x-0 bottom-0 h-[130vh]" style={{ zIndex: i }}>
              <svg className="lo-wave-svg absolute left-0 top-0 h-[120px] w-[200%]" viewBox="0 0 1600 120" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 60 Q100 0 200 60 T400 60 T600 60 T800 60 T1000 60 T1200 60 T1400 60 T1600 60 V120 H0Z" fill={c} />
              </svg>
              <div className="absolute inset-x-0 bottom-0 top-[118px]" style={{ background: c }} />
            </div>
          ))}
        </>
      );
    case 'armour':
      return (
        <>
          <div className="lo-ground absolute inset-x-0 bottom-[14vh] h-px bg-[#c9c0a9]/30" />
          <div className="lo-actor absolute left-0 top-0"><Vehicle /></div>
          <div className="lo-dust absolute inset-0 bg-[#2b2a21] opacity-0" />
        </>
      );
    case 'orbit':
      return (
        <>
          <div className="lo-planet absolute left-1/2 top-[70vh] aspect-square w-[160vw] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_50%_0%,#2a3324,#0b0e0b_60%)] shadow-[0_-2px_60px_rgba(201,192,169,.25)]" />
          <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
            <ellipse className="lo-orbit" cx="50%" cy="58%" rx="42%" ry="16%" fill="none" stroke="#c9c0a9" strokeOpacity=".35" strokeDasharray="4 6" />
          </svg>
          <div className="lo-actor absolute left-0 top-0"><Satellite /></div>
        </>
      );
    case 'reel':
      return (
        <>
          {[0, 1].map((side) => (
            <div key={side} className={`lo-strip absolute top-0 h-[300vh] w-10 ${side ? 'right-[6vw]' : 'left-[6vw]'}`} style={{ backgroundImage: 'repeating-linear-gradient(#000 0 14px, #e9e8e0 14px 34px, #000 34px 48px)', backgroundSize: '10px 48px', backgroundRepeat: 'repeat-y', backgroundPosition: 'center', borderLeft: '6px solid #000', borderRight: '6px solid #000' }} />
          ))}
          <div className="lo-leader absolute left-1/2 top-1/2 grid h-[38vmin] w-[38vmin] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#e9e8e0]/60">
            <div className="absolute inset-0 border-t border-[#e9e8e0]/40" style={{ top: '50%' }} />
            <div className="absolute inset-0 border-l border-[#e9e8e0]/40" style={{ left: '50%' }} />
            <span className="lo-count font-display text-[22vmin] leading-none text-[#e9e8e0]">3</span>
          </div>
        </>
      );
    case 'map':
      return (
        <>
          <div className="lo-grid absolute inset-[-50%] opacity-0" style={{ backgroundImage: 'linear-gradient(#c9c0a9 1px, transparent 1px), linear-gradient(90deg, #c9c0a9 1px, transparent 1px)', backgroundSize: '80px 80px', opacity: 0 }} />
          {[0, 1, 2].map((i) => (
            <div key={i} className="lo-ring absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#c9c0a9]" />
          ))}
          <p className="lo-coords mono absolute left-1/2 top-[calc(50%+72px)] -translate-x-1/2 text-[#c9c0a9]">00°00′ N · 000°00′ E</p>
        </>
      );
  }
}

export function LaunchOverlay() {
  const { launch, endLaunch, settings, reducedMotion } = useExperience();
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const cinematicOn = settings.cinematic && !reducedMotion;
  // Phase is keyed to the launch request it belongs to, so a new request always starts at "in".
  const [ph, setPh] = useState<{ key: typeof launch; phase: Phase }>({ key: null, phase: 'idle' });
  const phase: Phase = !launch || !cinematicOn ? 'idle' : ph.key === launch ? ph.phase : 'in';
  const launchRef = useRef(launch);
  useEffect(() => {
    launchRef.current = launch;
  }, [launch]);
  const setPhase = useCallback((p: Phase) => setPh({ key: launchRef.current, phase: p }), []);
  const navigated = useRef(false);
  const target = useRef('');
  const tl = useRef<{ kill: () => void } | null>(null);
  const fx = useRef<ReturnType<typeof particles> | null>(null);

  const go = useCallback(() => {
    if (!launch || navigated.current) return;
    navigated.current = true;
    if (launch.href.startsWith('#')) {
      document.querySelector(launch.href)?.scrollIntoView({ behavior: 'auto', block: 'start' });
      history.replaceState(null, '', launch.href);
    } else {
      router.push(launch.href);
    }
  }, [launch, router]);

  const finish = useCallback(() => {
    tl.current?.kill();
    fx.current?.stop();
    fx.current = null;
    setPhase('idle');
    endLaunch();
  }, [endLaunch, setPhase]);

  const skip = useCallback(() => {
    go();
    finish();
  }, [go, finish]);

  // Start
  useEffect(() => {
    if (!launch) return;
    navigated.current = false;
    target.current = launch.href.startsWith('#') ? pathname : launch.href.split(/[?#]/)[0];
    if (!cinematicOn) {
      go();
      endLaunch();
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launch]);

  // Phase "in": play the variant's cover animation, then navigate.
  useEffect(() => {
    if (phase !== 'in' || !launch || !root.current) return;
    const { gsap } = getGsap();
    const el = root.current;
    const q = gsap.utils.selector(el);
    const W = innerWidth, H = innerHeight;
    const canvas = el.querySelector('canvas')!;
    fx.current = particles(canvas);
    const pos = { x: 0, y: 0, r: 0 };
    const actor = q('.lo-actor')[0] as HTMLElement | undefined;
    const place = (dx = 0, dy = 0) => actor && (actor.style.transform = `translate(${pos.x + dx}px, ${pos.y + dy}px) rotate(${pos.r}deg)`);
    skipRef.current?.focus({ preventScroll: true });

    const t = gsap.timeline({ onComplete: () => { go(); setPhase('waiting'); } });
    tl.current = t;
    t.fromTo(q('.lo-bg'), { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' }, 0);
    t.set(q('.lo-title'), { opacity: 0 }, 0);

    switch (launch.variant) {
      case 'rocket': {
        Object.assign(pos, { x: W / 2 - 20, y: H + 40, r: 0 });
        place();
        fx.current.emit(() =>
          pos.y < H + 20
            ? Array.from({ length: 3 }, () => ({ x: pos.x + 20 + rnd(-6, 6), y: pos.y + 140, vx: rnd(-1.6, 1.6), vy: rnd(0.4, 2.2), r: rnd(4, 9), gr: rnd(0.25, 0.6), life: 0, max: rnd(50, 90), c: '#8b8e86', a: 0.35 }))
                .concat([{ x: pos.x + 20, y: pos.y + 140, vx: rnd(-0.6, 0.6), vy: rnd(1, 3), r: rnd(1, 2.5), gr: -0.02, life: 0, max: 26, c: '#f2b36b', a: 0.9 }])
            : [],
        );
        t.to(pos, { y: -260, x: W / 2 - 20 + W * 0.04, r: 4, duration: 1.5, ease: 'power2.in', onUpdate: () => place(rnd(-0.8, 0.8)) }, 0.15);
        t.to(q('.lo-trail'), { height: H + 300, duration: 1.5, ease: 'power2.in' }, 0.15);
        t.fromTo(q('.lo-wipe'), { yPercent: 100 }, { yPercent: 0, duration: 0.7, ease: 'power3.inOut' }, 1.05);
        break;
      }
      case 'flyby': {
        Object.assign(pos, { x: -260, y: H * 0.42 - 40, r: -3 });
        place();
        t.to(pos, { x: W + 40, y: H * 0.38 - 40, duration: 1.2, ease: 'power1.inOut', onUpdate: () => place() }, 0.1);
        t.fromTo(q('.lo-contrail'), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power1.inOut', stagger: 0.04 }, 0.1);
        t.fromTo(q('.lo-wipe'), { clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)' }, { clipPath: 'polygon(0 0, 115% 0, 100% 100%, 0 100%)', duration: 0.8, ease: 'power3.inOut' }, 0.7);
        break;
      }
      case 'wave': {
        t.to(q('.lo-wave-svg'), { xPercent: -50, duration: 1.6, ease: 'none', repeat: 1 }, 0);
        t.fromTo(q('.lo-wave'), { yPercent: 100 }, { yPercent: 0, duration: 1.25, ease: 'power2.inOut', stagger: 0.16 }, 0.05);
        t.set(q('.lo-wipe'), { opacity: 1 }, 1.55);
        break;
      }
      case 'armour': {
        Object.assign(pos, { x: -340, y: H * 0.86 - 112, r: 0 });
        place();
        fx.current.emit(() =>
          Array.from({ length: 4 }, () => ({ x: pos.x + rnd(30, 260), y: pos.y + 108, vx: rnd(-3.5, -0.5), vy: rnd(-1.8, -0.2), r: rnd(6, 14), gr: rnd(0.4, 1.1), life: 0, max: rnd(60, 110), c: '#6b6450', a: 0.3 })),
        );
        t.to(pos, { x: W * 0.42, duration: 1.4, ease: 'power2.out', onUpdate: () => place(0, Math.sin(pos.x / 14) * 1.2) }, 0.1);
        t.to(q('.lo-dust'), { opacity: 1, duration: 0.7, ease: 'power1.in' }, 0.95);
        t.set(q('.lo-wipe'), { opacity: 1 }, 1.65);
        break;
      }
      case 'orbit': {
        const o = { a: Math.PI * 0.95 };
        const orbitPlace = () => {
          pos.x = W * 0.5 + Math.cos(o.a) * W * 0.42 - 60;
          pos.y = H * 0.58 + Math.sin(o.a) * H * 0.16 - 25;
          pos.r = Math.cos(o.a) * -12;
          place();
        };
        orbitPlace();
        t.fromTo(q('.lo-planet'), { y: H * 0.3 }, { y: 0, duration: 1.1, ease: 'power3.out' }, 0);
        t.to(o, { a: Math.PI * 2.05, duration: 1.4, ease: 'power1.inOut', onUpdate: orbitPlace }, 0.1);
        t.fromTo(q('.lo-wipe'), { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.75, ease: 'power3.in' }, 0.95);
        break;
      }
      case 'reel': {
        t.fromTo(q('.lo-strip'), { yPercent: -66 }, { yPercent: 0, duration: 1.6, ease: 'none' }, 0);
        const counter = q('.lo-count')[0] as HTMLElement;
        ['3', '2', '1'].forEach((n, i) => t.call(() => (counter.textContent = n), [], 0.15 + i * 0.38));
        t.fromTo(q('.lo-leader'), { opacity: 0.3 }, { opacity: 1, duration: 0.06, repeat: 18, yoyo: true, ease: 'steps(1)' }, 0.1);
        t.set(q('.lo-wipe'), { opacity: 1 }, 1.4);
        break;
      }
      case 'map': {
        t.fromTo(q('.lo-grid'), { scale: 0.4, opacity: 0, rotate: -6 }, { scale: 1.3, opacity: 0.12, rotate: 0, duration: 1.4, ease: 'power2.out' }, 0);
        t.fromTo(q('.lo-ring'), { scale: 0, opacity: 0.9 }, { scale: 14, opacity: 0, duration: 1.3, ease: 'power2.out', stagger: 0.22 }, 0.05);
        const coord = q('.lo-coords')[0] as HTMLElement;
        const c = { v: 0 };
        t.to(c, { v: 1, duration: 1.2, onUpdate: () => (coord.textContent = `${String(Math.floor(c.v * 48)).padStart(2, '0')}°${String(Math.floor(c.v * 3600) % 60).padStart(2, '0')}′ N · ${String(Math.floor(c.v * 112)).padStart(3, '0')}°${String(Math.floor(c.v * 2100) % 60).padStart(2, '0')}′ E`) }, 0.1);
        t.fromTo(q('.lo-wipe'), { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.7, ease: 'power3.in' }, 1.0);
        break;
      }
    }
    t.fromTo(q('.lo-title'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '-=0.2');
    t.call(() => fx.current?.emit(null));
  }, [phase, launch, go, setPhase]);

  // Phase "waiting": once the destination route is showing, reveal it.
  useEffect(() => {
    if (phase !== 'waiting') return;
    const ready = launch?.href.startsWith('#') || pathname === target.current;
    const fallback = window.setTimeout(() => setPhase('out'), 2500);
    if (ready) {
      window.clearTimeout(fallback);
      if (!launch?.href.includes('#')) window.scrollTo(0, 0);
      requestAnimationFrame(() => setPhase('out'));
    }
    return () => window.clearTimeout(fallback);
  }, [phase, pathname, launch, setPhase]);

  useEffect(() => {
    if (phase !== 'out' || !root.current) return;
    const { gsap } = getGsap();
    const q = gsap.utils.selector(root.current);
    fx.current?.stop();
    const t = gsap.timeline({ onComplete: finish });
    tl.current = t;
    t.to(q('.lo-bar'), { scaleX: 1, duration: 0.35, ease: 'power2.out' }, 0);
    t.to(q('.lo-scene, .lo-bg'), { opacity: 0, duration: 0.2 }, 0);
    t.to(q('.lo-title'), { y: -30, opacity: 0, duration: 0.45, ease: 'power2.in' }, 0.45);
    t.to(root.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.75, ease: 'power3.inOut' }, 0.55);
  }, [phase, finish]);

  useEffect(() => {
    if (phase === 'idle') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, skip]);

  if (phase === 'idle' || !launch) return null;

  return (
    <div ref={root} className="fixed inset-0 z-[95] overflow-hidden" style={{ clipPath: 'inset(0 0 0 0)' }} role="dialog" aria-modal="true" aria-label={`Opening ${launch.title}`}>
      <div className="lo-bg absolute inset-0 bg-[#080b09]/90" />
      <div className="lo-scene absolute inset-0">
        <Scene variant={launch.variant} />
        <canvas className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>
      <div className="lo-wipe absolute inset-0 bg-[#111612]" style={launch.variant === 'wave' || launch.variant === 'armour' || launch.variant === 'reel' ? { opacity: 0 } : undefined}>
        <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
      </div>
      <div className="lo-title pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center opacity-0">
        {launch.kicker && <p className="mono text-signal">{launch.kicker}</p>}
        <p className="display mt-4 text-[clamp(48px,9vw,160px)] text-paper">{launch.title}</p>
        <span className="mt-8 block h-px w-40 bg-[var(--line)]">
          <span className="lo-bar block h-full w-full origin-left scale-x-[.15] bg-signal" />
        </span>
      </div>
      <button ref={skipRef} type="button" onClick={skip} className="mono-sm absolute bottom-6 right-6 z-10 border border-[var(--line)] bg-ink-0/60 px-4 py-2.5 text-sand hover:text-paper">
        Skip <span className="text-steel">· Esc</span>
      </button>
      <p className="sr-only" aria-live="assertive">Opening {launch.title}</p>
    </div>
  );
}
