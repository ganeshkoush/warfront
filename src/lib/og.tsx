import { ImageResponse } from 'next/og';

/**
 * Share-card renderer for Open Graph / Twitter images (1200×630). Typographic only — no photographs,
 * so there are no licence or attribution problems on other sites — in the site's palette.
 */
export const OG_SIZE = { width: 1200, height: 630 };

export function ogCard({ kicker, title, sub, stats = [], foot }: { kicker: string; title: string; sub?: string; stats?: { label: string; value: string; note?: string }[]; foot?: string }) {
  const long = title.length > 22;
  const titleSize = title.length > 48 ? 58 : long ? 76 : 112;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#080b09', color: '#e9e8e0', padding: '56px 64px', position: 'relative' }}>
        {/* faint grid like the site's map plates */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', backgroundImage: 'linear-gradient(rgba(233,232,224,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(233,232,224,.05) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {/* the WARFRONT mark, same geometry as public/logo.svg */}
          <svg width="40" height="40" viewBox="0 0 64 64">
            <rect x="9" y="9" width="46" height="46" fill="none" stroke="#c9c0a9" strokeWidth="2.5" />
            <path d="M32 3v11M32 50v11M3 32h11M50 32h11" stroke="#c9c0a9" strokeWidth="2.5" />
            <path d="M17 21l7.5 22L32 28l7.5 15L47 21" fill="none" stroke="#d55d51" strokeWidth="5" strokeMiterlimit="10" />
          </svg>
          <div style={{ fontSize: 26, letterSpacing: 6 }}>WARFRONT</div>
          <div style={{ marginLeft: 'auto', fontSize: 18, letterSpacing: 3, color: '#d55d51', textTransform: 'uppercase' }}>{kicker}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
          <div style={{ fontSize: titleSize, lineHeight: 1, letterSpacing: -2, textTransform: 'uppercase', fontWeight: 600 }}>{title}</div>
          {sub && <div style={{ marginTop: 18, fontSize: 28, color: '#c9c0a9', lineHeight: 1.3, maxWidth: 1000 }}>{sub}</div>}
        </div>
        {stats.length > 0 && (
          <div style={{ display: 'flex', gap: 48, marginTop: 36, borderTop: '1px solid rgba(233,232,224,.2)', paddingTop: 22 }}>
            {stats.map((s) => (
              <div key={s.label} style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: 16, letterSpacing: 2, color: '#8b8e86', textTransform: 'uppercase' }}>{s.label}</div>
                <div style={{ fontSize: 40, marginTop: 6 }}>{s.value}</div>
                {s.note && <div style={{ fontSize: 15, color: '#8b8e86', marginTop: 2 }}>{s.note}</div>}
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', marginTop: 24, fontSize: 16, color: '#8b8e86', letterSpacing: 1 }}>{foot ?? 'Educational military atlas · public sources only'}</div>
      </div>
    ),
    OG_SIZE,
  );
}
