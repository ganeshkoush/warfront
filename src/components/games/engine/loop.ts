'use client';

/**
 * Tiny real-time engine for the arcade simulations: a fixed-step loop on a DPR-aware canvas.
 * - update() runs at a fixed 60 Hz (stable physics on any refresh rate); draw() once per frame.
 * - Pauses itself when the tab is hidden or the game asks to (state.paused).
 * - All game state lives in a mutable object owned by the game (a ref), never in React state;
 *   React only re-renders the HUD a few times a second through `onHud`.
 */
import { useEffect, useRef } from 'react';

export const STEP = 1 / 60;

export interface Loop<S> {
  /** logical size in CSS px (the canvas is scaled for devicePixelRatio) */
  w: number;
  h: number;
  update: (s: S, dt: number) => void;
  draw: (ctx: CanvasRenderingContext2D, s: S, w: number, h: number) => void;
  /** called ~8×/s with the state, for the React HUD */
  onHud?: (s: S) => void;
}

/** Returns the ref to attach to the <canvas> (via <Stage canvas={…}>). */
export function useGameLoop<S extends { paused?: boolean; over?: boolean }>(state: React.RefObject<S>, loop: Loop<S>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg = useRef(loop);
  useEffect(() => {
    cfg.current = loop;
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudT = 0;

    const fit = () => {
      const { w, h } = cfg.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const s = state.current;
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.25) dt = 0.25; // after a stall, don't fast-forward the world
      const running = !s.paused && !s.over && !document.hidden;
      if (running) {
        acc += dt;
        while (acc >= STEP) {
          cfg.current.update(s, STEP);
          acc -= STEP;
        }
      } else acc = 0;
      cfg.current.draw(ctx, s, cfg.current.w, cfg.current.h);
      hudT += dt;
      if (hudT > 0.12) {
        hudT = 0;
        cfg.current.onHud?.(s);
      }
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', fit);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
    };
  }, [state]);
  return canvas;
}

/** Pressed keys (by KeyboardEvent.code), tracked on window while the game is mounted. */
export function useKeys(onPress?: (code: string) => void) {
  const keys = useRef(new Set<string>());
  const cb = useRef(onPress);
  useEffect(() => {
    cb.current = onPress;
  });
  useEffect(() => {
    const set = keys.current;
    const GAME = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (GAME.has(e.code)) e.preventDefault(); // don't scroll the page while flying
      if (!set.has(e.code)) cb.current?.(e.code);
      set.add(e.code);
    };
    const up = (e: KeyboardEvent) => set.delete(e.code);
    const blur = () => set.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);
  return keys;
}

/** -1…1 axes from arrow keys / WASD. */
export function keyAxes(k: Set<string>) {
  return {
    x: (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0),
    y: (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0) - (k.has('ArrowUp') || k.has('KeyW') ? 1 : 0),
  };
}

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Frame-rate-independent smoothing toward a target. */
export const approach = (v: number, target: number, rate: number, dt: number) => v + (target - v) * (1 - Math.exp(-rate * dt));
