import { ogCard, OG_SIZE } from '@/lib/og';
import { ARTICLES, articleBySlug } from '@/data/articles';

export const alt = 'WARFRONT article';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

/** Share card for each article: its own headline and standfirst, so links shared in chats and feeds look different. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleBySlug((await params).slug);
  if (!a) return ogCard({ kicker: 'Article', title: 'Not found' });
  const date = new Date(a.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return ogCard({ kicker: 'Article', title: a.title, sub: a.dek, foot: `${a.author} · ${date} · Sourced from public records` });
}
