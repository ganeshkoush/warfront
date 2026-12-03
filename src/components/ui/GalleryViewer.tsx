'use client';
/* eslint-disable @next/next/no-img-element -- plates are pre-optimised WebP variants with an explicit srcset */
import { useCallback, useEffect, useRef, useState } from 'react';

export interface GalleryItem {
  key: string;
  src: string;
  srcSet: string;
  w: number;
  h: number;
  alt: string;
  caption?: string;
  credit: string;
  license: string;
  page: string;
}

/**
 * Photo grid that opens each photo full-screen in a native <dialog>:
 * arrow keys / buttons step through the set, Esc or the close button returns focus to the photo that opened it.
 */
export function GalleryViewer({ items, label }: { items: GalleryItem[]; label: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [index, setIndex] = useState(0);
  // the full-size photo is only rendered while the viewer is open, so it isn't downloaded with the page
  const [shown, setShown] = useState(false);

  const open = (i: number, el: HTMLButtonElement) => {
    opener.current = el;
    setIndex(i);
    setShown(true);
    dialog.current?.showModal();
  };
  const step = useCallback((d: number) => setIndex((i) => (i + d + items.length) % items.length), [items.length]);

  useEffect(() => {
    const dlg = dialog.current;
    if (!dlg) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowRight') step(1);
      if (ev.key === 'ArrowLeft') step(-1);
    };
    const onClose = () => {
      setShown(false);
      opener.current?.focus();
    };
    dlg.addEventListener('keydown', onKey);
    dlg.addEventListener('close', onClose);
    return () => {
      dlg.removeEventListener('keydown', onKey);
      dlg.removeEventListener('close', onClose);
    };
  }, [step]);

  const cur = items[index];
  return (
    <>
      <div className="wrap grid gap-10 md:grid-cols-2">
        {items.map((g, i) => (
          <figure key={g.key} className={i % 2 ? 'md:mt-24' : ''}>
            <button
              type="button"
              onClick={(ev) => open(i, ev.currentTarget)}
              className="group block w-full cursor-zoom-in overflow-hidden bg-ink-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
              aria-label={`Open photo ${i + 1} of ${items.length}: ${g.alt}`}
            >
              <img
                src={g.src}
                srcSet={g.srcSet}
                sizes="(min-width: 768px) 50vw, 100vw"
                alt=""
                width={g.w}
                height={g.h}
                loading="lazy"
                decoding="async"
                className="grade aspect-[4/3] h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-[1.04]"
              />
            </button>
            <figcaption className="mt-3">
              {g.caption && <p className="text-[15px] text-sand">{g.caption}</p>}
              <p className="mono-sm mt-1 text-steel">
                <a href={g.page} target="_blank" rel="noopener noreferrer" className="link-u hover:text-paper">
                  {g.credit} — {g.license}
                </a>
              </p>
            </figcaption>
          </figure>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-label={label}
        className="m-0 h-full max-h-none w-full max-w-none bg-black/95 p-0 text-paper backdrop:bg-black/80"
        onClick={(ev) => {
          if (ev.target === ev.currentTarget) dialog.current?.close();
        }}
      >
        {shown && cur && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <p className="mono-sm text-steel" aria-live="polite">
                {index + 1} / {items.length}
              </p>
              <button type="button" onClick={() => dialog.current?.close()} className="mono-sm border border-[var(--line)] px-3 py-1.5 hover:border-paper" autoFocus>
                Close ✕
              </button>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4">
              <img src={cur.src} srcSet={cur.srcSet} sizes="100vw" alt={cur.alt} width={cur.w} height={cur.h} className="max-h-full max-w-full object-contain" />
              {items.length > 1 && (
                <>
                  <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 -translate-y-1/2 border border-[var(--line)] bg-black/60 px-3 py-2 text-[20px] hover:border-paper">
                    ←
                  </button>
                  <button type="button" onClick={() => step(1)} aria-label="Next photo" className="absolute right-2 top-1/2 -translate-y-1/2 border border-[var(--line)] bg-black/60 px-3 py-2 text-[20px] hover:border-paper">
                    →
                  </button>
                </>
              )}
            </div>
            <div className="px-4 py-4">
              {cur.caption && <p className="text-[15px] text-sand">{cur.caption}</p>}
              <p className="mono-sm mt-1 text-steel">
                <a href={cur.page} target="_blank" rel="noopener noreferrer" className="link-u hover:text-paper">
                  {cur.credit} — {cur.license}
                </a>
              </p>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
