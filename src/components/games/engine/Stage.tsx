'use client';

import { cls } from '@/lib/format';

/**
 * The canvas frame every arcade simulation uses: a fixed logical resolution scaled to the column
 * width, a start / pause card over it, and touch controls below it on coarse pointers.
 */
export function Stage({
  canvas,
  w,
  h,
  label,
  overlay,
  touch,
  className,
  onPointer,
}: {
  canvas: React.RefObject<HTMLCanvasElement | null>;
  w: number;
  h: number;
  /** text alternative describing what the canvas shows; the HUD outside it carries the numbers */
  label: string;
  overlay?: React.ReactNode;
  touch?: React.ReactNode;
  className?: string;
  /** pointer events in logical canvas coordinates */
  onPointer?: (type: 'down' | 'move' | 'up', x: number, y: number) => void;
}) {
  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h] as const;
  };
  return (
    <div className={cls('select-none', className)}>
      <div className="relative overflow-hidden border border-[var(--line)] bg-ink-1" style={{ aspectRatio: `${w} / ${h}` }}>
        <canvas
          ref={canvas}
          role="img"
          aria-label={label}
          className="absolute inset-0 block h-full w-full touch-none"
          style={{ width: '100%', height: '100%' }}
          onPointerDown={onPointer && ((e) => (e.currentTarget.setPointerCapture(e.pointerId), onPointer('down', ...at(e))))}
          onPointerMove={onPointer && ((e) => onPointer('move', ...at(e)))}
          onPointerUp={onPointer && ((e) => onPointer('up', ...at(e)))}
        />
        {overlay && <div className="absolute inset-0 grid place-items-center bg-ink-0/70 p-4 backdrop-blur-[2px]">{overlay}</div>}
      </div>
      {touch && <div className="mt-3 [@media(pointer:fine)]:hidden">{touch}</div>}
    </div>
  );
}

/** Start / pause / briefing card shown over the canvas. */
export function Card({ kicker, title, children, action, onAction, secondary }: { kicker: string; title: string; children?: React.ReactNode; action: string; onAction: () => void; secondary?: React.ReactNode }) {
  return (
    <div className="max-w-md border border-[var(--line)] bg-ink-0/95 p-5 text-paper shadow-2xl">
      <p className="mono-sm text-signal">{kicker}</p>
      <p className="mt-1 font-display text-[clamp(26px,3vw,38px)] leading-none">{title}</p>
      {children && <div className="mt-3 space-y-2 text-[14px] leading-relaxed text-sand">{children}</div>}
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" onClick={onAction} autoFocus className="btn text-paper">
          {action}
        </button>
        {secondary}
      </div>
    </div>
  );
}

/** A hold-to-press touch button that feeds the same key set as the keyboard. */
export function HoldButton({ code, keys, label, className }: { code: string; keys: React.RefObject<Set<string>>; label: React.ReactNode; className?: string }) {
  const on = () => keys.current.add(code);
  const off = () => keys.current.delete(code);
  return (
    <button
      type="button"
      aria-label={typeof label === 'string' ? label : undefined}
      className={cls('mono-sm grid h-14 min-w-14 touch-none place-items-center border border-[var(--line)] bg-ink-1 px-3 text-paper active:bg-ink-2', className)}
      onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), on())}
      onPointerUp={off}
      onPointerCancel={off}
      onPointerLeave={off}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
}

/** Four-way pad for touch screens. */
export function DPad({ keys }: { keys: React.RefObject<Set<string>> }) {
  return (
    <div className="grid w-fit grid-cols-3 gap-1">
      <span />
      <HoldButton code="ArrowUp" keys={keys} label="▲" />
      <span />
      <HoldButton code="ArrowLeft" keys={keys} label="◀" />
      <HoldButton code="ArrowDown" keys={keys} label="▼" />
      <HoldButton code="ArrowRight" keys={keys} label="▶" />
    </div>
  );
}

/** HUD readout cell. */
export function Gauge({ label, value, warn }: { label: string; value: React.ReactNode; warn?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="mono-sm text-steel">{label}</p>
      <p className={cls('font-display text-[24px] leading-none tabular-nums', warn ? 'text-signal' : 'text-paper')}>{value}</p>
    </div>
  );
}
