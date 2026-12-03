import { ImageResponse } from 'next/og';

/** The WARFRONT mark: a sighting ring and crosshair around a "W", on the site's ink background. */
export function appIcon(size: number, { maskable = false } = {}) {
  // maskable icons can be cropped to a circle by the phone, so the mark keeps to the middle 70%
  const ring = Math.round(size * (maskable ? 0.56 : 0.78));
  const tick = Math.round(size * 0.07);
  const line = Math.max(2, Math.round(size / 48));
  const tickStyle = { position: 'absolute' as const, background: '#d55d51' };
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#080b09' }}>
        <div
          style={{
            width: ring,
            height: ring,
            borderRadius: '50%',
            border: `${line}px solid #c9c0a9`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <div style={{ ...tickStyle, top: -tick / 2, left: ring / 2 - line, width: line * 2, height: tick }} />
          <div style={{ ...tickStyle, bottom: -tick / 2, left: ring / 2 - line, width: line * 2, height: tick }} />
          <div style={{ ...tickStyle, left: -tick / 2, top: ring / 2 - line, height: line * 2, width: tick }} />
          <div style={{ ...tickStyle, right: -tick / 2, top: ring / 2 - line, height: line * 2, width: tick }} />
          <div style={{ color: '#e9e8e0', fontSize: ring * 0.52, fontWeight: 700, letterSpacing: -ring * 0.02, lineHeight: 1 }}>W</div>
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
