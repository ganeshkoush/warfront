import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

/**
 * The WARFRONT app icons, drawn from the master logo (public/logo.svg) so the tab icon, home-screen icon and header
 * logo always match. Icons are generated once at build time.
 */
export function appIcon(size: number, { maskable = false } = {}) {
  const svg = readFileSync(join(process.cwd(), 'public', 'logo.svg'));
  const src = `data:image/svg+xml;base64,${svg.toString('base64')}`;
  // maskable icons can be cropped to a circle by the phone, so the mark keeps to the middle 70%
  const mark = Math.round(size * (maskable ? 0.7 : 1));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#080b09' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by ImageResponse, not served as HTML */}
        <img src={src} width={mark} height={mark} alt="" />
      </div>
    ),
    { width: size, height: size },
  );
}
