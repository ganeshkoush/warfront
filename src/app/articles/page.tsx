import type { Metadata } from 'next';
import { ArticleIndex } from '@/components/articles/ArticleIndex';
import { ARTICLES, ARTICLE_CATEGORIES } from '@/data/articles';

export const metadata: Metadata = {
  alternates: { canonical: '/articles' },
  title: 'Military History & Technology Articles',
  description: 'Long-form explainers on military technology, history, aerospace, naval technology and global defence — fully sourced.',
};

export default function ArticlesPage() {
  const sorted = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="paper min-h-screen pb-24">
      <header className="wrap grid gap-8 pb-12 pt-[calc(var(--nav-h)+72px)] md:grid-cols-12">
        <div className="md:col-span-8">
          <p className="mono text-alert">The briefing — Explainers</p>
          <h1 className="display mt-4 text-[clamp(64px,10vw,180px)]">Articles</h1>
        </div>
        <p className="text-[16px] leading-relaxed text-[#3e423b] md:col-span-4 md:self-end">
          Educational essays compiled from public sources, each with a full reference list. These are explainers, not news: WARFRONT does not publish live or non-public information. Analysis is labelled.
        </p>
      </header>
      <div className="wrap">
        <ArticleIndex articles={sorted} categories={ARTICLE_CATEGORIES} />
      </div>
    </div>
  );
}
