'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Plate, Credit } from '@/components/ui/Plate';
import { getGsap, prefersReducedMotion } from '@/lib/gsap';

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
  { id: 'hero-f22', alt: 'An F-22 Raptor taking off at night in full afterburner', label: 'Plate 001 — F-22 Raptor, United States' },
  { id: 'tejas', alt: 'An Indian Air Force HAL Tejas in flight', label: 'Plate 002 — HAL Tejas, India' },
  { id: 'gripen', alt: 'A Saab JAS 39 Gripen at an air show', label: 'Plate 003 — Saab Gripen, Sweden' },
  { id: 'type055', alt: 'The Chinese Type 055 destroyer Nanchang at sea', label: 'Plate 004 — Type 055 destroyer, China' },
  { id: 'c390', alt: 'An Embraer C-390 at the Paris Air Show', label: 'Plate 005 — Embraer C-390, Brazil' },
];

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const [plate, setPlate] = useState(0);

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
    const ctx = gsap.context(() => {
      if (reduce) {
        gsap.set('[data-hero-line], [data-hero-fade], [data-bar]', { clearProps: 'all' });
        gsap.set('[data-bar]', { scaleY: 0 });
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.fromTo('[data-hero-img]', { scale: 1.18, opacity: 0 }, { scale: 1.06, opacity: 1, duration: 2.6, ease: 'power2.out' })
        .to('[data-bar]', { scaleY: 0, duration: 1.6, ease: 'expo.inOut' }, 0.15)
        .fromTo('[data-hero-line]', { yPercent: 110 }, { yPercent: 0, duration: 1.4, stagger: 0.12 }, 0.7)
        .fromTo('[data-hero-fade]', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.08 }, 1.2);

      // Scroll: slow push-in on the photograph, headline drifts up and dims.
      gsap.to('[data-hero-img]', {
        scale: 1.2,
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.to('[data-hero-copy]', {
        yPercent: -18,
        opacity: 0.1,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.to('[data-hero-shade]', {
        opacity: 1,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-[100svh] min-h-[640px] overflow-hidden bg-ink-0" aria-label="Introduction">
      <div className="absolute inset-0 lg:left-[24%] lg:right-[-8%]" data-hero-img>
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
      </div>
      {/* Atmosphere: vignette, top fade for nav, bottom fade into next section */}
      <div className="pointer-events-none absolute inset-y-0 left-[24%] hidden w-[22%] bg-gradient-to-r from-ink-0 to-transparent lg:block" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_70%,transparent_30%,rgba(9,11,9,.75)_80%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink-0/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink-0 via-ink-0/60 to-transparent" />
      <div data-hero-shade className="pointer-events-none absolute inset-0 bg-ink-0 opacity-0" />
      <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />

      {/* Letterbox bars that open on load */}
      <div data-bar className="absolute inset-x-0 top-0 z-10 h-1/2 origin-top bg-ink-0" />
      <div data-bar className="absolute inset-x-0 bottom-0 z-10 h-1/2 origin-bottom bg-ink-0" />

      <div data-hero-copy className="wrap relative z-[5] flex h-full flex-col justify-end pb-[clamp(28px,6vh,72px)] pt-[calc(var(--nav-h)+24px)]">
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
          <h1 className="display text-[clamp(48px,8.6vw,164px)] text-paper lg:col-span-9">
            <span className="sr-only">WARFRONT — </span>
            <span className="mask-line"><span data-hero-line className="block">The world<span className="text-signal">.</span></span></span>
            <span className="mask-line"><span data-hero-line className="block"><span className="display-italic text-sand">The</span> technology<span className="text-signal">.</span></span></span>
            <span className="mask-line"><span data-hero-line className="block"><span className="display-italic text-sand">The</span> history<span className="text-signal">.</span></span></span>
            <span className="mask-line"><span data-hero-line className="block"><span className="display-italic text-sand">The</span> power<span className="text-signal">.</span></span></span>
          </h1>

          <div className="lg:col-span-3 lg:pb-4">
            <p data-hero-fade className="lede max-w-sm text-paper/90">
              An interactive atlas of the world’s armed forces, military technology and military history — every continent, every figure sourced.
            </p>
            <div data-hero-fade className="mt-7 flex flex-wrap items-center gap-5">
              <Link href="/countries" className="btn text-paper" data-cursor="launch" data-cursor-label="Globe">Open the globe <span aria-hidden="true">→</span></Link>
              <Link href="#intro" className="mono-sm link-u text-sand hover:text-paper">Begin the story ↓</Link>
            </div>
          </div>
        </div>

        <div data-hero-fade className="mt-10 grid gap-6 border-t border-[var(--line)] pt-5 md:grid-cols-12">
          <nav aria-label="Chapters" className="md:col-span-8">
            <ol className="flex flex-wrap gap-x-6 gap-y-2">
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
          <Credit key={PLATES[plate].id} id={PLATES[plate].id} label={PLATES[plate].label} className="line-clamp-2 animate-[fadein_.8s_ease] md:col-span-4 md:line-clamp-none md:text-right" />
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
