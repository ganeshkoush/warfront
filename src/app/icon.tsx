import { appIcon } from '@/lib/app-icon';

export const contentType = 'image/png';

/** /icon/192 and /icon/512 (home-screen sizes) and a maskable 512 for Android's adaptive icons. */
export function generateImageMetadata() {
  return [
    { id: '192', size: { width: 192, height: 192 }, contentType },
    { id: '512', size: { width: 512, height: 512 }, contentType },
    { id: 'maskable', size: { width: 512, height: 512 }, contentType },
  ];
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const key = await id;
  return key === 'maskable' ? appIcon(512, { maskable: true }) : appIcon(Number(key));
}
