import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Plate, Credit } from '@/components/ui/Plate';
import { Sources } from '@/components/ui/Sources';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { ArticleCard, ArticleMeta } from '@/components/articles/ArticleCard';
import { ReadingProgress } from '@/components/articles/ReadingProgress';
import { Glossed } from '@/components/ui/Glossed';
import { ARTICLES, articleBySlug } from '@/data/articles';
import { JsonLd, breadcrumbs, abs } from '@/lib/jsonld';

// Every valid param is prerendered by generateStaticParams; unknown params 404. Blocking is acceptable here.
export const instant = false;

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<'/articles/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const a = articleBySlug(slug);
  return a
    ? {
        title: a.title,
        description: a.dek,
        alternates: { canonical: `/articles/${a.slug}` },
        openGraph: { type: 'article', title: a.title, description: a.dek, publishedTime: a.date, authors: [a.author], siteName: 'WARFRONT' },
      }
    : {};
}

export default async function ArticlePage({ params }: PageProps<'/articles/[slug]'>) {
  const { slug } = await params;
  const a = articleBySlug(slug);
  if (!a) notFound();
  const more = ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 3);

  return (
    <article className="paper">
      <JsonLd data={[
          breadcrumbs(['Articles', '/articles'], [a.title, `/articles/${a.slug}`]),
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: a.title,
            description: a.dek,
            datePublished: a.date,
            author: { '@type': 'Organization', name: a.author },
            publisher: { '@type': 'Organization', name: 'WARFRONT', logo: { '@type': 'ImageObject', url: abs('/logo.svg') } },
            image: abs(`/articles/${a.slug}/opengraph-image`),
            mainEntityOfPage: abs(`/articles/${a.slug}`),
          },
        ]} />
      <ReadingProgress />
      <header className="wrap pb-10 pt-[calc(var(--nav-h)+64px)]">
        <nav aria-label="Breadcrumb" className="mono-sm flex gap-2 text-[#5b5f57]">
          <Link href="/articles" className="link-u">Articles</Link>
          <span aria-hidden="true">/</span>
          <span>{a.category}</span>
        </nav>
        <h1 className="mt-8 max-w-[18ch] font-display text-[clamp(44px,6.4vw,112px)] leading-[0.95] tracking-[-0.015em]">{a.title}</h1>
        <p className="lede mt-8 max-w-3xl text-[#2c302a]">{a.dek}</p>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-[var(--line-dark)] py-4">
          <div className="flex flex-wrap items-center gap-6">
            <p className="text-[15px]">By <strong className="font-medium">{a.author}</strong></p>
            <ArticleMeta a={a} />
          </div>
          <div className="flex items-center gap-5">
            <span className="mono-sm border border-current px-2 py-1 text-[#2f4a2b]">Explainer · Not news</span>
            <BookmarkButton id={`article:${a.slug}`} label={a.title} tone="dark" />
          </div>
        </div>
      </header>

      <figure className="wrap">
        <Plate id={a.image} alt={a.imageAlt} priority sizes="100vw" className="aspect-[21/9] max-h-[78vh] w-full" />
        <figcaption className="mt-2 flex flex-wrap justify-between gap-2">
          <span className="text-[14px] text-[#4a4e47]">{a.imageAlt}</span>
          <Credit id={a.image} className="!text-[#61655c]" />
        </figcaption>
      </figure>

      <div id="article-body" className="wrap grid gap-12 py-16 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-[calc(var(--nav-h)+32px)]">
            <p className="mono-sm text-[#5b5f57]">In this explainer</p>
            <ol className="mt-4 space-y-2 border-l border-[var(--line-dark)] pl-4">
              {a.body.filter((s) => s.heading).map((s, i) => (
                <li key={s.heading}>
                  <a href={`#s-${i}`} className="link-u text-[14px] text-[#3e423b] hover:text-ink-1">{s.heading}</a>
                </li>
              ))}
              <li>
                <a href="#sources" className="link-u text-[14px] text-[#3e423b] hover:text-ink-1">Sources</a>
              </li>
            </ol>
          </div>
        </aside>
        <div className="prose-wf text-[18px] leading-[1.7] text-[#1e221d] lg:col-span-7">
          {(() => {
            let h = -1;
            const seen = new Set<string>();
            return a.body.map((sec, si) => {
              if (sec.heading) h++;
              return (
                <section key={si} id={sec.heading ? `s-${h}` : undefined} className="scroll-mt-28">
                  {sec.heading && <h2>{sec.heading}</h2>}
                  {sec.paragraphs.map((p, pi) => (
                    <p key={pi} className={si === 0 && pi === 0 ? 'dropcap' : undefined}>
                      <Glossed text={p} seen={seen} />
                    </p>
                  ))}
                  {sec.list && (
                    <ul>
                      {sec.list.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            });
          })()}
          <div id="sources" className="scroll-mt-28">
            <Sources sources={a.sources} className="mt-12 text-ink-1" title="Sources & further reading" />
          </div>
          <p className="mono-sm mt-8 text-[#61655c]">
            Compiled by WARFRONT from the public sources above. Corrections: see <Link href="/about#contact" className="link-u">Contact & corrections</Link>.
          </p>
        </div>
      </div>

      <section className="border-t border-[var(--line-dark)] py-16" aria-labelledby="more-h">
        <div className="wrap">
          <h2 id="more-h" className="mono text-[#5b5f57]">More from the briefing</h2>
          <div className="mt-8 grid gap-12 md:grid-cols-3">
            {more.map((m) => (
              <ArticleCard key={m.slug} a={m} />
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
