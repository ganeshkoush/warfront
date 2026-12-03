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

/**
 * Jump to a section so it starts just below the fixed site nav and any sticky bar under it.
 * Works out the exact y itself: Lenis's own element targeting and its #anchor handler use a fixed
 * offset that ignores sticky sub-navigation. Call from a link's click handler after preventDefault
 * and stopPropagation (so Lenis's anchor handler doesn't run as well).
 */
export function jumpBelowBars(section: HTMLElement, stickyBar?: HTMLElement | null) {
  const navH = document.querySelector('nav[aria-label="Primary"]')?.getBoundingClientRect().height ?? 64;
  const y = window.scrollY + section.getBoundingClientRect().top - navH - (stickyBar?.offsetHeight ?? 0);
  scrollToTarget(Math.max(0, Math.round(y)), 0);
}

/** Scroll a horizontal bar (never the page) so that `item` sits in the middle of it. */
export function centreInBar(bar: HTMLElement, item: HTMLElement) {
  bar.scrollTo({ left: item.offsetLeft - bar.clientWidth / 2 + item.clientWidth / 2, behavior: 'smooth' });
}
