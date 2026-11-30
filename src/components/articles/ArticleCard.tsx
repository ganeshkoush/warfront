import Link from 'next/link';
import type { Article } from '@/lib/types';
import { Plate } from '@/components/ui/Plate';
import { BookmarkButton } from '@/components/ui/BookmarkButton';
import { formatDate, cls } from '@/lib/format';

export function ArticleMeta({ a, className }: { a: Article; className?: string }) {
  return (
    <p className={cls('mono-sm flex flex-wrap gap-x-3 gap-y-1 opacity-70', className)}>
      <span>{a.category}</span>
      <span aria-hidden="true">·</span>
      <time dateTime={a.date}>{formatDate(a.date)}</time>
      <span aria-hidden="true">·</span>
      <span>{a.readMinutes} min read</span>
    </p>
  );
}

export function ArticleCard({ a, size = 'md', className }: { a: Article; size?: 'lg' | 'md' | 'row'; className?: string }) {
  if (size === 'row') {
    return (
      <article className={cls('group grid grid-cols-[1fr_7rem] gap-5 border-b border-current/15 py-5 sm:grid-cols-[1fr_10rem]', className)}>
        <div>
          <ArticleMeta a={a} />
          <h3 className="mt-2 font-display text-[clamp(22px,1.8vw,30px)] leading-[1.05]">
            <Link href={`/articles/${a.slug}`} className="link-u">{a.title}</Link>
          </h3>
          <div className="mt-3 flex items-center gap-5">
            <span className="mono-sm opacity-60">{a.author}</span>
            <BookmarkButton id={`article:${a.slug}`} label={a.title} compact tone="dark" />
          </div>
        </div>
        <Link href={`/articles/${a.slug}`} tabIndex={-1} aria-hidden="true">
          <Plate id={a.image} alt="" sizes="10rem" className="aspect-square" imgClassName="transition-transform duration-700 group-hover:scale-105" />
        </Link>
      </article>
    );
  }
  return (
    <article className={cls('group', className)}>
      <Link href={`/articles/${a.slug}`} tabIndex={-1} aria-hidden="true" className="block overflow-hidden" data-tilt="3">
        <Plate
          id={a.image}
          alt=""
          sizes={size === 'lg' ? '(min-width:1024px) 60vw, 100vw' : '(min-width:1024px) 30vw, 100vw'}
          className={size === 'lg' ? 'aspect-[16/10]' : 'aspect-[4/3]'}
          imgClassName="transition-transform duration-[1200ms] ease-[cubic-bezier(.2,.7,.1,1)] group-hover:scale-[1.04]"
        />
      </Link>
      <ArticleMeta a={a} className="mt-4" />
      <h3 className={cls('mt-2 font-display leading-[1.02]', size === 'lg' ? 'text-[clamp(34px,3.4vw,60px)]' : 'text-[clamp(24px,2vw,34px)]')}>
        <Link href={`/articles/${a.slug}`} className="link-u">{a.title}</Link>
      </h3>
      <p className={cls('mt-3 max-w-[56ch] leading-relaxed opacity-80', size === 'lg' ? 'text-[17px]' : 'text-[15px]')}>{a.dek}</p>
      <div className="mt-4 flex items-center gap-5">
        <span className="mono-sm opacity-60">By {a.author}</span>
        <BookmarkButton id={`article:${a.slug}`} label={a.title} tone="dark" />
      </div>
    </article>
  );
}
