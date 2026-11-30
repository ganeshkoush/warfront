import type { Source } from '@/lib/types';
import { cls } from '@/lib/format';

export function Sources({ sources, className, title = 'References' }: { sources: Source[]; className?: string; title?: string }) {
  return (
    <div className={cls('border-t border-current/15 pt-5', className)}>
      <p className="mono-sm mb-3 opacity-70">{title}</p>
      <ol className="space-y-1.5 text-sm">
        {sources.map((s, i) => (
          <li key={s.url} className="flex gap-3">
            <span className="mono-sm pt-[3px] opacity-50">{String(i + 1).padStart(2, '0')}</span>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-u opacity-85 hover:opacity-100">
              {s.label}
              <span aria-hidden="true"> ↗</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
