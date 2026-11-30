'use client';

import { useBookmarks } from '@/lib/bookmarks';
import { cls } from '@/lib/format';

export function BookmarkButton({
  id,
  label,
  className,
  compact,
  tone = 'light',
}: {
  id: string;
  label: string;
  className?: string;
  compact?: boolean;
  tone?: 'light' | 'dark';
}) {
  const { has, toggle } = useBookmarks();
  const on = has(id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(id);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${label} from saved` : `Save ${label}`}
      title={on ? 'Saved — click to remove' : 'Save to your archive'}
      className={cls(
        'group inline-flex items-center gap-2 mono-sm transition-colors',
        on ? 'text-signal' : tone === 'dark' ? 'text-[#4a4e47] hover:text-ink-1' : 'text-sand hover:text-paper',
        className,
      )}
    >
      <svg width="12" height="15" viewBox="0 0 12 15" aria-hidden="true">
        <path d="M1 1h10v13L6 10.5 1 14z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {!compact && <span>{on ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
