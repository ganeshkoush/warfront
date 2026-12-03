'use client';

import { useMemo, useState } from 'react';
import type { Article } from '@/lib/types';
import { ArticleCard } from './ArticleCard';

export function searchArticles(items: Article[], q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return items;
  return items.filter((a) =>
    s.split(/\s+/).every((t) =>
      `${a.title} ${a.dek} ${a.category} ${a.body.map((b) => `${b.heading ?? ''} ${b.paragraphs.join(' ')}`).join(' ')}`.toLowerCase().includes(t),
    ),
  );
}

export function ArticleIndex({ articles, categories }: { articles: Article[]; categories: string[] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const shown = useMemo(() => searchArticles(articles, q).filter((a) => cat === 'All' || a.category === cat), [articles, q, cat]);
  const [lead, ...rest] = shown;

  return (
    <div>
      <div className="grid gap-6 border-y border-[var(--line-dark)] py-6 lg:grid-cols-12 lg:items-end">
        <label className="lg:col-span-5">
          <span className="mono-sm text-[#5b5f57]">Search explainers</span>
          <input type="search" className="field mt-1 font-display !text-[28px]" placeholder="e.g. radar, stealth, 1916" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2 lg:col-span-7 lg:justify-end">
          {['All', ...categories].map((c) => {
            const count = c === 'All' ? articles.length : articles.filter((a) => a.category === c).length;
            return (
              <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)} disabled={count === 0} style={count === 0 ? { opacity: 0.4 } : undefined}>
                {c} <span className="opacity-60">{count}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="mono-sm mt-4 text-[#5b5f57]" aria-live="polite">{shown.length} {shown.length === 1 ? 'explainer' : 'explainers'}</p>

      {shown.length === 0 ? (
        <div className="py-16">
          <p className="font-display text-3xl">No explainers match.</p>
          <button type="button" className="btn mt-6" onClick={() => (setQ(''), setCat('All'))}>Reset</button>
        </div>
      ) : (
        <>
          <h2 className="sr-only">All explainers</h2>
          {lead && <ArticleCard a={lead} size="lg" className="mt-10 lg:w-3/4" />}
          <div className="mt-16 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((a) => (
              <ArticleCard key={a.slug} a={a} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
