'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { useExperience } from '@/lib/experience/Experience';

/** Achievement announcements. Polite live region; never blocks content; dismissible. */
export function Toaster() {
  const { toasts, dismissToast } = useExperience();
  return (
    <div className="pointer-events-none fixed bottom-4 left-4 right-4 z-[80] flex flex-col items-start gap-2 sm:right-auto" aria-live="polite" role="status">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: -40, clipPath: 'inset(0 100% 0 0)' }}
            animate={{ opacity: 1, x: 0, clipPath: 'inset(0 0% 0 0)' }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.6, ease: [0.2, 0.7, 0.1, 1] }}
            className="pointer-events-auto relative flex max-w-[min(420px,100%)] items-stretch border border-[var(--line)] bg-ink-1/95 shadow-[0_20px_60px_rgba(0,0,0,.5)] backdrop-blur"
          >
            <span className="w-1 shrink-0 bg-signal" aria-hidden="true" />
            <div className="flex items-start gap-4 px-4 py-3">
              <svg width="30" height="30" viewBox="0 0 30 30" className="mt-0.5 shrink-0" aria-hidden="true">
                <path d="M15 1l12 6v8c0 7-5 12-12 14C8 27 3 22 3 15V7z" fill="none" stroke="var(--sand)" />
                <path d="M9 15l4 4 8-8" fill="none" stroke="var(--signal)" strokeWidth="1.6" />
              </svg>
              <div>
                <p className="mono text-paper">{t.title}</p>
                <p className="mono-sm mt-1 text-sand">{t.detail}</p>
              </div>
              <button type="button" onClick={() => dismissToast(t.id)} className="mono-sm -mr-1 ml-2 text-steel hover:text-paper" aria-label="Dismiss">
                ✕
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Records a discovery when a page is viewed. Renders nothing. */
export function Discover({ kind, id, label, region }: { kind: 'country' | 'tech' | 'era' | 'chapter'; id: string; label?: string; region?: string }) {
  const { discover } = useExperience();
  useEffect(() => {
    const t = window.setTimeout(() => discover(kind, id, { label, region }), 900);
    return () => window.clearTimeout(t);
  }, [discover, kind, id, label, region]);
  return null;
}
