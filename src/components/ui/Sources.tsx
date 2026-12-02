import type { Source } from '@/lib/types';
import { cls } from '@/lib/format';

/**
 * Numbered reference list. Each item gets an id (`ref-1`, `ref-2` …) so a figure can point to its sources with
 * superscripts like [1][2]. Optional `read` (date read) and `kind` are shown when present, e.g. "READ 2 DEC 2026".
 */
export function Sources({ sources, className, title = 'References', idPrefix = 'ref' }: { sources: (Source & { read?: string; kind?: string })[]; className?: string; title?: string; idPrefix?: string }) {
  return (
    <div className={cls('border-t border-current/15 pt-5', className)}>
      <p className="mono-sm mb-3 opacity-70">{title}</p>
      <ol className="space-y-1.5 text-sm">
        {sources.map((s, i) => (
          <li key={s.url} id={`${idPrefix}-${i + 1}`} className="flex scroll-mt-28 gap-3 target:bg-current/10">
            <span className="mono-sm pt-[3px] opacity-50">{String(i + 1).padStart(2, '0')}</span>
            <span>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-u opacity-85 hover:opacity-100">
                {s.label}
                <span aria-hidden="true"> ↗</span>
              </a>
              {(s.read || s.kind) && (
                <span className="mono-sm ml-2 opacity-50">
                  {[s.kind, s.read && `read ${s.read}`].filter(Boolean).join(' · ')}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Superscript links to numbered references, e.g. [1][2]. `refs` are 0-based source positions. */
export function Refs({ refs, idPrefix = 'ref' }: { refs?: number[]; idPrefix?: string }) {
  if (!refs?.length) return null;
  return (
    <sup className="mono-sm ml-1 opacity-60">
      {refs.map((r) => (
        <a key={r} href={`#${idPrefix}-${r + 1}`} className="hover:opacity-100" aria-label={`Source ${r + 1}`}>
          [{r + 1}]
        </a>
      ))}
    </sup>
  );
}
