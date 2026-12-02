'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Plate, Credit } from '@/components/ui/Plate';
import { getGsap, prefersReducedMotion } from '@/lib/gsap';
import { useMotion } from '@/lib/motion/hooks';
import { finePointer } from '@/lib/motion/interactions';
import { HeroHaze, type HazePlate } from './HeroHaze';

const CHAPTERS = [
  { href: '#eras', n: '01', label: 'History' },
  { href: '#air', n: '02', label: 'Air' },
  { href: '#naval', n: '03', label: 'Naval' },
  { href: '#land', n: '04', label: 'Land' },
  { href: '#systems', n: '05', label: 'Technology' },
  { href: '#global', n: '06', label: 'The world' },
  { href: '/countries', n: '07', label: 'Globe' },
];

/** The opening plate cycles through aircraft and ships from different countries. */
const PLATES = [
  {
    id: 'hero-f22',
    alt: 'An F-22 Raptor taking off at night in full afterburner',
    label: 'Plate 001 — F-22 Raptor, United States',
  },
  {
    id: 'tejas',
    alt: 'An Indian Air Force HAL Tejas in flight',
    label: 'Plate 002 — HAL Tejas, India',
  },
  {
    id: 'gripen',
    alt: 'A Saab JAS 39 Gripen at an air show',
    label: 'Plate 003 — Saab Gripen, Sweden',
  },
  {
    id: 'type055',
    alt: 'The Chinese Type 055 destroyer Nanchang at sea',
    label: 'Plate 004 — Type 055 destroyer, China',
  },
  {
    id: 'c390',
    alt: 'An Embraer C-390 at the Paris Air Show',
    label: 'Plate 005 — Embraer C-390, Brazil',
  },
];

/** Same plates for the WebGL haze layer, with the CSS object-position of each <img>. */
const HAZE: HazePlate[] = PLATES.map((p) => (p.id === 'hero-f22' ? { id: p.id, pos: [0.7, 0.7], posLg: [0.5, 0.7] } : { id: p.id, pos: [0.5, 0.5] }));

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const [plate, setPlate] = useState(0);
  const { full, quality } = useMotion();
  // Start the WebGL haze only once the browser is idle, so it never competes with loading.
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(() => setIdle(true), { timeout: 3000 });
    return () => cancel(id);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const t = window.setInterval(() => !document.hidden && setPlate((p) => (p + 1) % PLATES.length), 7000);
    return () => window.clearInterval(t);
  }, []);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap } = getGsap();
    const reduce = prefersReducedMotion();
    let removeMove = () => {};
    const ctx = gsap.context(() => {
      if (reduce) {
        gsap.set('[data-hero-line], [data-hero-fade], [data-bar]', {
          clearProps: 'all',
        });
        gsap.set('[data-bar]', { scaleY: 0 });
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.fromTo('[data-hero-img]', { scale: 1.18, opacity: 0 }, { scale: 1.06, opacity: 1, duration: 2.6, ease: 'power2.out' })
        .to('[data-bar]', { scaleY: 0, duration: 1.6, ease: 'expo.inOut' }, 0.15)
        // The four headline lines rise out of their masks one after another; each full stop
        // pops in as its line lands.
        .fromTo(
          '[data-hero-line]',
          { yPercent: 115, clipPath: 'inset(0% 0% 100% 0%)' },
          {
            yPercent: 0,
            clipPath: 'inset(0% 0% -20% 0%)',
            duration: 1.3,
            stagger: 0.32,
          },
          0.6,
        )
        .fromTo('[data-hero-dot]', { scale: 0, transformOrigin: '50% 80%' }, { scale: 1, duration: 0.5, ease: 'back.out(3)', stagger: 0.32 }, 1.35)
        .fromTo('[data-hero-fade]', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.08 }, 1.9);

      // Scroll: slow push-in on the photograph, headline drifts up and dims.
      gsap.to('[data-hero-img]', {
        scale: 1.2,
        yPercent: 8,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      gsap.to('[data-hero-copy]', {
        yPercent: -18,
        opacity: 0.1,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      gsap.to('[data-hero-drift]', {
        xPercent: -1.2,
        yPercent: 0.8,
        duration: 18,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });
      gsap.to('[data-hero-shade]', {
        opacity: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      // Layered parallax: the photograph and the copy shift in opposite directions with the
      // pointer (fine pointers only), and the photograph drifts slowly on its own.
      if (finePointer()) {
        const px = gsap.quickTo('[data-hero-parallax]', 'x', {
          duration: 1.2,
          ease: 'power3.out',
        });
        const py = gsap.quickTo('[data-hero-parallax]', 'y', {
          duration: 1.2,
          ease: 'power3.out',
        });
        const cx = gsap.quickTo('[data-hero-copy-inner]', 'x', {
          duration: 1.4,
          ease: 'power3.out',
        });
        const cy = gsap.quickTo('[data-hero-copy-inner]', 'y', {
          duration: 1.4,
          ease: 'power3.out',
        });
        const onMove = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          px(nx * -22);
          py(ny * -14);
          cx(nx * 8);
          cy(ny * 5);
        };
        el.addEventListener('pointermove', onMove);
        removeMove = () => el.removeEventListener('pointermove', onMove);
      }
    }, el);
    return () => {
      removeMove();
      ctx.revert();
    };
  }, []);

  return (
    <section ref={root} className="relative h-[100svh] min-h-[640px] overflow-hidden bg-ink-0" aria-label="Introduction">
      <div className="absolute inset-0 lg:left-[24%] lg:right-[-8%]" data-hero-img>
        {/* Layers: data-hero-parallax follows the pointer, data-hero-drift moves on its own. */}
        <div data-hero-parallax className="absolute inset-[-3%]">
          <div data-hero-drift className="absolute inset-0">
            {PLATES.map((p, i) => (
              <Plate
                key={p.id}
                id={p.id}
                alt={i === plate ? p.alt : ''}
                priority={i === 0}
                sizes="100vw"
                className={`!absolute inset-0 h-full w-full !bg-ink-0 transition-opacity duration-[1800ms] ${i === plate ? 'opacity-100' : 'opacity-0'}`}
                imgClassName={i === 0 ? 'object-[70%_70%] lg:object-[50%_70%]' : 'object-center'}
              />
            ))}
            {/* Heat haze + atmosphere (WebGL), only with Motion = full and Quality = high. */}
            {full && quality === 'high' && idle && <HeroHaze plates={HAZE} index={plate} />}
          </div>
        </div>
      </div>
      {/* Atmosphere: vignette, top fade for nav, bottom fade into next section */}
      <div className="pointer-events-none absolute inset-y-0 left-[24%] hidden w-[22%] bg-gradient-to-r from-ink-0 to-transparent lg:block" />
      {/* Reading shade behind the headline, so the type stays crisp over any photograph */}
      <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[72%] bg-gradient-to-r from-ink-0/85 via-ink-0/35 to-transparent lg:block" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_70%,transparent_30%,rgba(9,11,9,.75)_80%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink-0/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink-0 via-ink-0/60 to-transparent" />
      <div data-hero-shade className="pointer-events-none absolute inset-0 bg-ink-0 opacity-0" />
      <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />

      {/* Letterbox bars that open on load */}
      <div data-bar className="absolute inset-x-0 top-0 z-10 h-1/2 origin-top bg-ink-0" />
      <div data-bar className="absolute inset-x-0 bottom-0 z-10 h-1/2 origin-bottom bg-ink-0" />

      <div data-hero-copy className="relative z-[5] h-full">
        <div data-hero-copy-inner className="wrap flex h-full flex-col justify-end pb-[clamp(28px,6vh,72px)] pt-[calc(var(--nav-h)+24px)]">
          <div className="mb-auto flex items-start justify-between gap-6 pt-6">
            <p data-hero-fade className="mono text-sand">
              Vol. 02 <span className="text-steel">/</span> 197 countries
            </p>
            <p data-hero-fade className="mono hidden text-right text-sand md:block">
              Explore the world.
              <br />
              Discover its history.
              <br />
              Understand its technology.
            </p>
          </div>

          <div className="grid items-end gap-10 lg:grid-cols-12">
            <h1 className="display text-[clamp(48px,8.2vw,164px)] text-paper lg:col-span-8">
              <span className="sr-only">WARFRONT — </span>
              <span className="mask-line">
                <span data-hero-line className="block">
                  The world
                  <span data-hero-dot className="inline-block text-signal">
                    .
                  </span>
                </span>
              </span>
              <span className="mask-line">
                <span data-hero-line className="block">
                  <span className="display-italic text-sand">The</span> technology
                  <span data-hero-dot className="inline-block text-signal">
                    .
                  </span>
                </span>
              </span>
              <span className="mask-line">
                <span data-hero-line className="block">
                  <span className="display-italic text-sand">The</span> history
                  <span data-hero-dot className="inline-block text-signal">
                    .
                  </span>
                </span>
              </span>
              <span className="mask-line">
                <span data-hero-line className="block">
                  <span className="display-italic text-sand">The</span> power
                  <span data-hero-dot className="inline-block text-signal">
                    .
                  </span>
                </span>
              </span>
            </h1>

            <div className="lg:col-span-4 lg:mb-4 lg:max-w-[380px] lg:justify-self-end lg:border-l lg:border-signal/40 lg:bg-ink-0/60 lg:px-5 lg:py-4 lg:backdrop-blur-[3px]">
              <p data-hero-fade className="lede max-w-sm text-paper/90">
                An interactive atlas of the world’s armed forces, military technology and military history — every continent, every figure sourced.
              </p>
              <div data-hero-fade className="mt-7 flex flex-wrap items-center gap-5">
                <Link href="/countries" className="btn whitespace-nowrap text-paper" data-cursor="launch" data-cursor-label="Globe">
                  Open the globe <span aria-hidden="true">→</span>
                </Link>
                <Link href="#intro" className="mono-sm link-u text-sand hover:text-paper">
                  Begin the story ↓
                </Link>
              </div>
            </div>
          </div>

          <div data-hero-fade className="mt-10 grid gap-6 border-t border-[var(--line)] pt-5 md:grid-cols-12">
            <nav aria-label="Chapters" className="md:col-span-9">
              <ol className="flex flex-wrap gap-x-5 gap-y-2 xl:flex-nowrap">
                {CHAPTERS.map((c) => (
                  <li key={c.href}>
                    <a href={c.href} className="mono-sm group inline-flex gap-2 text-sand transition-colors hover:text-paper">
                      <span className="text-steel group-hover:text-signal">{c.n}</span>
                      {c.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <Credit
              key={PLATES[plate].id}
              id={PLATES[plate].id}
              label={PLATES[plate].label}
              className="line-clamp-2 animate-[fadein_.8s_ease] md:col-span-3 md:text-right"
            />
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-0 right-[var(--gutter)] z-[6] hidden h-24 w-px overflow-hidden bg-paper/15 lg:block" aria-hidden="true">
        <span className="absolute left-0 top-0 h-8 w-px animate-[scrollcue_2.2s_cubic-bezier(.6,0,.2,1)_infinite] bg-signal" />
      </div>
      <noscript>
        <style>{`[data-bar]{display:none}`}</style>
      </noscript>
      <style>{`@keyframes scrollcue{0%{transform:translateY(-100%)}100%{transform:translateY(300%)}}`}</style>
    </section>
  );
}
