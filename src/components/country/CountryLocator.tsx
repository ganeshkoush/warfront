import Link from 'next/link';
import { locator } from '@/lib/geo';
import { COUNTRIES, countryHref } from '@/data/countries';

/** Build-time SVG: regional inset (neighbours are links) plus a small world locator. No operational detail — national outlines only. */
export function CountryLocator({ iso3, name }: { iso3: string; name: string }) {
  const { found, inset, globe } = locator(iso3);
  return (
    <figure>
      <div className="relative">
      {found ? (
        <svg viewBox={`0 0 ${inset.w} ${inset.h}`} className="h-auto w-full" role="img" aria-label={`Map showing the location of ${name} and neighbouring countries`}>
          <path d={inset.graticule} fill="none" stroke="rgba(233,232,224,.06)" />
          {inset.land.map((l) =>
            COUNTRIES[l.iso3] ? (
              <Link key={l.iso3} href={countryHref(l.iso3)} aria-label={COUNTRIES[l.iso3].name}>
                <path d={l.d} fill="#1f261d" stroke="#080b09" strokeWidth={0.6} className="transition-[fill] duration-300 hover:fill-[#343f2b]">
                  <title>{COUNTRIES[l.iso3].name}</title>
                </path>
              </Link>
            ) : (
              <path key={l.iso3} d={l.d} fill="#171c16" stroke="#080b09" strokeWidth={0.6} />
            ),
          )}
          <path d={inset.target} fill="var(--signal)" stroke="#080b09" strokeWidth={0.8} />
        </svg>
      ) : (
        <div className="flex aspect-[640/460] items-center justify-center border border-[var(--line)]">
          <p className="mono-sm max-w-xs text-center text-steel">{name} is too small to draw at the 1:110m scale used for these maps.</p>
        </div>
      )}
      <div className="absolute bottom-0 right-0 w-[34%] border border-[var(--line)] bg-ink-0/85 p-1.5 backdrop-blur-sm">
        <svg viewBox={`0 0 ${globe.w} ${globe.h}`} className="h-auto w-full" aria-hidden="true">
          <image href="/maps/world-locator.svg" width={globe.w} height={globe.h} />
          {globe.target && <path d={globe.target} fill="var(--signal)" />}
          {globe.dot && <circle cx={globe.dot[0]} cy={globe.dot[1]} r={9} fill="none" stroke="var(--signal)" strokeWidth={1.2} />}
        </svg>
      </div>
      </div>
      <figcaption className="mono-sm mt-2 text-steel">Boundaries: Natural Earth 1:110m — no position implied on disputed territory. Neighbours link to their pages.</figcaption>
    </figure>
  );
}
