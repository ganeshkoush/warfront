import raw from '@/data/images.generated.json';
import type { ImageAsset } from './types';

const images = raw as Record<string, ImageAsset>;

export function getImage(id: string): ImageAsset {
  const im = images[id];
  if (!im) throw new Error(`Unknown image id: ${id}`);
  if (!im.local) throw new Error(`Image ${id} is not self-hosted — run scripts/self-host-images.mjs`);
  return im;
}

/** Path of a self-hosted plate variant. */
export const plateUrl = (id: string, w: number) => `/plates/${getImage(id).local.base}-${w}.webp`;

export function srcSet(id: string): string {
  return getImage(id).local.widths.map((w) => `${plateUrl(id, w)} ${w}w`).join(', ');
}

/** A sensible default src: the middle variant. */
export function defaultSrc(id: string): string {
  const { widths } = getImage(id).local;
  return plateUrl(id, widths[Math.min(1, widths.length - 1)]);
}

export function allImages(): [string, ImageAsset][] {
  return Object.entries(images);
}
