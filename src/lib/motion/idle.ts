'use client';

/**
 * A tiny FIFO queue that runs jobs in the browser's idle time.
 *
 * Why: creating a ScrollTrigger measures the page, and many of our setups first change the DOM
 * (a count-up resets its text, a pin inserts a spacer), so doing them all in the load commit
 * forced dozens of full layouts in one long task. Queued here, they run in idle time — as many as
 * fit in each idle period, in page order (pins must be created top-to-bottom so later ones account
 * for the space added by earlier ones).
 *
 *   useIdleEffect(() => { …create ScrollTriggers…; return cleanup }, [deps]);
 */
import { useEffect, useEffectEvent, type DependencyList } from 'react';

type Job = { run: () => void; cancelled: boolean };
const queue: Job[] = [];
let scheduled = false;

type Deadline = { timeRemaining: () => number; didTimeout?: boolean };
const ric: (cb: (d: Deadline) => void) => void =
  typeof window !== 'undefined' && 'requestIdleCallback' in window
    ? (cb) => window.requestIdleCallback(cb, { timeout: 250 })
    : (cb) => window.setTimeout(() => cb({ timeRemaining: () => 8 }), 16);

/** Run jobs while this idle period has time left (always at least one), then wait for the next. */
function pump(d: Deadline) {
  scheduled = false;
  do {
    const job = queue.shift();
    if (job && !job.cancelled) job.run();
  } while (queue.length && d.timeRemaining() > 6);
  if (queue.length) schedule();
}
function schedule() {
  if (scheduled) return;
  scheduled = true;
  ric(pump);
}

/** Like useEffect, but the body waits for its turn in the idle queue. */
export function useIdleEffect(effect: () => void | (() => void), deps: DependencyList) {
  const run = useEffectEvent(effect);
  useEffect(() => {
    let cleanup: void | (() => void);
    const job: Job = { cancelled: false, run: () => (cleanup = run()) };
    queue.push(job);
    schedule();
    return () => {
      job.cancelled = true;
      if (typeof cleanup === 'function') cleanup();
    };
    // `run` is an effect event (always current); deps are the caller's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
