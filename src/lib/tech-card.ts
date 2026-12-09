import type { TechEntry } from '@/lib/types';

/**
 * A technology entry trimmed for the interactive cards on the home page: the first few specs and fact, no source
 * list. The full entry (every spec with its sources) is on the entry's own page, so this keeps the home page small
 * without hiding anything.
 */
export function cardEntry(t: TechEntry, specs = 4): TechEntry {
  return { ...t, specs: t.specs.slice(0, specs), facts: t.facts?.slice(0, 1), sources: [] };
}
