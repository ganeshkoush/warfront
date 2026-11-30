import { Plate, Credit } from '@/components/ui/Plate';
import { cls } from '@/lib/format';

/** Cinematic page header used by inner pages: full-bleed plate, oversized title, kicker. */
export function PageHeader({
  kicker,
  title,
  italic,
  intro,
  image,
  imageAlt,
  plate,
  short,
}: {
  kicker: string;
  title: string;
  italic?: string;
  intro?: string;
  image?: string;
  imageAlt?: string;
  plate?: string;
  short?: boolean;
}) {
  return (
    <header className={cls('relative flex overflow-hidden bg-ink-0', image ? (short ? 'min-h-[62svh]' : 'min-h-[78svh]') : 'min-h-[46svh]')}>
      {image && (
        <>
          <Plate id={image} alt={imageAlt ?? ''} priority sizes="100vw" className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-0 via-ink-0/55 to-ink-0/60" />
          <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />
        </>
      )}
      <div className="wrap relative mt-auto grid gap-8 pb-12 pt-[calc(var(--nav-h)+64px)] lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <p className="mono text-signal">{kicker}</p>
          <h1 className="display mt-4 text-[clamp(56px,9vw,168px)]">
            {title}
            {italic && (
              <>
                <br />
                <span className="display-italic text-sand">{italic}</span>
              </>
            )}
          </h1>
        </div>
        <div className="lg:col-span-4">
          {intro && <p className="lede text-paper/90">{intro}</p>}
          {image && <Credit id={image} label={plate} className="mt-5" />}
        </div>
      </div>
    </header>
  );
}
