'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useExperience, type Variant } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';

const VARIANT_LABEL: Record<Variant, string> = {
  rocket: 'Launch sequence',
  flyby: 'Flyby',
  wave: 'Tide',
  armour: 'Advance',
  orbit: 'Orbit',
  reel: 'Reel change',
  map: 'Expand map',
};

/**
 * "Ready to explore the next frontier?" — a chapter hand-off. The control is a real link, so it works without
 * JavaScript and when transitions are disabled; with JS it plays the chapter's transition first.
 */
export function ChapterLaunch({
  href,
  variant,
  index,
  title,
  teaser,
  prompt = 'Ready to explore the next frontier?',
  tone = 'dark',
  compact = false,
}: {
  href: string;
  variant: Variant;
  index: string;
  title: string;
  teaser: string;
  prompt?: string;
  tone?: 'dark' | 'paper';
  compact?: boolean;
}) {
  const { startLaunch, play, settings, reducedMotion } = useExperience();
  const [charging, setCharging] = useState(false);
  const timer = useRef<number>(0);

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (charging) return;
    play('tick');
    const instant = !settings.cinematic || reducedMotion;
    setCharging(true);
    timer.current = window.setTimeout(
      () => {
        setCharging(false);
        startLaunch({ href, variant, title, kicker: `Chapter ${index}` });
      },
      instant ? 0 : 420,
    );
  };

  const paper = tone === 'paper';
  return (
    <section className={cls('relative overflow-hidden', compact ? 'border-y border-[var(--line)] py-[clamp(48px,6vw,88px)]' : 'py-[clamp(72px,10vw,140px)]', paper ? 'paper' : 'bg-ink-0')} aria-label={`Next chapter: ${title}`}>
      <div className="wrap relative grid items-center gap-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className={cls('mono', paper ? 'text-[#5b5f57]' : 'text-steel')}>{prompt}</p>
          <p className="mono-sm mt-8 text-signal" data-scramble>{`Next · Chapter ${index}`}</p>
          <h2 className={cls('display mt-3', compact ? 'text-[clamp(44px,6vw,104px)]' : 'text-[clamp(52px,8vw,140px)]')}>{title}</h2>
          <p className={cls('mt-5 max-w-lg text-[16px] leading-relaxed', paper ? 'text-[#3e423b]' : 'text-sand')}>{teaser}</p>
        </div>
        <div className="flex justify-start md:col-span-4 md:col-start-9 md:justify-end">
          <Link
            href={href}
            onClick={onClick}
            data-cursor="launch"
            data-cursor-label="Launch"
            data-magnetic="0.18"
            className={cls('launch-btn group relative grid aspect-square place-items-center rounded-full', compact ? 'w-[min(200px,52vw)]' : 'w-[min(260px,62vw)]', charging && 'is-charging', paper ? 'text-ink-1' : 'text-paper')}
            aria-label={`Open chapter ${index}: ${title}`}
          >
            {/* Radar sweep: a rotating conic wedge between the outer ring and the core. */}
            <span className="launch-sweep pointer-events-none absolute inset-[6%] rounded-full" aria-hidden="true" />
            <span className="launch-ping pointer-events-none absolute inset-[23%] rounded-full border border-signal" aria-hidden="true" />
            <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <circle cx="100" cy="100" r="98" fill="none" stroke="currentColor" strokeOpacity=".22" />
              <circle cx="100" cy="100" r="66" fill="none" stroke="currentColor" strokeOpacity=".12" />
              <circle className="launch-ring" cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeOpacity=".5" strokeDasharray="2 10" />
              <circle className="launch-charge" cx="100" cy="100" r="98" fill="none" stroke="var(--signal)" strokeWidth="2" pathLength="1" strokeDasharray="1" strokeDashoffset="1" transform="rotate(-90 100 100)" />
              {[0, 90, 180, 270].map((a) => (
                <line key={a} x1="100" y1="6" x2="100" y2="18" stroke="currentColor" strokeOpacity=".6" transform={`rotate(${a} 100 100)`} />
              ))}
            </svg>
            <span className="launch-core relative grid h-[54%] w-[54%] place-items-center rounded-full bg-signal text-ink-0 transition-transform duration-500 group-hover:scale-[1.06]">
              <span className="text-center">
                <span className="mono block text-[12px]">Launch</span>
                <span className="mono-sm mt-1 block opacity-70">{VARIANT_LABEL[variant]}</span>
              </span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
