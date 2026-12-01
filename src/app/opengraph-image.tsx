import { ogCard, OG_SIZE } from '@/lib/og';

export const alt = 'WARFRONT — the world, the technology, the history';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({
    kicker: 'Educational atlas',
    title: 'Understanding modern warfare',
    sub: '197 countries, a technology library, a history of warfare and thirteen simulations — built from public sources.',
  });
}
