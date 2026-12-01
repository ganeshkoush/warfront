'use client';

import Link from 'next/link';
import { useId, useRef, useState } from 'react';

/**
 * A glossary term in running text: dotted underline; hover, focus or tap shows a short definition
 * card with a link to the full glossary. The card is a non-modal tooltip (role="tooltip"), wired with
 * aria-describedby so screen readers read the definition after the word.
 */
export function GlossTerm({ text, term, short, slug }: { text: string; term: string; short: string; slug: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const hideT = useRef<number | undefined>(undefined);
  const show = () => {
    window.clearTimeout(hideT.current);
    setOpen(true);
  };
  const hide = () => {
    hideT.current = window.setTimeout(() => setOpen(false), 120);
  };
  return (
    <span className="relative inline" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        className="cursor-help underline decoration-current/50 decoration-dotted underline-offset-[3px] hover:decoration-current"
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onFocus={show}
        onBlur={hide}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      >
        {text}
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          onMouseEnter={show}
          onMouseLeave={hide}
          className="absolute bottom-full left-1/2 z-40 mb-2 block w-[min(20rem,80vw)] -translate-x-1/2 font-sans border border-[var(--line)] bg-ink-1 p-4 text-left text-[14px] font-normal normal-case leading-relaxed tracking-normal text-sand shadow-2xl"
        >
          <span className="mono-sm block text-signal">{term}</span>
          <span className="mt-1 block">{short}</span>
          <Link href={`/glossary#${slug}`} className="mono-sm link-u mt-2 inline-block text-steel hover:text-paper">
            Glossary →
          </Link>
        </span>
      )}
    </span>
  );
}
