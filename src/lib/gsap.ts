'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { liveMotion, type MotionPref } from '@/lib/experience/settings';

let registered = false;
export function getGsap() {
  if (!registered && typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    // Keep intro timelines on wall-clock time even if frames are dropped (slow devices, background tabs),
    // so content is never left hidden behind an unfinished entrance animation.
    gsap.ticker.lagSmoothing(0);
    registered = true;
  }
  return { gsap, ScrollTrigger };
}

export type MotionLevel = MotionPref;

/**
 * The motion level in force right now: `full` = everything; `reduced` = gentle fades only, no
 * pins/parallax/smooth scroll; `off` = nothing moves. Reads storage directly, so it is correct
 * inside any effect, including during hydration.
 */
export const motionLevel = (): MotionLevel => liveMotion();

/** Kept for existing components: true unless motion is `full`. */
export const prefersReducedMotion = () => typeof window !== 'undefined' && motionLevel() !== 'full';

export const EASE = 'power3.out';
