'use client';

import { useEffect, useRef } from 'react';
import { Plate } from './Plate';
import { getGsap, motionLevel } from '@/lib/gsap';
import { finePointer } from '@/lib/motion/interactions';

/**
 * A 2.5D hero plate. The photograph is a single flat image; depth comes from moving it against the
 * page: a slow push-in as you scroll, a gentle idle drift and a small counter-move with the pointer.
 * With `bank`, it also rolls a degree or two, like an aircraft settling into a turn.
 * Full motion only; reduced/off leave the plate still.
 */
export function DriftPlate({ id, alt, bank = false, className }: { id: string; alt: string; bank?: boolean; className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || motionLevel() !== 'full') return;
    const { gsap } = getGsap();
    let removeMove = () => {};
    const ctx = gsap.context(() => {
      const img = el.querySelector<HTMLElement>('[data-drift-img]');
      const idle = el.querySelector<HTMLElement>('[data-drift-idle]');
      const tilt = el.querySelector<HTMLElement>('[data-drift-tilt]');
      if (!img || !idle || !tilt) return;

      gsap.fromTo(img, { scale: 1.16, opacity: 0.4 }, { scale: 1.08, opacity: 1, duration: 2.2, ease: 'power2.out' });
      gsap.to(img, {
        scale: 1.22,
        yPercent: 9,
        rotation: bank ? -2.2 : 0,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.to(idle, {
        xPercent: -1.4,
        yPercent: 0.9,
        rotation: bank ? 0.7 : 0,
        duration: 9,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });

      if (finePointer()) {
        const x = gsap.quickTo(tilt, 'x', { duration: 1.2, ease: 'power3.out' });
        const y = gsap.quickTo(tilt, 'y', { duration: 1.2, ease: 'power3.out' });
        const r = gsap.quickTo(tilt, 'rotation', { duration: 1.6, ease: 'power3.out' });
        const onMove = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          x(nx * -26);
          y(ny * -16);
          if (bank) r(nx * 1.6);
        };
        el.addEventListener('pointermove', onMove);
        removeMove = () => el.removeEventListener('pointermove', onMove);
      }
    }, el);
    return () => {
      removeMove();
      ctx.revert();
    };
  }, [bank]);

  return (
    <div ref={root} className={className}>
      {/* Three nested layers so the scroll, idle and pointer transforms never overwrite each other. */}
      <div data-drift-tilt className="absolute -inset-[4%] will-change-transform">
        <div data-drift-idle className="h-full w-full will-change-transform">
          <div data-drift-img className="h-full w-full will-change-transform">
            <Plate id={id} alt={alt} priority sizes="100vw" className="h-full w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
