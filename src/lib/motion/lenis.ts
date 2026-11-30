'use client';

import type Lenis from 'lenis';

/** The active Lenis instance (null when smooth scroll is off: reduced/off motion or before mount). */
let current: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  current = l;
};
export const getLenis = () => current;

/**
 * Scroll to an element, id or y-position. Uses Lenis when it is running, otherwise the browser.
 *   scrollToTarget('#air')
 */
export function scrollToTarget(target: string | HTMLElement | number, offset = -80) {
  if (current) {
    current.scrollTo(target, { offset });
    return;
  }
  if (typeof target === 'number') return window.scrollTo({ top: target });
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  el?.scrollIntoView({ block: 'start' });
}
