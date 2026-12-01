import { ogCard, OG_SIZE } from '@/lib/og';
import { TECH, techBySlug } from '@/data/tech';

export const alt = 'WARFRONT technology library entry';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return TECH.map((t) => ({ domain: t.domain, slug: t.slug }));
}

export default async function Image({ params }: { params: Promise<{ domain: string; slug: string }> }) {
  const { slug } = await params;
  const t = techBySlug(slug);
  if (!t) return ogCard({ kicker: 'Technology', title: 'Not found' });
  const pick = ['Max speed', 'Length', 'Wingspan', 'Entered service', 'Displacement', 'Crew'];
  const stats = t.specs
    .filter((s) => pick.includes(s.label))
    .slice(0, 3)
    .map((s) => ({ label: s.label, value: s.value.replace(/\s*\(.*?\)/g, '').split(' · ')[0], note: s.estimate ? 'Estimate' : undefined }));
  return ogCard({ kicker: `${t.category} · ${t.country}`, title: t.name, sub: t.milestone, stats, foot: 'Published figures with sources · WARFRONT technology library' });
}
