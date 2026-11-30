'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { useExperience, type MotionPref, type QualityPref } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';

type BoolKey = 'sound' | 'ambient' | 'cinematic' | 'cursor';
const ROWS: { k: BoolKey; label: string; hint: string }[] = [
  { k: 'sound', label: 'Sound effects', hint: 'Off by default' },
  { k: 'ambient', label: 'Ambient soundscape', hint: 'Needs sound on' },
  { k: 'cinematic', label: 'Cinematic transitions', hint: 'Off when your system reduces motion' },
  { k: 'cursor', label: 'Custom cursor', hint: 'Mouse and trackpad only' },
];

function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cls('relative h-5 w-9 shrink-0 border transition-colors duration-300 disabled:opacity-40', on ? 'border-signal bg-signal/25' : 'border-[var(--line)]')}
    >
      <span className={cls('absolute top-[3px] h-3 w-3 transition-all duration-300', on ? 'left-[19px] bg-signal' : 'left-[3px] bg-steel')} />
    </button>
  );
}

/** A row of mutually exclusive options; each is a toggle button, so Tab and Enter work as usual. */
function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="mt-2 grid border border-[var(--line)]" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className={cls('mono-sm py-1.5 transition-colors', value === o.v ? 'bg-signal text-ink-0' : 'text-sand hover:text-paper')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const MOTION_OPTS: { v: MotionPref; label: string }[] = [
  { v: 'full', label: 'Full' },
  { v: 'reduced', label: 'Reduced' },
  { v: 'off', label: 'Off' },
];
const QUALITY_OPTS: { v: QualityPref; label: string }[] = [
  { v: 'auto', label: 'Auto' },
  { v: 'high', label: 'High' },
  { v: 'low', label: 'Low' },
];

/** Mute control (always visible) + a settings panel for motion, quality, sound, transitions and the cursor. */
export function SettingsMenu() {
  const { settings, setSetting, reducedMotion, motion, quality, progress } = useExperience();
  const osCapped = settings.motion === 'full' && motion !== 'full';
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !panel.current?.parentElement?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const discovered = progress.countries.length + progress.tech.length + progress.eras.length;

  return (
    <div className="relative flex items-center gap-1">
      <button
        type="button"
        onClick={() => setSetting('sound', !settings.sound)}
        className="grid h-9 w-9 place-items-center text-sand hover:text-paper"
        aria-pressed={settings.sound}
        aria-label={settings.sound ? 'Mute sound' : 'Turn sound on'}
        title={settings.sound ? 'Sound on — click to mute' : 'Sound off — click to turn on'}
      >
        <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
          <path d="M1 5h3l4-3.5v11L4 9H1z" fill="none" stroke="currentColor" strokeWidth="1.2" />
          {settings.sound ? (
            <g fill="none" stroke="var(--signal)" strokeWidth="1.2">
              <path d="M11 4.5q1.6 2.5 0 5" />
              <path d="M13.5 2.5q3.4 4.5 0 9" />
            </g>
          ) : (
            <path d="M11.5 4.5l5 5M16.5 4.5l-5 5" stroke="currentColor" strokeWidth="1.2" />
          )}
        </svg>
      </button>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="grid h-9 w-9 place-items-center text-sand hover:text-paper"
        aria-label="Experience settings"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" />
          <circle cx="8" cy="8" r="1.6" fill="currentColor" />
          <path d="M8 0v3M8 13v3M0 8h3M13 8h3" stroke="currentColor" />
        </svg>
      </button>
      {open && (
        <div ref={panel} id={id} data-lenis-prevent className="absolute right-0 top-[calc(100%+12px)] max-h-[calc(100vh-90px)] w-[300px] overflow-y-auto border border-[var(--line)] bg-ink-1/97 p-5 shadow-[0_30px_80px_rgba(0,0,0,.6)] backdrop-blur">
          <p className="mono-sm text-steel">Experience settings</p>
          <div className="mt-4">
            <span className="block text-[14px] text-paper">Motion</span>
            <span className="mono-sm text-steel">{osCapped ? 'Your system asks for reduced motion' : 'Full adds smooth scroll, pinned scenes and parallax'}</span>
            <Segmented label="Motion" value={settings.motion} options={MOTION_OPTS} onChange={(v) => setSetting('motion', v)} />
          </div>
          <div className="mt-4">
            <span className="block text-[14px] text-paper">Quality</span>
            <span className="mono-sm text-steel">{settings.quality === 'auto' ? `Auto picked ${quality} for this device` : 'For 3D and canvas scenes'}</span>
            <Segmented label="Quality" value={settings.quality} options={QUALITY_OPTS} onChange={(v) => setSetting('quality', v)} />
          </div>
          <ul className="mt-5 space-y-4 border-t border-[var(--line)] pt-4">
            {ROWS.map((r) => (
              <li key={r.k} className="flex items-center justify-between gap-4">
                <span>
                  <span className="block text-[14px] text-paper">{r.label}</span>
                  <span className="mono-sm text-steel">{r.k === 'cinematic' && reducedMotion ? 'Needs motion set to Full' : r.hint}</span>
                </span>
                <Toggle on={settings[r.k]} onChange={(v) => setSetting(r.k, v)} label={r.label} disabled={(r.k === 'ambient' && !settings.sound) || (r.k === 'cinematic' && reducedMotion)} />
              </li>
            ))}
          </ul>
          <Link href="/field-log" onClick={() => setOpen(false)} className="mono-sm mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4 text-sand hover:text-paper">
            Field log · {discovered} discoveries <span aria-hidden="true">→</span>
          </Link>
          <p className="mono-sm mt-3 leading-relaxed text-steel">Saved in this browser only.</p>
        </div>
      )}
    </div>
  );
}
