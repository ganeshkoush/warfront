/* eslint-disable @next/next/no-img-element -- plates are pre-optimised WebP variants generated at build time (scripts/self-host-images.mjs), served with an explicit srcset. */
import { getImage, srcSet, defaultSrc } from '@/lib/images';
import { cls } from '@/lib/format';

interface Props {
  id: string;
  alt: string;
  sizes?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  grade?: boolean;
  style?: React.CSSProperties;
}

/** A photographic "plate": graded, lazily loaded, responsive Commons image. */
export function Plate({ id, alt, sizes = '100vw', className, imgClassName, priority, grade = true, style }: Props) {
  const im = getImage(id);
  return (
    <div className={cls('overflow-hidden bg-ink-2', className)} style={style}>
      <img
        src={defaultSrc(id)}
        srcSet={srcSet(id)}
        sizes={sizes}
        alt={alt}
        width={im.local.w}
        height={im.local.h}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={cls('h-full w-full object-cover', grade && 'grade', imgClassName)}
      />
    </div>
  );
}

/** Some Commons credits are whole sentences; keep the caption to one line (the full text is in the tooltip and on Commons). */
const shortCredit = (c: string) => (c.length > 60 ? c.slice(0, 57).replace(/\s+\S*$/, '') + '…' : c);

/** Caption line: credit + licence + link to the Commons source page. */
export function Credit({ id, label, className }: { id: string; label?: string; className?: string }) {
  const im = getImage(id);
  return (
    <p className={cls('mono-sm text-steel', className)}>
      {label && <span className="text-sand">{label} · </span>}
      <a href={im.page} target="_blank" rel="noopener noreferrer" className="link-u hover:text-paper" title={`${im.credit} — ${im.license}`}>
        {shortCredit(im.credit)} — {im.license}
      </a>
    </p>
  );
}
