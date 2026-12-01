import { ogCard, OG_SIZE } from '@/lib/og';
import { BY_SLUG, WORLD_COUNTRIES } from '@/data/world';
import { countrySeries, latestPoint } from '@/data/indicators';
import { usdShort } from '@/lib/format';

export const alt = 'WARFRONT country profile';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return WORLD_COUNTRIES.map((c) => ({ slug: c.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = BY_SLUG[slug];
  if (!c) return ogCard({ kicker: 'Country', title: 'Not found' });
  const spend = latestPoint(countrySeries(c.iso3, 'spendUsd'));
  const gdp = latestPoint(countrySeries(c.iso3, 'spendGdp'));
  const pers = latestPoint(countrySeries(c.iso3, 'personnel'));
  const stats = [
    spend ? { label: 'Military spending', value: usdShort(spend[1] * 1e6), note: `${spend[0]} · current US$ · SIPRI via World Bank` } : { label: 'Military spending', value: 'No reliable data' },
    ...(gdp ? [{ label: 'Share of GDP', value: `${gdp[1].toFixed(1)}%`, note: String(gdp[0]) }] : []),
    ...(pers ? [{ label: 'Armed forces personnel', value: Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(pers[1]), note: `${pers[0]} · IISS via World Bank` }] : []),
  ];
  return ogCard({ kicker: c.region, title: c.name, sub: [c.subregion, c.capital[0] && `Capital: ${c.capital[0]}`].filter(Boolean).join(' · '), stats });
}
