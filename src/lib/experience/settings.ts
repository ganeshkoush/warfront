'use client';

/**
 * Experience settings (saved in localStorage) and the motion level derived from them.
 * Kept free of React so that GSAP helpers can read the live value synchronously.
 */
import { createStore } from './store';

export type MotionPref = 'full' | 'reduced' | 'off';
export type QualityPref = 'auto' | 'high' | 'low';
export type Quality = 'high' | 'low';

export interface Settings {
  /** UI sound effects — off until the visitor opts in */
  sound: boolean;
  /** Quiet ambient drone — separate opt-in */
  ambient: boolean;
  /** Custom cursor on fine-pointer devices */
  cursor: boolean;
  /** Full cinematic chapter transitions (also off when motion is not full) */
  cinematic: boolean;
  /** How much the page moves: smooth scroll, pins and parallax only on `full` */
  motion: MotionPref;
  /** Rendering budget for canvas/WebGL pieces; `auto` picks from the device */
  quality: QualityPref;
}

const MOTIONS: MotionPref[] = ['full', 'reduced', 'off'];
const QUALITIES: QualityPref[] = ['auto', 'high', 'low'];

export const DEFAULT_SETTINGS: Settings = { sound: false, ambient: false, cursor: true, cinematic: true, motion: 'full', quality: 'auto' };

export const settingsStore = createStore<Settings>('warfront:settings:v1', DEFAULT_SETTINGS, (v) => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Settings>;
  return {
    sound: o.sound === true,
    ambient: o.ambient === true,
    cursor: o.cursor !== false,
    cinematic: o.cinematic !== false,
    motion: MOTIONS.includes(o.motion as MotionPref) ? (o.motion as MotionPref) : 'full',
    quality: QUALITIES.includes(o.quality as QualityPref) ? (o.quality as QualityPref) : 'auto',
  };
});

/** The visitor's choice, capped at `reduced` when the operating system asks for reduced motion. */
export function effectiveMotion(pref: MotionPref, osReduced: boolean): MotionPref {
  return pref === 'full' && osReduced ? 'reduced' : pref;
}

/** The motion level in force right now, straight from storage + the OS (safe in any effect). */
export function liveMotion(): MotionPref {
  if (typeof window === 'undefined') return 'full';
  return effectiveMotion(settingsStore.get().motion, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/**
 * True when WebGL is drawn by the CPU (SwiftShader, llvmpipe…): no GPU, blocked drivers or some
 * remote/virtual machines. 3D scenes would then compete with the page for the main thread.
 */
let softwareGL: boolean | null = null;
function isSoftwareGL(): boolean {
  if (softwareGL !== null) return softwareGL;
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    softwareGL = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    softwareGL = false;
  }
  return softwareGL;
}

/** Rough low-end check: few cores, little memory, a small touch screen, or no GPU for WebGL. */
export function detectLowEnd(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  const smallTouch = window.matchMedia('(pointer: coarse) and (max-width: 767px)').matches;
  return cores <= 4 || mem <= 4 || smallTouch || isSoftwareGL();
}

// Runs once when the JavaScript bundle loads, before React hydrates: puts the level on
// <html data-motion> for CSS. (Before this runs, CSS behaves as `full`, like the site always has,
// except that the OS reduced-motion media query still applies.)
if (typeof document !== 'undefined') document.documentElement.dataset.motion = liveMotion();
