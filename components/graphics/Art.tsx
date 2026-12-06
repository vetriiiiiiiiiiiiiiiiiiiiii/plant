import { contourPaths, dunePaths, rng } from './procedural';

/** Topographic contour field — used as hero backdrops and the WebGL fallback. */
export function ContourArt({ seed = 7, className, rings = 22, tone = 'gold' }: { seed?: number; className?: string; rings?: number; tone?: 'gold' | 'ink' }) {
  const paths = contourPaths({ cx: 980, cy: 520, rings, step: 46, seed, squash: 0.62 });
  const paths2 = contourPaths({ cx: 260, cy: 860, rings: 9, step: 40, seed: seed + 3, squash: 0.7 });
  const stroke = tone === 'gold' ? 'var(--gold)' : 'var(--bronze)';
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`cg${seed}`} cx="60%" cy="52%" r="70%">
          <stop offset="0" stopColor={stroke} stopOpacity="0.7" />
          <stop offset="1" stopColor={stroke} stopOpacity="0.05" />
        </radialGradient>
      </defs>
      <g fill="none" stroke={`url(#cg${seed})`} strokeWidth="1">
        {paths.map((d, i) => (
          <path key={i} d={d} strokeOpacity={i % 5 === 4 ? 1 : 0.55} strokeWidth={i % 5 === 4 ? 1.4 : 0.8} />
        ))}
        {paths2.map((d, i) => (
          <path key={'b' + i} d={d} strokeOpacity={0.35} strokeWidth={0.7} />
        ))}
      </g>
      <g stroke={stroke} strokeOpacity="0.35" strokeWidth="1">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={i * 200} y1="0" x2={i * 200} y2="1000" strokeDasharray="2 10" />
        ))}
      </g>
      <g fill="none" stroke={stroke} strokeWidth="1.2">
        <path d="M972 512 h16 M980 504 v16" />
        <circle cx="980" cy="512" r="22" strokeOpacity="0.6" />
      </g>
    </svg>
  );
}

/** Night dune silhouette layers (static WebGL fallback / poster). */
export function DuneArt({ seed = 3, className }: { seed?: number; className?: string }) {
  const lines = dunePaths({ w: 1600, h: 1000, lines: 26, seed, top: 0.42 });
  const r = rng(seed);
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c0b09" />
          <stop offset="0.5" stopColor="#1d1812" />
          <stop offset="0.62" stopColor="#5a4128" />
          <stop offset="1" stopColor="#0c0b09" />
        </linearGradient>
        <radialGradient id="dsun" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f3dca0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f3dca0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#dsky)" />
      <circle cx="1040" cy="560" r="220" fill="url(#dsun)" opacity="0.5" />
      {Array.from({ length: 120 }, (_, i) => (
        <circle key={i} cx={r() * 1600} cy={r() * 520} r={r() * 1.1 + 0.2} fill="#f2ece0" opacity={r() * 0.5 + 0.1} />
      ))}
      <g fill="none" stroke="#c9a35a">
        {lines.map((l, i) => (
          <path key={i} d={l.d} strokeOpacity={l.o * 0.8} strokeWidth={0.6 + l.o} />
        ))}
      </g>
      <g stroke="#e6cc90" fill="none" strokeWidth="1.2">
        <path d="M800 300 L818 330 L800 600 L782 330 Z" strokeOpacity="0.7" />
        <path d="M800 330 V600" strokeOpacity="0.4" />
      </g>
    </svg>
  );
}
