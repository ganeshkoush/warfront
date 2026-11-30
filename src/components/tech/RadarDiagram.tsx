/** Educational diagram of the radar principle: a pulse goes out, an echo returns, range = c·t/2. Purely illustrative. */
export function RadarDiagram({ className }: { className?: string }) {
  return (
    <figure className={className}>
      <svg viewBox="0 0 400 400" className="h-auto w-full" role="img" aria-labelledby="radar-t radar-d">
        <title id="radar-t">How radar measures distance</title>
        <desc id="radar-d">
          A diagram showing an antenna at the centre, concentric range rings, a rotating beam, and an echo returning from an object. Distance equals the speed of light multiplied by the echo delay, divided by two.
        </desc>
        <defs>
          <radialGradient id="sweep" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(200 200) scale(180)">
            <stop offset="0" stopColor="#d55d51" stopOpacity=".45" />
            <stop offset="1" stopColor="#d55d51" stopOpacity="0" />
          </radialGradient>
        </defs>
        {[45, 90, 135, 180].map((r) => (
          <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="rgba(233,232,224,.16)" />
        ))}
        <line x1="20" y1="200" x2="380" y2="200" stroke="rgba(233,232,224,.1)" />
        <line x1="200" y1="20" x2="200" y2="380" stroke="rgba(233,232,224,.1)" />
        {[1, 2, 3, 4].map((i) => (
          <text key={i} x={204 + i * 45 - 4} y="196" fill="#8b8e86" fontSize="8" fontFamily="var(--font-mono)" textAnchor="end">
            {i * 25}
          </text>
        ))}
        <g className="origin-[200px_200px] motion-safe:animate-[spin_6s_linear_infinite]">
          <path d="M200 200 L380 200 A180 180 0 0 0 355 110 Z" fill="url(#sweep)" />
          <line x1="200" y1="200" x2="380" y2="200" stroke="#d55d51" strokeWidth="1.2" />
        </g>
        {/* Pulse out / echo back */}
        <circle cx="200" cy="200" r="4" fill="#e9e8e0" />
        <circle cx="200" cy="200" r="10" fill="none" stroke="#e9e8e0" strokeOpacity=".6" className="motion-safe:animate-[ping_3s_ease-out_infinite] origin-[200px_200px]" />
        <rect x="282" y="122" width="7" height="7" fill="#e9e8e0" />
        <text x="294" y="118" fill="#c9c0a9" fontSize="9" fontFamily="var(--font-mono)">ECHO</text>
        <text x="206" y="214" fill="#c9c0a9" fontSize="9" fontFamily="var(--font-mono)">ANTENNA</text>
      </svg>
      <figcaption className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--line)] pt-4">
        <div>
          <p className="mono-sm text-signal">01 Transmit</p>
          <p className="mt-1 text-[13px] leading-snug text-sand">A short radio pulse leaves the antenna.</p>
        </div>
        <div>
          <p className="mono-sm text-signal">02 Reflect</p>
          <p className="mt-1 text-[13px] leading-snug text-sand">Objects scatter part of it back.</p>
        </div>
        <div>
          <p className="mono-sm text-signal">03 Measure</p>
          <p className="mt-1 text-[13px] leading-snug text-sand">Range = c × delay ÷ 2.</p>
        </div>
      </figcaption>
    </figure>
  );
}
